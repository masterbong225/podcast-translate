# Riešenie problémov

## ❌ Chyba: "fetch failed" alebo "Backend API nie je dostupný"

### Príčina
Backend API nebeží na porte 8000, takže frontend sa nemôže pripojiť.

### Riešenie

**Krok 1: Spustite backend**

Otvorte **nový terminál/PowerShell** a spustite:

```bash
cd c:\Users\divek\podcast-translator
npm run backend:dev
```

Mali by ste vidieť:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

**Krok 2: Skontrolujte, či backend beží**

V **ďalšom termináli** spustite:

```bash
curl http://localhost:8000/health
```

Alebo otvorte v prehliadači: http://localhost:8000/health

Mali by ste vidieť:
```json
{"status": "healthy"}
```

**Krok 3: Skontrolujte porty**

Uistite sa, že:
- Frontend beží na porte **3000** (Terminal 1)
- Backend beží na porte **8000** (Terminal 2)

**Krok 4: Skontrolujte .env.local**

Uistite sa, že v `.env.local` máte:
```env
BACKEND_URL=http://localhost:8000
```

### Dôležité poznámky

- **Backend a Frontend musia bežať súčasne** v dvoch rôznych termináloch
- Ak backend nebeží, všetky požiadavky na spracovanie zlyhajú
- Backend potrebuje Python a všetky závislosti nainštalované

## ❌ Chyba: "Nemáte dostatok kredít"

### Riešenie

Pridajte kredity cez konzolu prehliadača (F12 → Console):

```javascript
fetch('/api/admin/add-credits', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ credits: 10 })
})
.then(res => res.json())
.then(data => {
  console.log('✅ Pridané kredity:', data);
  alert(`Pridaných ${data.credits} minút kredít!`);
  location.reload();
})
```

## ❌ Chyba pri spracovaní súboru

### Možné príčiny:

1. **Backend nebeží** - pozri vyššie
2. **Chýba OpenAI API kľúč** - skontrolujte `.env.local`
3. **Súbor je príliš veľký** - max 100 MB
4. **Nesprávny formát** - podporované: MP3, WAV, M4A, MP4

### Riešenie:

1. Skontrolujte konzolu backendu pre detailnejšie chyby
2. Skontrolujte, či máte nastavený `OPENAI_API_KEY`
3. Skúste menší súbor na testovanie

## ❌ Chyba pri stiahnutí YouTube/Spotify

### Príčina
Chýba `yt-dlp` alebo nie je správne nainštalovaný.

### Riešenie

```bash
cd backend
pip install yt-dlp
```

## ❌ Chyba pri video processing

### Príčina
Chýba FFmpeg.

### Riešenie

**Windows:**
```bash
choco install ffmpeg
```

Alebo stiahnuť z: https://ffmpeg.org/download.html

## ✅ Kontrolný zoznam

Pred testovaním skontrolujte:

- [ ] Backend beží (`npm run backend:dev`)
- [ ] Frontend beží (`npm run dev`)
- [ ] Backend odpovedá na http://localhost:8000/health
- [ ] Máte nastavený `OPENAI_API_KEY` v `.env.local`
- [ ] Máte kredity (nový účet má 10 minút)
- [ ] Databáza je vytvorená (`prisma/dev.db` existuje)

## 📞 Ďalšia pomoc

Ak problémy pretrvávajú:
1. Skontrolujte konzolu backendu pre chybové správy
2. Skontrolujte konzolu prehliadača (F12)
3. Skontrolujte Network tab v Developer Tools

