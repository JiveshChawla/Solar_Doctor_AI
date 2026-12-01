# ☀️ Solar Panel Health Monitoring & Power Forecasting System
**PBL Semester 7 Project | Symbiosis Institute of Technology (SIT), Nagpur**
**Group No:** 7040 | **Guided by:** Dr. Shreyas Hole  
**Team Members:** Ammar Ghasletwala, Jivesh Chawla, Karan Deshmukh

---

## 📌 Project Overview
This project presents an end-to-end intelligent monitoring system designed for commercial and residential solar installations. It combines two core AI models to maximize solar plant efficiency:
1. **Model 1 (Tabular Power Forecaster):** An XGBoost regressor that predicts instantaneous power generation (kW) based on environmental sensor records (Solar Irradiance, Ambient/Module Temperatures, Hour, and Day).
2. **Model 2 (Vision Defect Classifier):** A deep learning vision model (YOLO / MobileNetV2 fine-tuned via bio-inspired optimization) that detects surface anomalies and structural faults from panel images across 6 critical categories: `Clean`, `Dusty`, `Bird-drop`, `Snow-Covered`, `Physical-Damage`, and `Electrical-damage`.

The system is deployed via a high-performance **FastAPI backend**, an SQLite database for telemetry logging and audit trails, and an intuitive **Streamlit frontend** designed for both everyday users and plant engineers.

---

## 🛠️ Tools, Technologies & Software Stack

* **Programming Language:** Python 3.11+
* **Deep Learning & Computer Vision:** PyTorch, TorchVision, Ultralytics YOLO, OpenCV, Pillow (PIL)
* **Tabular Machine Learning & Statistics:** XGBoost, Scikit-Learn, Pandas, NumPy
* **Backend Framework:** FastAPI, Uvicorn, Pydantic
* **Database & Persistence:** SQLite, SQLAlchemy ORM, Joblib
* **Frontend Dashboard:** Streamlit, Requests
* **Development Environment:** VS Code, Google Colab (Model Training), Git

---

## 📂 Project Directory Structure

Ensure your project workspace is structured as follows:

```text
Solar_App/
│
├── Models/
│   ├── solar_model.pkl              # Model 1: XGBoost Regressor weights
│   ├── solar_scaler.pkl             # Model 1: StandardScaler object
│   └── best.pt                      # Model 2: Vision classifier / detector weights
│
├── uploads/                         # Auto-created folder for inspection image captures
├── database/                        # Auto-created SQLite database storage
├── main.py                          # FastAPI Backend Engine (Model APIs & DB persistence)
├── app.py                           # Streamlit Frontend Dashboard UI
├── database.py                      # SQLAlchemy database models and session setup
└── README.md                        # Project Documentation
```

---

## ⚙️ Step-by-Step Execution Instructions

### Step 1: Install Dependencies
Open your terminal in the project root directory (`Solar_App`) and install the required Python packages:
```powershell
pip install fastapi uvicorn streamlit requests torch torchvision ultralytics opencv-python pillow pandas numpy scikit-learn xgboost joblib sqlalchemy
```

### Step 2: Verify Model Artifacts
Make sure your trained model files (`solar_model.pkl`, `solar_scaler.pkl`, and `best.pt`) are correctly placed inside the **`Models/`** subfolder.

### Step 3: Start the FastAPI Backend (Terminal 1)
Run the backend server using Uvicorn:
```powershell
python -m uvicorn main:app --port 8000
```
*Look for confirmation:* `[SUCCESS] Model 1 (Tabular) loaded successfully` and `[SUCCESS] Model 2 loaded successfully`. Leave this terminal running.

### Step 4: Start the Streamlit Frontend (Terminal 2)
Open a **second terminal tab** in VS Code and launch the web dashboard:
```powershell
python -m streamlit run app.py
```
Your default browser will automatically open **`http://localhost:8501`**.

---

## 🌟 Key Features of the Web App
1. **Interactive Power Forecasting:** Sliders for environmental sensor data feed into Model 1 to calculate expected output in kW and spot efficiency gaps.
2. **AI Image Defect Diagnosis:** Drag-and-drop panel image uploader with an automated **Image Validity Guard** (rejects blank/non-solar photos) and instant multi-fault classification (`Dusty`, `Bird-drop`, `Electrical-damage`, etc.) backed by plain-language maintenance SOPs.
3. **Database Audit Logs:** Automatically persists all predictions and image inspections into an SQLite database with timestamp tracking and issue resolution toggles.