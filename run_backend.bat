@echo off
title Solar Doctor - Backend Engine
echo ========================================================
echo Starting Solar Doctor Backend Engine on Port 8000...
echo ========================================================
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
