from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from backend.database import get_db
from backend.models import PowerForecast
from backend.schemas import PowerForecastRequest, PowerForecastResponse
from backend.inference import predict_power_output

router = APIRouter(prefix="", tags=["Power Forecasting"])

@router.post("/api/v1/predict-power", response_model=PowerForecastResponse)
@router.post("/predict-power", response_model=PowerForecastResponse)
def predict_power(payload: PowerForecastRequest, db: Session = Depends(get_db)):
    try:
        results = predict_power_output(
            irradiance=payload.irradiance,
            ambient_temp=payload.ambient_temp,
            module_temp=payload.module_temp,
            hour=payload.hour,
            day=payload.day
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    # Persist in Database
    now = datetime.utcnow()
    record = PowerForecast(
        timestamp=now,
        irradiance=payload.irradiance,
        ambient_temp=payload.ambient_temp,
        module_temp=payload.module_temp,
        hour=payload.hour,
        day=payload.day,
        predicted_kw=results["predicted_kw"],
        notes=payload.notes
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return PowerForecastResponse(
        record_id=record.id,
        id=record.id,
        timestamp=record.timestamp.isoformat(),
        irradiance=record.irradiance,
        ambient_temp=record.ambient_temp,
        module_temp=record.module_temp,
        hour=record.hour,
        day=record.day,
        predicted_kw=record.predicted_kw,
        expected_power_kw=record.predicted_kw,
        efficiency_status=results["efficiency_status"],
        performance_ratio_pct=results["performance_ratio_pct"],
        thermal_derate_pct=results["thermal_derate_pct"],
        notes=record.notes
    )
