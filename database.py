import os
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, Float, String, Text, DateTime, Boolean
from sqlalchemy.orm import declarative_base, sessionmaker

DB_NAME = "solar_app.db"
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), DB_NAME)
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class PowerForecast(Base):
    __tablename__ = "power_forecasts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    irradiance = Column(Float, nullable=False)
    ambient_temp = Column(Float, nullable=False)
    module_temp = Column(Float, nullable=False)
    hour = Column(Integer, nullable=False)
    day = Column(Integer, nullable=False)
    predicted_kw = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "irradiance": round(self.irradiance, 3),
            "ambient_temp": round(self.ambient_temp, 1),
            "module_temp": round(self.module_temp, 1),
            "hour": self.hour,
            "day": self.day,
            "predicted_kw": round(self.predicted_kw, 2),
            "notes": self.notes or ""
        }

class DefectInspection(Base):
    __tablename__ = "defect_inspections"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    image_filename = Column(String(255), nullable=False)
    detected_defect = Column(String(100), nullable=False)
    confidence_pct = Column(Float, nullable=False)
    severity = Column(String(50), nullable=False)  # 'Safe', 'Maintenance Needed', 'Critical Danger'
    status = Column(String(50), default="Pending Action", nullable=False)  # 'Pending Action', 'Resolved', 'Optimal'
    solution_sop = Column(Text, nullable=False)
    efficiency_loss = Column(String(50), default="0%", nullable=True)
    financial_loss_inr = Column(String(100), default="₹0 / day", nullable=True)
    can_diy = Column(Boolean, default=True, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "image_filename": self.image_filename,
            "detected_defect": self.detected_defect,
            "confidence_pct": round(self.confidence_pct, 1),
            "severity": self.severity,
            "status": self.status,
            "solution_sop": self.solution_sop,
            "efficiency_loss": self.efficiency_loss,
            "financial_loss_inr": self.financial_loss_inr,
            "can_diy": self.can_diy
        }

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)

if __name__ == "__main__":
    init_db()
    print(f"[OK] Database initialized at {DB_PATH}")
