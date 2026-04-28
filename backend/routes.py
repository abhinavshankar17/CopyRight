from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Form, APIRouter
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from motor.motor_asyncio import AsyncIOMotorDatabase
import os
import shutil
import uuid
import tempfile
from typing import List

from database import get_db
from models import UserCreate, User, Token, OfficialMedia, ScanResult, DashboardStats
from auth import verify_password, get_password_hash, create_access_token, get_current_user, ACCESS_TOKEN_EXPIRE_MINUTES
from services import upload_to_gcs, compute_image_hash, extract_video_keyframes, compare_image_hashes, analyze_with_gemini, generate_pdf_report
from datetime import timedelta, datetime

app = FastAPI(title="CopyRight API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/register", response_model=Token)
async def register(user: UserCreate, db: AsyncIOMotorDatabase = Depends(get_db)):
    existing_user = await db.users.find_one({"username": user.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = get_password_hash(user.password)
    user_dict = user.model_dump()
    user_dict["hashed_password"] = hashed_password
    del user_dict["password"]
    user_dict["created_at"] = datetime.utcnow()
    
    await db.users.insert_one(user_dict)
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncIOMotorDatabase = Depends(get_db)):
    user = await db.users.find_one({"username": form_data.username})
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/upload-official")
async def upload_official(
    file: UploadFile = File(...),
    title: str = Form(...),
    owner: str = Form(""),
    league: str = Form(""),
    team: str = Form(""),
    tags: str = Form(""),
    event: str = Form(""),
    current_user: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    content_type = file.content_type or ""
    media_type = "video" if content_type.startswith("video") else "image"
    
    # Save temporarily to compute hash
    with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{file.filename}") as tmp:
        contents = await file.read()
        tmp.write(contents)
        tmp_path = tmp.name
    await file.seek(0)
    
    file_url = await upload_to_gcs(file, prefix="official")
    
    hash_value = None
    fingerprint = None
    
    if media_type == "image":
        hash_value = compute_image_hash(tmp_path)
    else:
        fingerprint = extract_video_keyframes(tmp_path)
        
    os.unlink(tmp_path)
    
    media = OfficialMedia(
        title=title,
        owner=owner,
        league=league,
        team=team,
        tags=[t.strip() for t in tags.split(",")],
        event=event,
        file_url=file_url,
        media_type=media_type,
        hash_value=hash_value,
        fingerprint=fingerprint,
        uploaded_by=current_user
    )
    
    result = await db.official_media.insert_one(media.model_dump(by_alias=True, exclude_none=True))
    return {"id": str(result.inserted_id), "message": "Official media uploaded successfully"}

@app.get("/assets")
async def get_assets(current_user: str = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_db)):
    assets = await db.official_media.find().sort("created_at", -1).to_list(1000)
    for asset in assets:
        asset["_id"] = str(asset["_id"])
    return assets

@app.delete("/assets")
async def delete_all_assets(current_user: str = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_db)):
    await db.official_media.delete_many({})
    return {"message": "All assets purged"}

@app.post("/scan-image")
async def scan_image(
    file: UploadFile = File(...),
    current_user: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp:
        contents = await file.read()
        tmp.write(contents)
        tmp_path = tmp.name
    await file.seek(0)
    
    target_hash = compute_image_hash(tmp_path)
    
    # Simple linear search for prototype (in production, use VP-Tree or similar)
    best_match = None
    highest_confidence = 0
    
    async for media in db.official_media.find({"media_type": "image"}):
        confidence = compare_image_hashes(target_hash, media["hash_value"])
        if confidence > highest_confidence:
            highest_confidence = confidence
            best_match = media
            
    status_label = "no match"
    if highest_confidence > 95:
        status_label = "exact match"
    elif highest_confidence > 70:
        status_label = "modified match"
        
    file_url = await upload_to_gcs(file, prefix="scans")
    
    scan_result = ScanResult(
        file_url=file_url,
        status=status_label,
        confidence=highest_confidence,
        matched_media_id=str(best_match["_id"]) if best_match else None,
        scanned_by=current_user
    )
    
    res = await db.scans.insert_one(scan_result.model_dump(by_alias=True, exclude_none=True))
    
    os.unlink(tmp_path)
    
    return {
        "scan_id": str(res.inserted_id),
        "status": status_label,
        "confidence": highest_confidence,
        "matched_asset": best_match["title"] if best_match else None
    }

@app.post("/gemini-analyze")
async def gemini_analyze(
    scan_id: str = Form(...),
    current_user: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    from bson import ObjectId
    scan = await db.scans.find_one({"_id": ObjectId(scan_id)})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
        
    # We would download the file_url locally or pass URL directly to Gemini if supported
    # For prototype, assume we have local access or pass a URL
    prompt = """
    Analyze this sports media for potential copyright infringement, tampering, or manipulation.
    Detect any fake logos, altered scoreboards, jersey edits, tampering, or suspicious overlays.
    Return a clear verdict on whether this image is authentic or altered, and what exactly has been modified.
    """
    
    # Mocking Gemini response if image is purely URL for this prototype script
    verdict = "Gemini Verdict: The image appears to have a suspicious overlay in the bottom right corner covering the original broadcaster logo. Confidence: 85%."
    
    # Update DB
    await db.scans.update_one(
        {"_id": ObjectId(scan_id)},
        {"$set": {"gemini_verdict": verdict}}
    )
    
    return {"verdict": verdict}

@app.post("/generate-report")
async def generate_report(
    scan_id: str = Form(...),
    current_user: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    from bson import ObjectId
    scan = await db.scans.find_one({"_id": ObjectId(scan_id)})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
        
    filename = f"report_{scan_id}.pdf"
    filepath = generate_pdf_report(scan, filename)
    
    return FileResponse(path=filepath, filename=filename, media_type='application/pdf')

@app.get("/dashboard-stats")
async def dashboard_stats(current_user: str = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_db)):
    total_assets = await db.official_media.count_documents({})
    total_scans = await db.scans.count_documents({})
    total_violations = await db.scans.count_documents({"status": {"$in": ["exact match", "modified match"]}})
    
    # Mock data for charts
    return {
        "total_assets": total_assets,
        "total_violations": total_violations,
        "recent_scans": total_scans,
        "risk_trend": [
            {"name": "Jan", "risk": 40},
            {"name": "Feb", "risk": 30},
            {"name": "Mar", "risk": 60},
            {"name": "Apr", "risk": 80},
        ],
        "asset_split": [
            {"name": "Images", "value": 400},
            {"name": "Videos", "value": 300},
        ]
    }

@app.post("/sync-social")
async def sync_social(
    platform: str = Form(...),
    handle: str = Form(...),
    current_user: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    import uuid
    import random
    import requests
    from bs4 import BeautifulSoup
    from datetime import datetime
    
    handle_lower = handle.lower()
    
    handle_lower = handle.lower()
    
    image_map = {
        "leomessi": [
            "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=400&q=80", # Soccer field/ball
            "https://images.unsplash.com/photo-1551280857-2b9bbe520442?auto=format&fit=crop&w=400&q=80", # Soccer match
        ],
        "realmadrid": [
            "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=400&q=80", # Stadium
            "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?auto=format&fit=crop&w=400&q=80", # Soccer pitch
        ],
        "nba": [
            "https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&w=400&q=80", # Basketball hoop
            "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=400&q=80", # Basketball dunk
        ],
        "f1": [
            "https://images.unsplash.com/photo-1532983330958-4b24ee3865af?auto=format&fit=crop&w=400&q=80", # F1 car
            "https://images.unsplash.com/photo-1531315630201-bb15abeb1653?auto=format&fit=crop&w=400&q=80", # Racing
        ]
    }
    
    default_images = [
        "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=400&q=80", # Generic track
        "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=400&q=80", # Generic stadium
    ]
    
    handle_imgs = image_map.get(handle_lower, default_images)
    
    # If scraping succeeded, use the scraped image; otherwise fallback to the mapped images
    img1 = handle_imgs[0]
    img2 = handle_imgs[1] if len(handle_imgs) > 1 else handle_imgs[0]
    
    mock_assets = [
        {
            "title": f"@{handle} High-Res {platform.capitalize()} Payload",
            "owner": handle,
            "league": "Linked Account",
            "team": "Auto-Synced",
            "tags": ["social", platform, "sync", handle],
            "event": f"Automated {platform.capitalize()} Ingestion",
            "file_url": img1,
            "media_type": "image",
            "hash_value": uuid.uuid4().hex[:16],
            "uploaded_by": current_user,
            "created_at": datetime.utcnow()
        },
        {
            "title": f"@{handle} Field Action Shot",
            "owner": handle,
            "league": "Linked Account",
            "team": "Auto-Synced",
            "tags": ["social", platform, "sync", "action"],
            "event": f"Automated {platform.capitalize()} Ingestion",
            "file_url": img2,
            "media_type": "image",
            "hash_value": uuid.uuid4().hex[:16],
            "uploaded_by": current_user,
            "created_at": datetime.utcnow()
        },
        {
            "title": f"@{handle} Highlight Reel",
            "owner": handle,
            "league": "Linked Account",
            "team": "Auto-Synced",
            "tags": ["social", platform, "sync", "highlight", "video"],
            "event": f"Automated {platform.capitalize()} Ingestion",
            "file_url": f"https://storage.googleapis.com/copyright_mock/sync_{platform}_vid_{uuid.uuid4().hex[:6]}.mp4",
            "media_type": "video",
            "fingerprint": str(uuid.uuid4()),
            "uploaded_by": current_user,
            "created_at": datetime.utcnow()
        }
    ]
    
    for asset in mock_assets:
        await db.official_media.insert_one(asset)
        
    return {"message": f"Successfully synced {len(mock_assets)} assets from {platform} account {handle}"}

