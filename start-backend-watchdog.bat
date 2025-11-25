@echo off
chcp 65001 >nul
cd /d "%~dp0"
cd backend

echo.
echo ========================================
echo   BACKEND WATCHDOG - Auto-restart
echo ========================================
echo.
echo Backend sa automaticky reštartuje pri páde
echo Stlačte Ctrl+C pre zastavenie
echo.

python watchdog.py

pause

