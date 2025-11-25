# Návod na nastavenie - Krok za krokom

## ✅ Čo už je hotové (automaticky)

1. ✅ **Node.js a Python** - nainštalované a funkčné
2. ✅ **Frontend závislosti** - nainštalované (npm install)
3. ✅ **Backend závislosti** - nainštalované (pip install)
4. ✅ **Databáza SQLite** - vytvorená a migrácie spustené
5. ✅ **Prisma Client** - vygenerovaný
6. ✅ **.env.local súbor** - vytvorený s NEXTAUTH_SECRET

## 📝 Čo MUSÍTE urobiť VY (2 veci)

### 1. Získať OpenAI API kľúč (POVINNÉ)

**Prečo:** Potrebujete ho pre Speech-to-Text (STT) a Text-to-Speech (TTS)

**Ako:**
1. Choďte na https://platform.openai.com/api-keys
2. Prihláste sa alebo vytvorte účet
3. Kliknite na "Create new secret key"
4. Skopírujte kľúč (začína s `sk-...`)

**Kde vložiť:**
- Otvorte súbor `.env.local` v root adresári projektu
- Nájdite riadok: `OPENAI_API_KEY=sk-your-openai-api-key-here`
- Nahraďte `sk-your-openai-api-key-here` vaším skutočným kľúčom
- Uložte súbor

**Príklad:**
```env
OPENAI_API_KEY=sk-proj-abc123xyz456...
```

### 2. (Voliteľné) DeepL API kľúč

**Prečo:** Pre lepší preklad (ak nemáte, použije sa OpenAI)

**Ako:**
1. Choďte na https://www.deepl.com/pro-api
2. Vytvorte účet a získajte API kľúč
3. Pridajte do `.env.local`:
```env
DEEPL_API_KEY=your-deepl-key-here
```

## 🚀 Spustenie aplikácie

### Krok 1: Spustite Backend (Terminal 1)

```bash
npm run backend:dev
```

Mali by ste vidieť:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

### Krok 2: Spustite Frontend (Terminal 2 - nový terminál)

```bash
npm run dev
```

Mali by ste vidieť:
```
  ▲ Next.js 14.0.4
  - Local:        http://localhost:3000
```

### Krok 3: Otvorte prehliadač

Choďte na: **http://localhost:3000**

## 🎯 Prvé použitie

1. **Vytvorte účet:**
   - Choďte na http://localhost:3000/register
   - Vyplňte email a heslo
   - Kliknite na "Registrovať"

2. **Prihláste sa:**
   - Choďte na http://localhost:3000/login
   - Prihláste sa s vytvoreným účtom

3. **Vytvorte projekt:**
   - Choďte na Dashboard
   - Nahrajte audio/video súbor alebo vložte YouTube link
   - Vyberte jazyky
   - Kliknite na "Začať preklad"

## ⚠️ Dôležité poznámky

### FFmpeg (pre video processing)
- **Ak nemáte FFmpeg:** Video processing nebude fungovať
- **Ako nainštalovať:**
  - Windows: `choco install ffmpeg` alebo stiahnuť z https://ffmpeg.org/download.html
  - macOS: `brew install ffmpeg`
  - Linux: `sudo apt-get install ffmpeg`

### Databáza
- Používame **SQLite** pre development (jednoduchšie)
- Databáza je v súbore `prisma/dev.db`
- Pre produkciu odporúčame PostgreSQL

### Porty
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Uistite sa, že tieto porty nie sú obsadené

## 🐛 Riešenie problémov

### Backend sa nespúšťa
- Skontrolujte, či máte Python 3.10+
- Skontrolujte, či sú nainštalované závislosti: `cd backend && pip install -r requirements.txt`

### Frontend sa nespúšťa
- Skontrolujte, či máte Node.js 18+
- Skontrolujte, či sú nainštalované závislosti: `npm install`

### Chyby pri spracovaní
- Skontrolujte, či máte nastavený `OPENAI_API_KEY` v `.env.local`
- Skontrolujte, či backend beží na porte 8000
- Pozrite sa do konzoly backendu pre detailnejšie chyby

### Databázové chyby
- Skontrolujte, či existuje súbor `prisma/dev.db`
- Skontrolujte `DATABASE_URL` v `.env.local` (mal by byť `file:./dev.db`)

## 📚 Ďalšie informácie

- **QUICK_START.md** - Rýchly štart
- **FINAL_STEPS.md** - Finálne kroky a produkčné vylepšenia
- **README.md** - Hlavná dokumentácia

