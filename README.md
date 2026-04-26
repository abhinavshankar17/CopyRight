# CopyRight - AI Sports Media Protection

CopyRight is a modern full-stack web application designed to protect sports organizations from stolen, manipulated, or illegally redistributed photos and videos using AI detection and Google Cloud services.

## Features

- **Official Media Library**: Upload and manage official sports content.
- **Copy Detection Engine**: Scan suspicious files to compare against the library.
- **Gemini AI Inspection**: Detect fake logos, altered scoreboards, or tampering using Google Gemini API.
- **AI Reports**: Generate downloadable PDF reports.
- **Dashboard**: View stats and risk trends.

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Framer Motion, Recharts
- **Backend**: FastAPI (Python), Motor (MongoDB Async)
- **Database**: MongoDB Atlas
- **Storage**: Google Cloud Storage
- **AI**: Google Gemini API, OpenCV, imagehash, ffmpeg

## Running Locally

1. Clone the repository.
2. Setup Backend:
   ```bash
   cd backend
   python -m venv env
   source env/bin/activate # On Windows: env\Scripts\activate
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```
3. Setup Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Deployment

- Frontend: Firebase Hosting
- Backend: Google Cloud Run

See `firebase.json` and `Dockerfile` / `cloudbuild.yaml` for deployment configurations.
