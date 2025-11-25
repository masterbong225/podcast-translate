# Rýchly štart

## 1. Inštalácia závislostí

### Windows (PowerShell)
```powershell
.\setup.ps1
```

### Linux/macOS
```bash
chmod +x setup.sh
./setup.sh
```

### Manuálne
```bash
# Frontend
npm install

# Backend
cd backend
pip install -r requirements.txt
cd ..
```

## 2. Nastavenie environment variables

Vytvorte `.env.local` súbor v root adresári projektu:

```env
# Povinné
NEXTAUTH_SECRET=vygenerujte-nahodny-retazec
DATABASE_URL="postgresql://user:password@localhost:5432/podcast_translator"
OPENAI_API_KEY=sk-vas-openai-api-key

# Voliteľné
BACKEND_URL=http://localhost:8000
DEEPL_API_KEY=vas-deepl-key
```

**Generovanie NEXTAUTH_SECRET:**
```bash
# Windows (PowerShell)
[Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes([System.Guid]::NewGuid().ToString()))

# Linux/macOS
openssl rand -base64 32
```

## 3. Nastavenie databázy

```bash
# Vytvorenie databázy (ak ešte neexistuje)
# PostgreSQL: CREATE DATABASE podcast_translator;

# Spustenie migrácií
npx prisma migrate dev
npx prisma generate
```

## 4. Spustenie aplikácie

### Terminal 1 - Frontend
```bash
npm run dev
```

### Terminal 2 - Backend
```bash
npm run backend:dev
```

## 5. Prvé použitie

1. Otvorte http://localhost:3000
2. Vytvorte účet na `/register`
3. Prihláste sa
4. Prejdite na Dashboard (`/dashboard`)
5. Nahrajte audio/video súbor alebo vložte YouTube link
6. Vyberte jazyky a spustite preklad

## Testovanie

### Test backend API
```bash
curl http://localhost:8000/health
```

Očakávaná odpoveď:
```json
{"status": "healthy"}
```

### Test frontend
Otvorte http://localhost:3000 - mala by sa zobraziť úvodná stránka.

## Riešenie problémov

### Backend sa nespúšťa
- Skontrolujte, či máte Python 3.10+
- Skontrolujte, či sú nainštalované všetky závislosti: `pip install -r backend/requirements.txt`
- Skontrolujte, či port 8000 nie je obsadený

### Frontend sa nespúšťa
- Skontrolujte, či máte Node.js 18+
- Skontrolujte, či sú nainštalované závislosti: `npm install`
- Skontrolujte, či port 3000 nie je obsadený

### Chyby pri spracovaní
- Skontrolujte, či máte nastavený `OPENAI_API_KEY` v `.env.local`
- Skontrolujte, či backend beží na porte 8000
- Skontrolujte konzolu backendu pre detailnejšie chybové správy

### FFmpeg chyby
- Uistite sa, že máte nainštalovaný FFmpeg
- Windows: `choco install ffmpeg`
- macOS: `brew install ffmpeg`
- Linux: `sudo apt-get install ffmpeg`

### Databázové chyby
- Skontrolujte `DATABASE_URL` v `.env.local`
- Uistite sa, že PostgreSQL beží
- Skontrolujte, či databáza existuje

## Ďalšie kroky

Po úspešnom spustení:
1. Otestujte upload audio súboru
2. Otestujte upload video súboru
3. Otestujte YouTube link
4. Skontrolujte download funkčnosť
5. Skontrolujte export titulkov

Podrobnejšie informácie nájdete v `FINAL_STEPS.md`.

