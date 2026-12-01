import os
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "Models"
UPLOADS_DIR = BASE_DIR / "uploads"
DATABASE_DIR = BASE_DIR / "database"

# Ensure directories exist
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
DATABASE_DIR.mkdir(parents=True, exist_ok=True)

# Database
DB_PATH = BASE_DIR / "solar_app.db"
DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"

# Model file paths
MODEL1_PATH = MODELS_DIR / "solar_model.pkl"
SCALER1_PATH = MODELS_DIR / "solar_scaler.pkl"
YOLO_PATH = MODELS_DIR / "best.pt"
CLASSIFIER_PATH = MODELS_DIR / "best_solar_classifier.pth"

# CORS origins
CORS_ORIGINS = ["*"]
