Write-Host "========================================" -ForegroundColor Cyan
Write-Host " RESTART BACKEND (FASTAPI)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/4] Zastavujem Python procesy (uvicorn)..." -ForegroundColor Yellow
Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*uvicorn*" } | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host "[2/4] Čakám 2 sekundy..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

Write-Host "[3/4] Prechádzam do backend adresára..." -ForegroundColor Yellow
Set-Location backend

Write-Host "[4/4] Spúšťam backend..." -ForegroundColor Yellow
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Backend sa spúšťa na http://127.0.0.1:8000" -ForegroundColor Green
Write-Host " Stlačte Ctrl+C pre zastavenie" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

python -m uvicorn main:app --host 127.0.0.1 --port 8000

