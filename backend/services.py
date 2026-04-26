import os
import tempfile
import uuid
from PIL import Image
import imagehash
import cv2
import google.generativeai as genai
from google.cloud import storage
from fastapi import UploadFile
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from dotenv import load_dotenv

load_dotenv()

# Setup Google Cloud Storage
storage_client = None
try:
    if os.getenv("GOOGLE_APPLICATION_CREDENTIALS"):
        storage_client = storage.Client()
except Exception as e:
    print(f"Warning: GCS setup failed: {e}")

GCS_BUCKET_NAME = os.getenv("GCS_BUCKET_NAME", "copyright-media-bucket")

# Setup Gemini
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel('gemini-1.5-flash')

async def upload_to_gcs(file: UploadFile, prefix: str = "") -> str:
    if not storage_client:
        # Fallback to local save if GCS not configured
        os.makedirs(f"uploads/{prefix}", exist_ok=True)
        filename = f"{uuid.uuid4()}_{file.filename}"
        filepath = f"uploads/{prefix}/{filename}"
        with open(filepath, "wb") as f:
            f.write(await file.read())
        await file.seek(0)
        return f"/uploads/{prefix}/{filename}"

    bucket = storage_client.bucket(GCS_BUCKET_NAME)
    filename = f"{prefix}/{uuid.uuid4()}_{file.filename}"
    blob = bucket.blob(filename)
    
    contents = await file.read()
    blob.upload_from_string(contents, content_type=file.content_type)
    blob.make_public()
    await file.seek(0)
    return blob.public_url

def compute_image_hash(image_path: str) -> str:
    img = Image.open(image_path)
    # Using dhash for image comparison
    hash_val = imagehash.dhash(img)
    return str(hash_val)

def extract_video_keyframes(video_path: str, interval: int = 30) -> list:
    cap = cv2.VideoCapture(video_path)
    hashes = []
    frame_count = 0
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        if frame_count % interval == 0:
            # Convert cv2 frame to PIL Image
            img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            hashes.append(str(imagehash.dhash(img)))
        frame_count += 1
    cap.release()
    return hashes

def compare_image_hashes(hash1: str, hash2: str) -> float:
    try:
        if not hash1 or not hash2:
            return 0.0
        h1 = imagehash.hex_to_hash(hash1)
        h2 = imagehash.hex_to_hash(hash2)
        # 0 difference is 100% confidence, max difference is ~64
        diff = h1 - h2
        confidence = max(0, 100 - (diff * (100/64)))
        return confidence
    except Exception as e:
        print(f"Warning: Hash comparison failed - {e}")
        return 0.0

async def analyze_with_gemini(image_path: str, prompt: str) -> str:
    img = Image.open(image_path)
    response = model.generate_content([prompt, img])
    return response.text

def generate_pdf_report(scan_result: dict, filename: str) -> str:
    filepath = f"uploads/reports/{filename}"
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    c = canvas.Canvas(filepath, pagesize=letter)
    c.drawString(100, 750, "CopyRight AI Report")
    c.drawString(100, 730, f"Status: {scan_result.get('status')}")
    c.drawString(100, 710, f"Confidence: {scan_result.get('confidence')}%")
    c.drawString(100, 690, f"Gemini Verdict:")
    
    # Simple text wrapping for Gemini verdict
    textobject = c.beginText(100, 670)
    verdict = scan_result.get('gemini_verdict', 'No verdict generated.')
    lines = [verdict[i:i+80] for i in range(0, len(verdict), 80)]
    for line in lines:
        textobject.textLine(line)
    c.drawText(textobject)
    
    c.save()
    return filepath
