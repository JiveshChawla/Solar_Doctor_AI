import uuid
from pathlib import Path
from datetime import datetime
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Request
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import DefectInspection
from backend.schemas import InspectionResponse, InspectionResolveResponse
from backend.inference import inspect_panel_image
from backend.config import UPLOADS_DIR

router = APIRouter(prefix="", tags=["Defect Inspection"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

@router.post("/api/v1/inspect-image", response_model=InspectionResponse)
@router.post("/analyze-image", response_model=InspectionResponse)
async def inspect_image(request: Request, file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Validate extension
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file extension '{file_ext}'. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # Read bytes
    image_bytes = await file.read()
    if not image_bytes or len(image_bytes) < 100:
        raise HTTPException(status_code=400, detail="Uploaded file is empty or corrupted.")

    # Save to uploads/
    unique_name = f"{uuid.uuid4().hex[:10]}_{Path(file.filename).name}"
    save_path = UPLOADS_DIR / unique_name
    with open(save_path, "wb") as f:
        f.write(image_bytes)

    # Run inference
    try:
        diag = inspect_panel_image(image_bytes, unique_name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Vision inference error: {str(e)}")

    # Persist in DB
    record = DefectInspection(
        timestamp=datetime.utcnow(),
        image_filename=unique_name,
        detected_defect=diag["detected_defect"],
        confidence_pct=diag["confidence_pct"],
        severity=diag["severity"],
        status=diag["status"],
        solution_sop=diag["solution_sop"]
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    base_url = str(request.base_url).rstrip("/")
    image_url = f"{base_url}/uploads/{unique_name}"
    annotated_url = f"{base_url}/uploads/{diag['annotated_filename']}" if diag.get("annotated_filename") else image_url

    return InspectionResponse(
        record_id=record.id,
        id=record.id,
        timestamp=record.timestamp.isoformat(),
        image_filename=record.image_filename,
        image_url=image_url,
        annotated_image_url=annotated_url,
        condition=diag.get("condition", "Clean"),
        display_name=diag.get("detected_defect", record.detected_defect),
        detected_defect=record.detected_defect,
        defect=record.detected_defect,
        simple_description=diag.get("recommendations", ""),
        confidence_pct=record.confidence_pct,
        confidence=record.confidence_pct,
        severity=record.severity,
        severity_color=diag.get("severity_color", "#10b981"),
        efficiency_loss=diag.get("efficiency_loss", "0%"),
        financial_loss_inr=diag.get("financial_loss_inr", "₹0 / day"),
        can_diy=diag.get("can_diy", True),
        action_plan=diag.get("action_plan", record.solution_sop),
        status=record.status,
        badge=diag.get("badge", "No Problem Detected"),
        solution_sop=record.solution_sop,
        recommendations=diag.get("recommendations", ""),
        is_valid=diag.get("is_valid", True),
        recommendation=diag.get("recommendation", record.solution_sop),
        confidence_breakdown=diag.get("confidence_breakdown")
    )

@router.patch("/api/v1/inspections/{inspection_id}/resolve", response_model=InspectionResolveResponse)
def resolve_inspection(inspection_id: int, db: Session = Depends(get_db)):
    record = db.query(DefectInspection).filter(DefectInspection.id == inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Inspection record with ID {inspection_id} not found.")

    record.status = "Resolved"
    db.commit()

    return InspectionResolveResponse(
        id=record.id,
        status="Resolved",
        message=f"Defect inspection #{record.id} ({record.detected_defect}) marked as Resolved."
    )
