from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.database import get_db
from backend.models import PowerForecast, DefectInspection
from backend.schemas import PlantStatsResponse

router = APIRouter(prefix="", tags=["History & Analytics"])

@router.get("/api/v1/history/forecasts")
def get_forecast_history(limit: int = 50, db: Session = Depends(get_db)):
    records = db.query(PowerForecast).order_by(PowerForecast.id.desc()).limit(limit).all()
    return [r.to_dict() for r in records]

@router.get("/api/v1/history/inspections")
def get_inspection_history(request: Request, limit: int = 50, db: Session = Depends(get_db)):
    records = db.query(DefectInspection).order_by(DefectInspection.id.desc()).limit(limit).all()
    base_url = str(request.base_url).rstrip("/")
    results = []
    for r in records:
        d = r.to_dict()
        d["image_url"] = f"{base_url}/uploads/{r.image_filename}"
        d["annotated_image_url"] = f"{base_url}/uploads/annotated_{r.image_filename}"
        results.append(d)
    return results

@router.get("/api/v1/stats", response_model=PlantStatsResponse)
def get_plant_statistics(db: Session = Depends(get_db)):
    total_forecasts = db.query(func.count(PowerForecast.id)).scalar() or 0
    total_inspections = db.query(func.count(DefectInspection.id)).scalar() or 0
    pending_issues = db.query(func.count(DefectInspection.id)).filter(DefectInspection.status == "Pending Action").scalar() or 0
    resolved_issues = db.query(func.count(DefectInspection.id)).filter(DefectInspection.status == "Resolved").scalar() or 0
    optimal_inspections = db.query(func.count(DefectInspection.id)).filter(DefectInspection.status == "Optimal").scalar() or 0
    avg_predicted_kw = db.query(func.avg(PowerForecast.predicted_kw)).scalar() or 0.0

    # Defect breakdown
    defect_counts = db.query(DefectInspection.detected_defect, func.count(DefectInspection.id)).group_by(DefectInspection.detected_defect).all()
    breakdown = {name: count for name, count in defect_counts}

    return PlantStatsResponse(
        total_forecasts=total_forecasts,
        total_inspections=total_inspections,
        pending_issues=pending_issues,
        resolved_issues=resolved_issues,
        optimal_inspections=optimal_inspections,
        avg_predicted_kw=round(float(avg_predicted_kw), 2),
        defect_breakdown=breakdown
    )

@router.delete("/api/v1/history/forecasts/{forecast_id}")
def delete_forecast(forecast_id: int, db: Session = Depends(get_db)):
    rec = db.query(PowerForecast).filter(PowerForecast.id == forecast_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Forecast not found")
    db.delete(rec)
    db.commit()
    return {"status": "success", "message": f"Forecast #{forecast_id} deleted."}

@router.delete("/api/v1/history/inspections/{inspection_id}")
def delete_inspection(inspection_id: int, db: Session = Depends(get_db)):
    rec = db.query(DefectInspection).filter(DefectInspection.id == inspection_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Inspection not found")
    db.delete(rec)
    db.commit()
    return {"status": "success", "message": f"Inspection #{inspection_id} deleted."}
