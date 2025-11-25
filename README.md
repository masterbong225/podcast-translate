# Prekladateľ podcastov a dabing videí

Webová aplikácia pre preklad podcastov a dabing videí s podporou STT, prekladu a TTS.

## Funkcie

### MVP
- Upload audio súborov (mp3, wav, m4a) alebo linky na podcasty/YouTube
- Speech-to-Text (STT) pomocou OpenAI Whisper
- Preklad do viacerých jazykov
- Text-to-Speech (TTS) - syntetický hlas
- Export preloženého audia/videa

### Premium
- Klonovanie hlasu pôvodného speakera
- Dabing videí s FFmpeg
- Lipsync (v pláne)

## Technológie

### Frontend
- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- NextAuth.js

### Backend
- FastAPI (Python)
- OpenAI Whisper (STT)
- OpenAI/DeepL (preklad)
- FFmpeg (video processing)

## Rýchly štart

Pozri [QUICK_START.md](QUICK_START.md) pre podrobné inštrukcie.

### Základné kroky

```bash
# 1. Inštalácia závislostí
npm install
cd backend && pip install -r requirements.txt && cd ..

# 2. Nastavenie .env.local (pozri .env.example)
# 3. Nastavenie databázy
npx prisma migrate dev
npx prisma generate

# 4. Spustenie aplikácie
npm run dev          # Terminal 1 - Frontend
npm run backend:dev  # Terminal 2 - Backend
```

Aplikácia bude dostupná na:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

## Premenné prostredia

Vytvorte `.env.local` súbor (pozri `QUICK_START.md` pre podrobnosti):

**Povinné:**
- `NEXTAUTH_SECRET` - vygenerujte náhodný reťazec
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - pre STT a TTS

**Voliteľné:**
- `BACKEND_URL` - URL backend API (default: http://localhost:8000)
- `DEEPL_API_KEY` - pre lepší preklad (fallback na OpenAI)
- `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` - pre platby
- `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` - pre platby
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` - pre OAuth
- `APPLE_ID`, `APPLE_SECRET` - pre OAuth

## Cenové balíčky

- **FREE**: 0 €/mesiac - obmedzené funkcie, syntetický hlas
- **BASIC**: 19 €/mesiac - syntetický hlas, 100 minút
- **PREMIUM**: 49 €/mesiac - klonovaný hlas, dabing videí, 300 minút
- **PRO**: 99 €/mesiac - hromadné spracovanie, API, 800 minút
- **ENTERPRISE**: individuálna cena - neobmedzené funkcie

## Dokumentácia

- [QUICK_START.md](QUICK_START.md) - Rýchly štart a nastavenie
- [SETUP.md](SETUP.md) - Podrobný návod na nastavenie
- [FEATURES.md](FEATURES.md) - Zoznam funkcií a plánov
- [FINAL_STEPS.md](FINAL_STEPS.md) - Finálne kroky a produkčné vylepšenia
- [CONTRIBUTING.md](CONTRIBUTING.md) - Príspevky do projektu

## Status projektu

✅ **MVP dokončené** - Všetky základné funkcie sú implementované a pripravené na testovanie.

Hlavné funkcie:
- ✅ Upload audio/video súborov a YouTube/Spotify linkov
- ✅ Speech-to-Text (Whisper)
- ✅ Preklad (DeepL/OpenAI)
- ✅ Text-to-Speech (OpenAI)
- ✅ Video dabing
- ✅ Real-time progress tracking
- ✅ Download hotových súborov
- ✅ Export titulkov (SRT)
- ✅ Validácia kredít a subscription tier

