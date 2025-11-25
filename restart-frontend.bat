@echo off
echo ========================================
echo  RESTART NEXT.JS FRONTEND
echo ========================================
echo.

echo [1/4] Zastavujem Node.js procesy...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/4] Vymazavam Next.js cache...
if exist .next (
    rmdir /s /q .next
    echo Cache vymazana
) else (
    echo Cache neexistuje
)

echo [3/4] Cakam 2 sekundy...
timeout /t 2 /nobreak >nul

echo [4/4] Spustam Next.js...
echo.
echo ========================================
echo  Next.js sa spusta na http://localhost:3000
echo  Stlacte Ctrl+C pre zastavenie
echo ========================================
echo.

npm run dev
