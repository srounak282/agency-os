from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import Base, engine
from routes import auth, clients, campaigns, content, instagram
from services.scheduler import start_scheduler, stop_scheduler, scheduler

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AgencyOS AI API",
    description="AI-powered autonomous social media marketing agency platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(clients.router)
app.include_router(campaigns.router)
app.include_router(content.router)
app.include_router(instagram.router)

# Uploaded images are served publicly so Meta can fetch them.
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads",
)


@app.get("/")
def root():
    return {
        "message": "Welcome to AgencyOS AI API",
        "status": "running",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AgencyOS AI",
    }


@app.get("/api/scheduler/status")
def scheduler_status():
    return {
        "scheduler_running": scheduler.running,
        "timezone": "Asia/Kolkata",
        "check_interval_seconds": 30,
    }


@app.on_event("startup")
def startup_event():
    start_scheduler()


@app.on_event("shutdown")
def shutdown_event():
    stop_scheduler()
