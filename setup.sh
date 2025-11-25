#!/bin/bash

# Setup script pre podcast-translator projekt

echo "🚀 Nastavenie projektu Podcast Translator..."

# 1. Kontrola Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js nie je nainštalovaný. Prosím, nainštalujte Node.js 18+"
    exit 1
fi

echo "✅ Node.js: $(node --version)"

# 2. Kontrola Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 nie je nainštalovaný. Prosím, nainštalujte Python 3.10+"
    exit 1
fi

echo "✅ Python: $(python3 --version)"

# 3. Kontrola FFmpeg
if ! command -v ffmpeg &> /dev/null; then
    echo "⚠️  FFmpeg nie je nainštalovaný. Prosím, nainštalujte FFmpeg pre video processing"
    echo "   Windows: choco install ffmpeg"
    echo "   macOS: brew install ffmpeg"
    echo "   Linux: sudo apt-get install ffmpeg"
else
    echo "✅ FFmpeg: $(ffmpeg -version | head -n 1)"
fi

# 4. Inštalácia frontend závislostí
echo ""
echo "📦 Inštalácia frontend závislostí..."
npm install

# 5. Inštalácia backend závislostí
echo ""
echo "📦 Inštalácia backend závislostí..."
cd backend
pip install -r requirements.txt
cd ..

# 6. Kontrola .env.local
if [ ! -f .env.local ]; then
    echo ""
    echo "⚠️  .env.local súbor neexistuje"
    echo "   Vytvorte .env.local súbor s nasledujúcimi premennými:"
    echo "   - NEXTAUTH_SECRET"
    echo "   - DATABASE_URL"
    echo "   - OPENAI_API_KEY"
    echo "   - BACKEND_URL (voliteľné, default: http://localhost:8000)"
    echo ""
    echo "   Pre generovanie NEXTAUTH_SECRET:"
    echo "   openssl rand -base64 32"
else
    echo "✅ .env.local súbor existuje"
fi

# 7. Kontrola databázy
echo ""
echo "🗄️  Nastavenie databázy..."
echo "   Spustite migrácie:"
echo "   npx prisma migrate dev"
echo "   npx prisma generate"

echo ""
echo "✅ Setup dokončený!"
echo ""
echo "📝 Ďalšie kroky:"
echo "   1. Nastavte .env.local s potrebnými API kľúčmi"
echo "   2. Spustite migrácie: npx prisma migrate dev"
echo "   3. Spustite frontend: npm run dev"
echo "   4. V novom termináli spustite backend: npm run backend:dev"
echo ""
echo "🌐 Aplikácia bude dostupná na:"
echo "   - Frontend: http://localhost:3000"
echo "   - Backend API: http://localhost:8000"

