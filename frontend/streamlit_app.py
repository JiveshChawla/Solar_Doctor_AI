import os
import io
import time
import requests
import pandas as pd
from PIL import Image
import streamlit as st

st.set_page_config(
    page_title="☀️ Solar Doctor — Easy Panel Health & Power Checker",
    page_icon="☀️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Friendly Layman Styling with High-Contrast Status Cards
st.markdown("""
<style>
    .stApp {
        background-color: #0b1120;
        color: #f8fafc;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    
    .diagnostic-card {
        background: rgba(30, 41, 59, 0.75);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 18px;
        padding: 24px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
    }
    
    .badge-clean {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.7) 0%, rgba(6, 95, 70, 0.5) 100%);
        border: 2px solid #10b981;
        border-radius: 16px;
        padding: 18px;
        margin-bottom: 16px;
    }
    .badge-dust {
        background: linear-gradient(135deg, rgba(120, 53, 15, 0.7) 0%, rgba(146, 64, 14, 0.5) 100%);
        border: 2px solid #f59e0b;
        border-radius: 16px;
        padding: 18px;
        margin-bottom: 16px;
    }
    .badge-bird {
        background: linear-gradient(135deg, rgba(154, 52, 18, 0.7) 0%, rgba(194, 65, 12, 0.5) 100%);
        border: 2px solid #f97316;
        border-radius: 16px;
        padding: 18px;
        margin-bottom: 16px;
    }
    .badge-snow {
        background: linear-gradient(135deg, rgba(12, 74, 110, 0.7) 0%, rgba(3, 105, 161, 0.5) 100%);
        border: 2px solid #38bdf8;
        border-radius: 16px;
        padding: 18px;
        margin-bottom: 16px;
    }
    .badge-hazard {
        background: linear-gradient(135deg, rgba(136, 19, 55, 0.7) 0%, rgba(159, 18, 57, 0.5) 100%);
        border: 2px solid #ef4444;
        border-radius: 16px;
        padding: 18px;
        margin-bottom: 16px;
    }
    .badge-invalid {
        background: linear-gradient(135deg, rgba(71, 85, 105, 0.7) 0%, rgba(51, 65, 85, 0.5) 100%);
        border: 2px solid #ef4444;
        border-radius: 16px;
        padding: 20px;
        margin-bottom: 16px;
    }
    .badge-inconclusive {
        background: linear-gradient(135deg, rgba(161, 98, 7, 0.7) 0%, rgba(133, 77, 14, 0.5) 100%);
        border: 2px solid #eab308;
        border-radius: 16px;
        padding: 20px;
        margin-bottom: 16px;
    }
    
    .safety-callout {
        background: rgba(239, 68, 68, 0.15);
        border-left: 4px solid #ef4444;
        border-radius: 8px;
        padding: 14px 16px;
        margin: 14px 0;
        color: #fecdd3;
        font-weight: 500;
        font-size: 0.9rem;
    }

    .action-steps-box {
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 14px;
        padding: 16px;
        font-size: 0.95rem;
        line-height: 1.6;
        color: #f1f5f9;
        margin-top: 12px;
    }
</style>
""", unsafe_allow_html=True)

BACKEND_URL = "http://127.0.0.1:8000"

try:
    from main import run_power_prediction, run_vision_inference, REMEDIATION_MATRIX
    from database import SessionLocal, PowerForecast, DefectInspection
    DIRECT_MODE_AVAILABLE = True
except Exception:
    DIRECT_MODE_AVAILABLE = False

# Sidebar
with st.sidebar:
    st.markdown("## ☀️ Solar Doctor")
    st.markdown("Easy Panel Health & Power Checker")

    backend_live = False
    try:
        r = requests.get(f"{BACKEND_URL}/api/v1/health", timeout=1.5)
        if r.status_code == 200:
            backend_live = True
            st.success("⚡ System Ready & Active")
    except Exception:
        if DIRECT_MODE_AVAILABLE:
            st.info("🟢 Running with Direct Engine")
        else:
            st.warning("⚠️ Connecting to Engine...")

    st.markdown("---")
    st.markdown("### 💡 Quick Care Guidelines")
    st.markdown("""
    - **Morning Washing:** Only wash cool panels early in the day.
    - **No High-Pressure:** Avoid high-pressure water nozzles.
    - **Safety First:** Never touch cracked or burned panels with water.
    """)
    st.markdown("---")
    st.caption("Solar Doctor Platform • v3.1")

# Main Header
st.title("☀️ Solar Doctor — Easy Panel Health & Power Checker")
st.markdown("#### Upload a photo or enter daily weather to see if your panels are healthy, how much power you are making, and how to fix any issues.")
st.markdown("---")

# Navigation Tabs
tab1, tab2, tab3, tab4 = st.tabs([
    "📷 Check Panel Health (Upload Photo)",
    "⚡ Power Production Calculator (Simple Numbers)",
    "🔍 Am I Losing Power? (Bill & Inverter Check)",
    "📋 Past Inspection History"
])

# -----------------------------------------------------------------------------
# TAB 1: 📷 CHECK PANEL HEALTH (UPLOAD PHOTO)
# -----------------------------------------------------------------------------
with tab1:
    st.subheader("📷 Panel Health Inspection")
    st.write("Upload a photo of your solar panel or pick a sample below to diagnose defects, dust, and electrical hazards.")

    # Test Image Selector (8 test conditions including Validity Guard)
    st.markdown("**Test Image Selector (Click any to test classification & guard on demand):**")
    selected_sample = None
    t_r1_c1, t_r1_c2, t_r1_c3, t_r1_c4 = st.columns(4)
    with t_r1_c1:
        if st.button("🟢 Clean Panel", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_clean.jpg")
    with t_r1_c2:
        if st.button("🟡 Heavy Dust", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_dusty.jpg")
    with t_r1_c3:
        if st.button("🟠 Bird Stains", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_bird_drop.jpg")
    with t_r1_c4:
        if st.button("❄️ Snow Covered", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_snow_covered.jpg")

    t_r2_c1, t_r2_c2, t_r2_c3, t_r2_c4 = st.columns(4)
    with t_r2_c1:
        if st.button("🔴 Burnt Hotspot", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_electrical_damage.jpg")
    with t_r2_c2:
        if st.button("🔴 Cracked Glass", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_physical_damage.jpg")
    with t_r2_c3:
        if st.button("⚪ Blank White (Guard Test)", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_blank_white.jpg")
    with t_r2_c4:
        if st.button("🚫 Non-Solar (Guard Test)", use_container_width=True):
            selected_sample = os.path.join("sample_images", "sample_non_solar.jpg")

    uploaded_file = st.file_uploader("Drop a photo of your solar panel here (.jpg, .png)", type=["jpg", "jpeg", "png", "webp"])

    image_bytes = None
    filename_to_use = "panel_photo.jpg"

    if selected_sample and os.path.exists(selected_sample):
        with open(selected_sample, "rb") as f:
            image_bytes = f.read()
            filename_to_use = os.path.basename(selected_sample)
            st.session_state.current_img = image_bytes
            st.session_state.current_filename = filename_to_use
            if "current_diag" in st.session_state:
                del st.session_state["current_diag"]
    elif uploaded_file:
        image_bytes = uploaded_file.getvalue()
        filename_to_use = uploaded_file.name
        st.session_state.current_img = image_bytes
        st.session_state.current_filename = filename_to_use
    elif "current_img" in st.session_state:
        image_bytes = st.session_state.current_img
        filename_to_use = st.session_state.current_filename

    if image_bytes:
        c_left, c_right = st.columns([1, 1], gap="large")

        with c_left:
            st.image(image_bytes, caption=f"Selected Panel: {filename_to_use}", use_container_width=True)
            run_btn = st.button("🔍 Check Panel Health Now", type="primary", use_container_width=True)

        if run_btn:
            with st.spinner("AI Doctor is examining your panel surface..."):
                diag = None
                if backend_live:
                    try:
                        files = {"file": (filename_to_use, image_bytes, "image/jpeg")}
                        resp = requests.post(f"{BACKEND_URL}/api/v1/inspect-image", files=files, timeout=8)
                        if resp.status_code == 200:
                            diag = resp.json()
                    except Exception:
                        diag = None

                if diag is None and DIRECT_MODE_AVAILABLE:
                    diag = run_vision_inference(image_bytes, filename_to_use)
                    try:
                        db = SessionLocal()
                        from datetime import datetime
                        rec = DefectInspection(
                            timestamp=datetime.utcnow(),
                            image_filename=filename_to_use,
                            detected_defect=diag.get("display_name") or diag.get("detected_defect") or "Clean Panel",
                            confidence_pct=float(diag.get("confidence_pct", 88.0)),
                            severity=diag.get("severity", "Safe"),
                            status="Optimal" if diag.get("severity") == "Safe" else "Pending Action",
                            solution_sop=diag.get("action_plan") or diag.get("solution_sop") or "No action needed.",
                            efficiency_loss=diag.get("efficiency_loss", "0%"),
                            financial_loss_inr=diag.get("financial_loss_inr", "₹0 / day"),
                            can_diy=bool(diag.get("can_diy", True))
                        )
                        db.add(rec)
                        db.commit()
                        diag["record_id"] = rec.id
                        db.close()
                    except Exception as e:
                        print(f"Direct DB save error: {e}")

                st.session_state.current_diag = diag

        with c_right:
            if "current_diag" in st.session_state and st.session_state.current_diag:
                diag = st.session_state.current_diag

                is_valid = diag.get("is_valid", True)
                status_val = diag.get("status", "Optimal")

                # CASE 1: Image Guard Rejection (Blank or Non-Solar Image)
                if not is_valid or status_val == "Invalid Image":
                    defect_name = diag.get("defect") or diag.get("display_name") or "Invalid Image"
                    rec_msg = diag.get("recommendation") or diag.get("simple_description") or "Please upload a real photograph of a photovoltaic solar panel."
                    st.markdown(f"""
                    <div class="badge-invalid">
                        <div style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #fca5a5;">
                            🛡️ SOLAR PANEL VALIDITY GUARD • REJECTION
                        </div>
                        <h2 style="color: #ffffff; margin: 6px 0 10px 0; font-size: 1.55rem;">🚫 {defect_name}</h2>
                        <p style="font-size: 1.05rem; color: #fecdd3; margin: 0; line-height: 1.6;">
                            {rec_msg}
                        </p>
                    </div>
                    """, unsafe_allow_html=True)

                    st.markdown("""
                    <div class="action-steps-box" style="border-left: 4px solid #ef4444;">
                        <strong>🔍 What happened?</strong><br>
                        • <strong>Blank / Solid Screen:</strong> The image has no pixel variance (blank white, black, or flat screenshot).<br>
                        • <strong>Non-Solar Content:</strong> The image does not contain photovoltaic silicon cells, busbars, or solar panel geometry.<br><br>
                        👉 <strong>Action Required:</strong> Please upload a real, clear photograph of actual solar panels in normal daylight.
                    </div>
                    """, unsafe_allow_html=True)

                # CASE 2: Uncertainty Filter (Confidence < 55%)
                elif status_val == "Inconclusive":
                    conf_pct = float(diag.get("confidence_pct", 50.0))
                    rec_msg = diag.get("recommendation") or "AI confidence is too low to provide a definitive diagnosis."
                    st.markdown(f"""
                    <div class="badge-inconclusive">
                        <div style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #fde047;">
                            ⚠️ UNCERTAINTY FILTER • LOW CONFIDENCE ({conf_pct:.1f}%)
                        </div>
                        <h2 style="color: #ffffff; margin: 6px 0 10px 0; font-size: 1.55rem;">⚠️ Inconclusive / Unclear Image</h2>
                        <p style="font-size: 1.05rem; color: #fef08a; margin: 0; line-height: 1.6;">
                            {rec_msg}
                        </p>
                    </div>
                    """, unsafe_allow_html=True)

                    st.markdown("""
                    <div class="action-steps-box" style="border-left: 4px solid #f59e0b;">
                        👉 <strong>Tips for a reliable diagnosis:</strong><br>
                        • Avoid intense glare reflection and harsh shadows across the cells.<br>
                        • Take the photo directly facing the modules in good daylight.
                    </div>
                    """, unsafe_allow_html=True)

                # CASE 3: Standard Valid Solar Panel Diagnosis
                else:
                    cond = diag.get("condition", "Clean")
                    sev = diag.get("severity", "Safe")
                    title = diag.get("title") or diag.get("display_name") or diag.get("detected_defect") or "Panel Inspected"
                    simple_desc = diag.get("simple_description") or diag.get("explanation") or "Panel inspection complete."
                    action_plan = diag.get("action_plan") or diag.get("action_sop") or "Follow standard solar safety guidelines."
                    eff_loss = diag.get("efficiency_loss") or diag.get("power_loss") or "0%"
                    fin_loss_str = str(diag.get("financial_loss_inr", "₹0 / day"))
                    can_diy = diag.get("can_diy", True)
                    conf_pct = float(diag.get("confidence_pct", diag.get("confidence", 88.0)))
                    status_badge = diag.get("status_badge", "🟢 OPTIMAL")

                    if cond == "Clean" or sev == "Safe":
                        banner_cls = "badge-clean"
                        status_emoji = "🟢"
                    elif cond == "Dusty":
                        banner_cls = "badge-dust"
                        status_emoji = "🟡"
                    elif cond == "Bird-drop":
                        banner_cls = "badge-bird"
                        status_emoji = "🟠"
                    elif cond == "Snow-Covered":
                        banner_cls = "badge-snow"
                        status_emoji = "❄️"
                    else:
                        banner_cls = "badge-hazard"
                        status_emoji = "🔴"

                    st.markdown(f"""
                    <div class="{banner_cls}">
                        <div style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.9;">
                            {status_badge}
                        </div>
                        <h2 style="color: #ffffff; margin: 4px 0 8px 0; font-size: 1.6rem;">{status_emoji} {title}</h2>
                        <p style="font-size: 1.0rem; color: #f1f5f9; margin: 0; line-height: 1.5;">
                            {simple_desc}
                        </p>
                    </div>
                    """, unsafe_allow_html=True)

                    # Confidence score bar
                    st.markdown(f"**AI Certainty:** **{conf_pct:.1f}% confidence**")
                    st.progress(min(1.0, max(0.0, conf_pct / 100.0)))

                    # Probability Breakdown Across All 6 Conditions
                    breakdown = diag.get("confidence_breakdown")
                    if breakdown and isinstance(breakdown, dict):
                        with st.expander("📊 View Probability Breakdown Across All 6 Conditions", expanded=False):
                            for c_name, c_prob in sorted(breakdown.items(), key=lambda x: -x[1]):
                                b_col1, b_col2 = st.columns([3, 1])
                                with b_col1:
                                    st.write(f"**{c_name}**")
                                    st.progress(min(1.0, max(0.0, float(c_prob) / 100.0)))
                                with b_col2:
                                    st.write(f"**{float(c_prob):.1f}%**")

                    # Power Impact Card
                    m_c1, m_c2 = st.columns(2)
                    with m_c1:
                        st.metric("Estimated Power Loss", eff_loss)
                    with m_c2:
                        st.metric("Daily Lost Savings", fin_loss_str)

                    # Safety Callout Box for Electrical & Physical Hazards
                    if not can_diy or "hazard" in banner_cls:
                        st.markdown("""
                        <div class="safety-callout">
                            ⚠️ <strong>SAFETY WARNING:</strong> Do NOT pour water or walk on damaged or scorched panels. Turn off the DC isolator switch on your inverter and call a certified solar installer.
                        </div>
                        """, unsafe_allow_html=True)

                    # Step-by-Step Instructions
                    st.markdown("#### 🛠️ What You Should Do Now:")
                    st.markdown(f"""
                    <div class="action-steps-box">
                        {action_plan.replace(chr(10), '<br>')}
                    </div>
                    """, unsafe_allow_html=True)

                    # Resolution Action Button
                    if diag.get("record_id"):
                        st.write("")
                        if st.button("✅ Mark Issue as Cleaned / Fixed in History", use_container_width=True):
                            rec_id = diag.get("record_id")
                            if backend_live:
                                try:
                                    requests.patch(f"{BACKEND_URL}/api/v1/inspections/{rec_id}/resolve")
                                except Exception:
                                    pass
                            if DIRECT_MODE_AVAILABLE:
                                try:
                                    db = SessionLocal()
                                    item = db.query(DefectInspection).filter(DefectInspection.id == rec_id).first()
                                    if item:
                                        item.status = "Resolved"
                                        db.commit()
                                    db.close()
                                except Exception:
                                    pass
                            st.success("Marked as Cleaned / Resolved in your database log!")

# -----------------------------------------------------------------------------
# TAB 2: ⚡ POWER PRODUCTION CALCULATOR (SIMPLE NUMBERS)
# -----------------------------------------------------------------------------
with tab2:
    st.subheader("⚡ Power Production Calculator")
    st.write("Answer 3 simple questions about today's weather to see how much electricity your solar panels should be generating.")

    calc_col1, calc_col2 = st.columns([1, 1], gap="large")

    with calc_col1:
        st.markdown("#### 1. How sunny is it outside right now?")
        
        p_c1, p_c2, p_c3 = st.columns(3)
        with p_c1:
            if st.button("⛅ Cloudy Morning", use_container_width=True):
                st.session_state.sun_val = 0.25
                st.session_state.time_val = 9
                st.session_state.temp_val = 24.0
        with p_c2:
            if st.button("☀️ Average Sunny Day", use_container_width=True):
                st.session_state.sun_val = 0.70
                st.session_state.time_val = 11
                st.session_state.temp_val = 30.0
        with p_c3:
            if st.button("🔥 Scorching Noon", use_container_width=True):
                st.session_state.sun_val = 1.05
                st.session_state.time_val = 13
                st.session_state.temp_val = 38.0

        if "sun_val" not in st.session_state: st.session_state.sun_val = 0.75
        if "temp_val" not in st.session_state: st.session_state.temp_val = 30.0
        if "time_val" not in st.session_state: st.session_state.time_val = 12

        sun_slider = st.slider("Sunlight Strength (0.0 = Cloudy / Fog, 1.2 = Intense Hot Sun)", 0.0, 1.2, float(st.session_state.sun_val), 0.05)

        st.markdown("#### 2. Outdoor Temperature (°C)")
        temp_slider = st.slider("Temperature Outside", 10.0, 48.0, float(st.session_state.temp_val), 0.5)

        st.markdown("#### 3. Time of Day")
        time_slider = st.slider("Current Clock Hour (e.g. 13 = 1 PM)", 6, 19, int(st.session_state.time_val), 1)

        calc_btn = st.button("⚡ Calculate My Power Output", type="primary", use_container_width=True)

    with calc_col2:
        st.markdown("#### 📊 Your Panel Power Estimate")
        mod_temp_est = temp_slider + (sun_slider * 22.0)

        power_res = None
        if backend_live:
            try:
                p_payload = {
                    "irradiance": sun_slider,
                    "ambient_temp": temp_slider,
                    "module_temp": mod_temp_est,
                    "hour": time_slider,
                    "day": 15
                }
                r_pred = requests.post(f"{BACKEND_URL}/api/v1/predict-power", json=p_payload, timeout=5)
                if r_pred.status_code == 200:
                    power_res = r_pred.json()
            except Exception:
                power_res = None

        if power_res is None and DIRECT_MODE_AVAILABLE:
            power_res = run_power_prediction(
                irradiance=sun_slider,
                ambient_temp=temp_slider,
                module_temp=mod_temp_est,
                hour=time_slider,
                day=15
            )

        if power_res:
            p_kw = float(power_res.get("predicted_kw", 0.0))
            st.session_state.expected_kw_val = p_kw
            p_rev = float(power_res.get("estimated_hourly_revenue_inr", p_kw * 6.5))
            p_stat = power_res.get("efficiency_status", "Optimal Generation")
            st.markdown(f"""
            <div style="background: rgba(15, 23, 42, 0.9); border: 2px solid #f59e0b; border-radius: 18px; padding: 24px; text-align: center; margin-bottom: 20px;">
                <span style="font-size: 0.9rem; text-transform: uppercase; color: #94a3b8; font-weight: 600;">Expected Clean Generation</span>
                <div style="font-size: 3.5rem; font-weight: 800; color: #fbbf24; font-family: monospace; margin: 10px 0;">
                    {p_kw:.2f} <span style="font-size: 1.8rem; color: #f59e0b;">kW</span>
                </div>
                <div style="font-size: 1.1rem; color: #34d399; font-weight: 600;">
                    💰 Worth approx. ₹{p_rev:.2f} per hour of full sun
                </div>
                <p style="font-size: 0.85rem; color: #94a3b8; margin-top: 10px;">
                    Generation Status: <strong>{p_stat}</strong>
                </p>
            </div>
            """, unsafe_allow_html=True)

            st.info("💡 You can compare this expected power with the reading on your electricity inverter screen in **Tab 3** to see if you are losing power!")

# -----------------------------------------------------------------------------
# TAB 3: 🔍 AM I LOSING POWER? (BILL & INVERTER CHECK)
# -----------------------------------------------------------------------------
with tab3:
    st.subheader("🔍 Am I Losing Power?")
    st.write("Compare the expected power from Tab 2 with what your inverter or meter screen is showing right now.")

    default_expected = st.session_state.get("expected_kw_val", 650.0)

    loss_col1, loss_col2 = st.columns([1, 1], gap="large")

    with loss_col1:
        exp_input = st.number_input("1. Expected Power from Tab 2 (kW)", 0.0, 1500.0, float(default_expected), 10.0)
        act_input = st.number_input("2. Actual Reading on your Inverter / Home Meter (kW)", 0.0, 1500.0, 480.0, 10.0)

        if exp_input > 0:
            diff_pct = ((exp_input - act_input) / exp_input) * 100.0
        else:
            diff_pct = 0.0

        lost_kw = max(0.0, exp_input - act_input)
        daily_rupee_loss = lost_kw * 6.0 * 8.0

    with loss_col2:
        st.markdown("#### 🩺 Doctor's Diagnosis:")

        if diff_pct <= 10.0:
            st.markdown(f"""
            <div class="badge-clean">
                <h3 style="color: #34d399; margin: 0;">🟢 Everything is working at peak performance!</h3>
                <p style="color: #a7f3d0; margin-top: 8px;">
                    Your inverter reading is within normal 10% sunlight tolerance. Your panels are capturing full power and generating clean savings.
                </p>
            </div>
            """, unsafe_allow_html=True)
        elif diff_pct <= 20.0:
            st.markdown(f"""
            <div class="badge-dust">
                <h3 style="color: #fbbf24; margin: 0;">🟡 Slight Power Loss Detected ({diff_pct:.1f}% deficit)</h3>
                <p style="color: #fef08a; margin-top: 8px;">
                    You are losing approximately <strong>{lost_kw:.1f} kW</strong> (~₹{daily_rupee_loss:.0f}/day). This is commonly caused by everyday dust accumulation or bird droppings on a couple of panels.
                </p>
            </div>
            """, unsafe_allow_html=True)
        else:
            st.markdown(f"""
            <div class="badge-hazard">
                <h3 style="color: #f87171; margin: 0;">🔴 You are losing significant power! ({diff_pct:.1f}% deficit)</h3>
                <p style="color: #fecdd3; margin-top: 8px;">
                    You are losing approximately <strong>{lost_kw:.1f} kW</strong> (<strong>~₹{daily_rupee_loss:.0f} per day</strong> in lost electricity!). Your panels are likely heavily soiled with dust, snow, or have cracked glass/electrical faults.
                </p>
            </div>
            """, unsafe_allow_html=True)

        st.info("👉 **Next Step:** Switch to **Tab 1 (Check Panel Health)**, upload a photo or tap a sample, and let the AI tell you exactly what is wrong and how to fix it!")

# -----------------------------------------------------------------------------
# TAB 4: 📋 PAST INSPECTION HISTORY
# -----------------------------------------------------------------------------
with tab4:
    st.subheader("📋 Past Inspection History")
    st.write("Review all previous health checks, cleaning records, and resolved panel issues.")

    records = []
    if backend_live:
        try:
            r = requests.get(f"{BACKEND_URL}/api/v1/history/inspections", timeout=3)
            if r.status_code == 200:
                records = r.json()
        except Exception:
            records = []

    if not records and DIRECT_MODE_AVAILABLE:
        try:
            db = SessionLocal()
            db_records = db.query(DefectInspection).order_by(DefectInspection.id.desc()).all()
            records = [r.to_dict() for r in db_records]
            db.close()
        except Exception as e:
            st.error(f"Error loading records: {e}")

    if records:
        f_cols = st.columns(4)
        with f_cols[0]:
            st.metric("Total Tests Run", len(records))
        with f_cols[1]:
            pending_count = sum(1 for r in records if r.get('status') == 'Pending Action')
            st.metric("Issues Needing Attention", pending_count)
        with f_cols[2]:
            resolved_count = sum(1 for r in records if r.get('status') == 'Resolved')
            st.metric("Cleaned / Resolved", resolved_count)
        with f_cols[3]:
            safe_count = sum(1 for r in records if r.get('severity') == 'Safe')
            st.metric("Clean & Safe Panels", safe_count)

        st.markdown("---")

        df_history = pd.DataFrame(records)
        display_cols = ['id', 'timestamp', 'detected_defect', 'confidence_pct', 'severity', 'status', 'efficiency_loss', 'financial_loss_inr']
        available_cols = [c for c in display_cols if c in df_history.columns]
        
        st.dataframe(df_history[available_cols], use_container_width=True)
    else:
        st.info("No past inspection records found yet. Upload a photo in **Tab 1** to run your first health check!")
