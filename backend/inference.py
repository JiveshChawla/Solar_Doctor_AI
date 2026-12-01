import os
from main import run_power_prediction, run_vision_inference, REMEDIATION_MATRIX

CONDITION_INFO = REMEDIATION_MATRIX

def predict_power_output(irradiance: float, ambient_temp: float, module_temp: float, hour: int, day: int) -> dict:
    """Wrapper forwarding to the bugfixed physics-clamped power predictor."""
    res = run_power_prediction(irradiance, ambient_temp, module_temp, hour, day)
    # Add compatibility fields
    res["performance_ratio_pct"] = min(100.0, round((res["predicted_kw"] / 1350.0) * 100.0, 1)) if res["predicted_kw"] > 0 else 0.0
    res["thermal_derate_pct"] = max(0.0, round((module_temp - 25.0) * 0.4, 2))
    return res

def inspect_panel_image(image_bytes: bytes, saved_filename: str) -> dict:
    """Wrapper forwarding to the 6-condition vision diagnostic engine."""
    diag = run_vision_inference(image_bytes, saved_filename)
    # Ensure all possible aliases exist
    diag["display_name"] = diag.get("display_name") or diag.get("detected_defect") or "Clean & Healthy"
    diag["detected_defect"] = diag["display_name"]
    diag["defect"] = diag["display_name"]
    diag["title"] = diag.get("title") or diag["display_name"]
    diag["solution_sop"] = diag.get("action_sop") or diag.get("action_plan") or ""
    diag["action_plan"] = diag.get("action_plan") or diag["solution_sop"]
    diag["recommendations"] = diag.get("simple_description") or diag.get("explanation") or ""
    diag["badge"] = diag.get("status_badge", "🟢 Optimal Condition")
    return diag

def load_models():
    from main import load_ai_models
    load_ai_models()
