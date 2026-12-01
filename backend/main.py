import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse

from backend.config import UPLOADS_DIR, CORS_ORIGINS, BASE_DIR
from backend.database import init_db
from backend.inference import load_models
from backend.routers import power, inspection, history

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize Database and load AI models
    print("[STARTUP] Initializing database and pre-warming AI models...")
    init_db()
    load_models()
    print("[STARTUP] Solar Analytics Backend is ready.")
    yield
    print("[SHUTDOWN] Shutting down Solar Analytics Backend.")

app = FastAPI(
    title="SolarAI Monitor - Health & Power Analytics Engine",
    description="Unified Full-Stack AI Platform for Solar Panel Defect Detection and Power Generation Forecasting.",
    version="2.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Uploads directory for image access
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# Include Modular Routers
app.include_router(power.router)
app.include_router(inspection.router)
app.include_router(history.router)

# Health & Status Endpoint
@app.get("/api/v1/health")
def health_check():
    from backend.inference import tabular_model, vision_model, vision_type
    return {
        "status": "healthy",
        "service": "SolarAI Monitor Backend",
        "models": {
            "model_1_power": tabular_model is not None,
            "model_2_vision": vision_model is not None,
            "vision_engine": vision_type
        }
    }

# Serve React static build if built in frontend/dist
DIST_DIR = BASE_DIR / "frontend" / "dist"
if DIST_DIR.exists() and (DIST_DIR / "index.html").exists():
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = DIST_DIR / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(DIST_DIR / "index.html")
else:
    @app.get("/")
    def root():
        return {
            "app": "SolarAI Monitor API",
            "version": "2.0.0",
            "status": "online",
            "docs": "/docs",
            "health": "/api/v1/health"
        }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
