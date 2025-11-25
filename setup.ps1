# Setup script pre podcast-translator projekt (PowerShell)

Write-Host "🚀 Nastavenie projektu Podcast Translator..." -ForegroundColor Cyan

# 1. Kontrola Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js nie je nainštalovaný. Prosím, nainštalujte Node.js 18+" -ForegroundColor Red
    exit 1
}

# 2. Kontrola Python
try {
    $pythonVersion = python --version
    Write-Host "✅ Python: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Python 3 nie je nainštalovaný. Prosím, nainštalujte Python 3.10+" -ForegroundColor Red
    exit 1
}

# 3. Kontrola FFmpeg
try {
    $ffmpegVersion = ffmpeg -version 2>&1 | Select-Object -First 1
    Write-Host "✅ FFmpeg: $ffmpegVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠️  FFmpeg nie je nainštalovaný. Prosím, nainštalujte FFmpeg pre video processing" -ForegroundColor Yellow
    Write-Host "   Windows: choco install ffmpeg" -ForegroundColor Yellow
}

# 4. Inštalácia frontend závislostí
Write-Host ""
Write-Host "📦 Inštalácia frontend závislostí..." -ForegroundColor Cyan
npm install

# 5. Inštalácia backend závislostí
Write-Host ""
Write-Host "📦 Inštalácia backend závislostí..." -ForegroundColor Cyan
Set-Location backend
pip install -r requirements.txt
Set-Location ..

# 6. Kontrola .env.local
if (-not (Test-Path .env.local)) {
    Write-Host ""
    Write-Host "⚠️  .env.local súbor neexistuje" -ForegroundColor Yellow
    Write-Host "   Vytvorte .env.local súbor s nasledujúcimi premennými:" -ForegroundColor Yellow
    Write-Host "   - NEXTAUTH_SECRET" -ForegroundColor Yellow
    Write-Host "   - DATABASE_URL" -ForegroundColor Yellow
    Write-Host "   - OPENAI_API_KEY" -ForegroundColor Yellow
    Write-Host "   - BACKEND_URL (voliteľné, default: http://localhost:8000)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   Pre generovanie NEXTAUTH_SECRET použite:" -ForegroundColor Yellow
    Write-Host "   openssl rand -base64 32" -ForegroundColor Yellow
} else {
    Write-Host "✅ .env.local súbor existuje" -ForegroundColor Green
}

# 7. Kontrola databázy
Write-Host ""
Write-Host "🗄️  Nastavenie databázy..." -ForegroundColor Cyan
Write-Host "   Spustite migrácie:" -ForegroundColor Yellow
Write-Host "   npx prisma migrate dev" -ForegroundColor Yellow
Write-Host "   npx prisma generate" -ForegroundColor Yellow

Write-Host ""
Write-Host "✅ Setup dokončený!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Ďalšie kroky:" -ForegroundColor Cyan
Write-Host "   1. Nastavte .env.local s potrebnými API kľúčmi" -ForegroundColor White
Write-Host "   2. Spustite migrácie: npx prisma migrate dev" -ForegroundColor White
Write-Host "   3. Spustite frontend: npm run dev" -ForegroundColor White
Write-Host "   4. V novom termináli spustite backend: npm run backend:dev" -ForegroundColor White
Write-Host ""
Write-Host "🌐 Aplikácia bude dostupná na:" -ForegroundColor Cyan
Write-Host "   - Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   - Backend API: http://localhost:8000" -ForegroundColor White

