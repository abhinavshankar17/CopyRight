import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import datetime
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_data():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["copyright"]

    # Clear existing
    await db.users.delete_many({})
    await db.official_media.delete_many({})
    await db.scans.delete_many({})

    # Create admin user
    admin_user = {
        "username": "admin",
        "email": "admin@copyright.ai",
        "hashed_password": pwd_context.hash("admin123"),
        "created_at": datetime.datetime.utcnow()
    }
    await db.users.insert_one(admin_user)

    # Insert official media
    media = [
        {
            "title": "Champions League Final Highlight",
            "owner": "UEFA",
            "league": "Champions League",
            "team": "Real Madrid",
            "tags": ["football", "goal", "vinicius", "final"],
            "event": "UCL Final 2024",
            "file_url": "https://storage.googleapis.com/demo/ucl_final_goal.mp4",
            "media_type": "video",
            "hash_value": None,
            "fingerprint": ["hash1", "hash2", "hash3"],
            "uploaded_by": "admin",
            "uploaded_at": datetime.datetime.utcnow()
        },
        {
            "title": "NBA Finals Game 6 Dunk",
            "owner": "NBA",
            "league": "NBA",
            "team": "Celtics",
            "tags": ["basketball", "dunk", "tatum", "finals"],
            "event": "NBA Finals 2024",
            "file_url": "https://storage.googleapis.com/demo/nba_dunk.jpg",
            "media_type": "image",
            "hash_value": "a1b2c3d4e5f60789",
            "fingerprint": None,
            "uploaded_by": "admin",
            "uploaded_at": datetime.datetime.utcnow()
        }
    ]
    await db.official_media.insert_many(media)

    # Insert scans
    scans = [
        {
            "file_url": "https://storage.googleapis.com/demo/suspicious_ucl.mp4",
            "status": "modified match",
            "confidence": 85.5,
            "scanned_by": "admin",
            "scanned_at": datetime.datetime.utcnow(),
            "gemini_verdict": "Watermark applied to top left corner. Original broadcast logo cropped."
        },
        {
            "file_url": "https://storage.googleapis.com/demo/random_tiktok.mp4",
            "status": "no match",
            "confidence": 12.0,
            "scanned_by": "admin",
            "scanned_at": datetime.datetime.utcnow(),
            "gemini_verdict": None
        }
    ]
    await db.scans.insert_many(scans)

    print("Seed data inserted successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
