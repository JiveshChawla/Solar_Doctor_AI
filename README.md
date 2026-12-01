# ☀️ Solar Doctor — Solar Panel Health & Power Analytics Platform

A full-stack AI diagnostic and power forecasting platform designed as a **"Doctor for your Solar Panels"**. It detects surface defects, soiling, and electrical fire/burn hazards from photos, protects against invalid/non-solar uploads via a **Solar Panel Validity Guard**, forecasts expected generation in kW from weather inputs, alerts homeowners to power deficits, and logs all inspections in SQLite (`solar_app.db`).

---

## 🌟 Supported Solar Panel Conditions (6 Classes)

| Condition | Display Title | Severity | Est. Power Loss | Est. Daily Loss | Can DIY? | Action Summary |
|---|---|---|---|---|---|---|
| **Clean** | Clean & Healthy | 🟢 Safe | 0% | ₹0 / day | ✅ Yes | Panels are operating at peak efficiency. |
| **Dusty** | Heavy Dust & Soil | 🟡 Maintenance Needed | 15% - 25% | ₹40 – ₹90 / day | ✅ Yes | Wash early morning with low-pressure demineralized water and a soft squeegee. |
| **Bird-drop** | Bird Droppings / Organic Stains | 🟠 Maintenance Needed | 25% - 40% | ₹80 – ₹160 / day | ✅ Yes | Soak organic stains/lichen with mild soapy water for 5 min and gently wipe with a microfiber sponge. |
| **Snow-Covered** | Snow Accumulation | ❄️ Maintenance Needed | 90% - 100% | ₹150 – ₹300 / day | ✅ Yes | Gently pull snow downward with a soft-foam solar snow rake. Avoid hot water. |
| **Physical-Damage** | Cracked Glass Fracture | 🔴 Critical Danger | 40% - 60% | ₹120 – ₹250 / day | ❌ No | **Shock hazard.** Do not touch or walk on fractured glass. Schedule safe replacement. |
| **Electrical-damage** | Electrical Burn Hazard | 🔴 Critical Danger | 70% - 100% | ₹200 – ₹350 / day | ❌ No | **Fire hazard.** Switch OFF string DC isolator immediately and call a certified installer. |

---

## 🛡️ Key Capabilities & Architecture

- **Pre-Flight Solar Panel Validity Guard (`main.py`):**
  - Rejects blank/solid-color screens, digital diagrams/flowcharts/white documents with text, portraits, foliage, and blurry non-panel images before running defect inference.
- **Vision Defect Engine (Model 2 — `Models/best.pt` + OpenCV Verification):**
  - Combines Ultralytics YOLO detection with multi-feature computer vision verification (charred soot/fire detection, interior hotspot localization, lichen/organic encrustation, chalky droppings, angled glass fractures, salt crust/desert dust, and outdoor snow cover).
- **Physics-Clamped Power Predictor (Model 1 — `Models/solar_model.pkl` & `Models/solar_scaler.pkl`):**
  - Uses XGBoost Regressor with exact feature ordering `['AMBIENT_TEMPERATURE', 'MODULE_TEMPERATURE', 'IRRADIATION', 'HOUR', 'DAY']` and clamps nighttime/zero-irradiance output to `0.0 kW`.
- **Dual-Mode Frontend (`app.py` & `frontend/`):**
  - Streamlit UI (`app.py`) connects to FastAPI (`http://127.0.0.1:8000`) when running, and automatically falls back to **Direct Engine Mode** (importing `main.py` and `database.py` directly) for standalone or cloud deployment.
  - React + Vite + Tailwind UI in `frontend/` for full-stack API consumption.
- **SQLite Persistence (`database.py`):**
  - Stores `power_forecasts` and `defect_inspections` in `solar_app.db` with issue resolution tracking.

---

## 📁 Project Structure

```text
Solar_App/
├── Models/
│   ├── best.pt                  # YOLO vision model weights
│   ├── solar_model.pkl          # XGBoost power forecaster
│   └── solar_scaler.pkl         # StandardScaler for tabular inputs
├── backend/                     # Modular FastAPI routers & schemas
├── frontend/                    # React + Vite + Tailwind UI & Streamlit mirror
├── sample_images/               # Built-in sample images for quick testing
├── uploads/                     # Uploaded & annotated image storage
├── database/                    # Database folder
├── app.py                       # Main Streamlit dashboard (supports Direct Mode)
├── main.py                      # FastAPI backend + Vision & Power AI engines
├── database.py                  # SQLAlchemy ORM models & SQLite setup
├── requirements.txt             # Python dependencies
├── packages.txt                 # Linux system libs for OpenCV (cloud deploy)
├── run_backend.bat              # Windows launcher for FastAPI backend
├── run_streamlit.bat            # Windows launcher for Streamlit UI
└── run_fullstack.bat            # Windows 1-click launcher (Backend + Streamlit)
```

---

## ⚙️ Installation

```bash
pip install -r requirements.txt
```

*(Optional — only if running the React UI in `frontend/`):*
```bash
cd frontend
npm install
```

---

## 🚀 How to Run Locally

### Option 1: 1-Click Launcher (Windows)
```powershell
.\run_fullstack.bat
```
Starts the FastAPI backend on port `8000`, starts the Streamlit dashboard on port `8501`, and opens your browser.

### Option 2: Separate Terminals

**Terminal 1 — FastAPI Backend:**
```powershell
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- API & Swagger Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

**Terminal 2 — Streamlit UI:**
```powershell
python -m streamlit run app.py --server.port 8501
```
- Streamlit App: [http://localhost:8501](http://localhost:8501)

**Optional — React Vite UI:**
```powershell
cd frontend
npm run dev
```
- React App: [http://localhost:5173](http://localhost:5173)

---

## ☁️ Deploying Online (GitHub + Streamlit Community Cloud)

1. Push this repository to GitHub (all model files in `Models/` are under 10 MB and push directly without Git LFS).
2. Go to [share.streamlit.io](https://share.streamlit.io/) and sign in with GitHub.
3. Click **New app**, choose your repository and branch `main`, and set the main file path to **`app.py`**.
4. Click **Deploy** — Streamlit Cloud will install `requirements.txt` and `packages.txt` and run `app.py` via its built-in Direct Engine mode.
