@echo off
title Solar Doctor - Full Stack Launcher
echo ========================================================
echo Launching Solar Doctor Platform (Backend + Streamlit)...
echo ========================================================
echo 1. Starting FastAPI Backend Engine on Port 8000...
start "Solar Doctor Backend" python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

echo 2. Waiting for AI Models to warm up...
timeout /t 3 /nobreak >nul

echo 3. Starting Streamlit Solar Doctor UI on Port 8501...
start "Solar Doctor UI" python -m streamlit run app.py --server.port 8501

timeout /t 3 /nobreak >nul
echo 4. Opening Solar Doctor in your default browser...
start http://localhost:8501

echo ========================================================
echo Solar Doctor is running!
echo Streamlit UI: http://localhost:8501
echo FastAPI API & React UI: http://localhost:8000
echo Swagger API Docs: http://localhost:8000/docs
echo ========================================================
pause
