import os
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    id: Optional[str] = Field(alias="_id", default=None)
    username: str
    email: EmailStr
    hashed_password: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class OfficialMedia(BaseModel):
    id: Optional[str] = Field(alias="_id", default=None)
    title: str
    owner: str
    league: str
    team: str
    tags: List[str]
    event: str
    file_url: str
    media_type: str # "image" or "video"
    hash_value: Optional[str] = None # For images
    fingerprint: Optional[List[str]] = None # For videos
    uploaded_by: str
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)

class ScanResult(BaseModel):
    id: Optional[str] = Field(alias="_id", default=None)
    file_url: str
    status: str # "exact match", "modified match", "no match"
    confidence: float
    matched_media_id: Optional[str] = None
    scanned_by: str
    scanned_at: datetime = Field(default_factory=datetime.utcnow)
    gemini_verdict: Optional[str] = None
    gemini_details: Optional[Dict[str, Any]] = None

class DashboardStats(BaseModel):
    total_assets: int
    total_violations: int
    recent_scans: int
    risk_trend: List[Dict[str, Any]]
    asset_split: List[Dict[str, Any]]
