# Backend Watchdog - Auto-restart mechanizmus
$ErrorActionPreference = "Continue"

$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendPath = Join-Path $scriptPath "backend"

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  BACKEND WATCHDOG - Auto-restart" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "`nBackend sa automaticky reštartuje pri páde" -ForegroundColor Yellow
Write-Host "Stlačte Ctrl+C pre zastavenie" -ForegroundColor Yellow
Write-Host ""

Set-Location $backendPath

try {
    python watchdog.py
} catch {
    Write-Host "`n❌ Chyba pri spúšťaní watchdog: $_" -ForegroundColor Red
    Read-Host "`nStlačte Enter pre ukončenie"
}

