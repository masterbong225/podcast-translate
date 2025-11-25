# Návod na nastavenie projektu

## Požiadavky

- Node.js 18+ 
- Python 3.10+
- PostgreSQL
- FFmpeg (pre video processing)

## Krok 1: Inštalácia závislostí

### Frontend
```bash
npm install
```

### Backend
```bash
cd backend
pip install -r requirements.txt
```

## Krok 2: Nastavenie databázy

1. Vytvorte PostgreSQL databázu:
```sql
CREATE DATABASE podcast_translator;
```

2. Nastavte `DATABASE_URL` v `.env.local`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/podcast_translator"
```

3. Spustite migrácie:
```bash
npx prisma migrate dev
npx prisma generate
```

## Krok 3: Konfigurácia premenných prostredia

Skopírujte `.env.example` do `.env.local` a vyplňte:

```bash
cp .env.example .env.local
```

### Povinné kľúče:
- `NEXTAUTH_SECRET` - vygenerujte náhodný reťazec
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - pre STT a TTS
- `DEEPL_API_KEY` - pre preklad (voliteľné, fallback na OpenAI)

### Voliteľné (pre platby):
- `STRIPE_SECRET_KEY` a `STRIPE_PUBLISHABLE_KEY`
- `PAYPAL_CLIENT_ID` a `PAYPAL_CLIENT_SECRET`

### Voliteľné (pre OAuth):
- `GOOGLE_CLIENT_ID` a `GOOGLE_CLIENT_SECRET`
- `APPLE_ID` a `APPLE_SECRET`

## Krok 4: Inštalácia FFmpeg

### Windows:
```bash
# Pomocou Chocolatey
choco install ffmpeg

# Alebo stiahnuť z https://ffmpeg.org/download.html
```

### macOS:
```bash
brew install ffmpeg
```

### Linux:
```bash
sudo apt-get install ffmpeg
```

## Krok 5: Spustenie aplikácie

### Development režim

1. Spustite frontend:
```bash
npm run dev
```

2. V novom termináli spustite backend:
```bash
npm run backend:dev
```

Aplikácia bude dostupná na:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

## Krok 6: Vytvorenie prvého používateľa

1. Otvorte http://localhost:3000/register
2. Vytvorte účet
3. Prihláste sa a začnite používať aplikáciu

## Produkčné nasadenie

### Frontend (Vercel/Netlify)
```bash
npm run build
```

### Backend
- Použite gunicorn alebo uvicorn s reverse proxy (nginx)
- Nastavte environment variables
- Nastavte cloud storage pre uploads/outputs (AWS S3, GCP, Azure)

### Databáza
- Použite managed PostgreSQL (AWS RDS, Supabase, Railway, atď.)

## Poznámky

- Uploady sú momentálne ukladané lokálne v `uploads/` a `outputs/`
- V produkcii použite cloud storage (S3, GCP Storage, Azure Blob)
- Pre queue systém použite Redis + Celery alebo AWS SQS
- Pre monitoring použite Sentry alebo podobný nástroj

