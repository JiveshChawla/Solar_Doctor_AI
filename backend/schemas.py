from typing import Optional, List
from pydantic import BaseModel, Field

class PowerForecastRequest(BaseModel):
    irradiance: float = Field(..., ge=0.0, le=2.0, description="Solar Irradiance in kW/m²")
    ambient_temp: float = Field(..., ge=-30.0, le=70.0, description="Ambient temperature in °C")
    module_temp: float = Field(..., ge=-30.0, le=100.0, description="Module temperature in °C")
    hour: int = Field(..., ge=0, le=23, description="Hour of the day (0-23)")
    day: int = Field(..., ge=1, le=31, description="Day of the month (1-31)")
    notes: Optional[str] = Field(None, description="Optional telemetry or operator notes")

class PowerForecastResponse(BaseModel):
    record_id: int
    id: int
    timestamp: str
    irradiance: float
    ambient_temp: float
    module_temp: float
    hour: int
    day: int
    predicted_kw: float
    expected_power_kw: float
    efficiency_status: str
    performance_ratio_pct: float
    thermal_derate_pct: float
    notes: Optional[str] = None

class InspectionResponse(BaseModel):
    record_id: int
    id: int
    timestamp: str
    image_filename: str
    image_url: str
    annotated_image_url: Optional[str] = None
    condition: Optional[str] = None
    display_name: Optional[str] = None
    detected_defect: str
    defect: str
    simple_description: Optional[str] = None
    confidence_pct: float
    confidence: float
    severity: str
    severity_color: Optional[str] = None
    efficiency_loss: Optional[str] = None
    financial_loss_inr: Optional[str] = None
    can_diy: Optional[bool] = True
    action_plan: Optional[str] = None
    status: str
    badge: str
    solution_sop: str
    recommendations: str
    is_valid: Optional[bool] = True
    recommendation: Optional[str] = None
    confidence_breakdown: Optional[dict] = None

class InspectionResolveResponse(BaseModel):
    id: int
    status: str
    message: str

class PlantStatsResponse(BaseModel):
    total_forecasts: int
    total_inspections: int
    pending_issues: int
    resolved_issues: int
    optimal_inspections: int
    avg_predicted_kw: float
    defect_breakdown: dict
