Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Spustenie Backend API" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Set-Location backend

Write-Host "Kontrola Python..." -ForegroundColor Yellow
python --version
Write-Host ""

Write-Host "Spustenie backendu na http://localhost:8000" -ForegroundColor Green
Write-Host "Stlačte Ctrl+C pre zastavenie" -ForegroundColor Yellow
Write-Host ""

python -m uvicorn main:app --host 127.0.0.1 --port 8000

