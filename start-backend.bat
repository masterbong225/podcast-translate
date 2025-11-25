@echo off
echo ========================================
echo Spustenie Backend API
echo ========================================
echo.
cd backend
echo Kontrola Python...
python --version
echo.
echo Spustenie backendu na http://localhost:8000
echo.
python -m uvicorn main:app --host 127.0.0.1 --port 8000
pause

