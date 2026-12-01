@echo off
title Solar Doctor - Streamlit UI
echo ========================================================
echo Starting Solar Doctor Streamlit UI on Port 8501...
echo ========================================================
python -m streamlit run app.py --server.port 8501
pause
