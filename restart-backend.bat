@echo off
echo ========================================
echo  RESTART BACKEND (FASTAPI)
echo ========================================
echo.

echo [1/4] Zastavujem Python procesy (uvicorn)...
taskkill /F /IM python.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/4] Cakam 2 sekundy...
timeout /t 2 /nobreak >nul

echo [3/4] Prechadzam do backend adresara...
cd backend

echo [4/4] Spustam backend...
echo.
echo ========================================
echo  Backend sa spusta na http://127.0.0.1:8000
echo  Stlacte Ctrl+C pre zastavenie
echo ========================================
echo.

python -m uvicorn main:app --host 127.0.0.1 --port 8000

