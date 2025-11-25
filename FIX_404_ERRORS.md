# Riešenie 404 chýb v Next.js

## ❌ Problém: 404 chyby pre statické súbory

Ak vidíte chyby:
```
Failed to load resource: the server responded with a status of 404 (Not Found)
GET http://localhost:3000/_next/static/... 404
```

## ✅ Riešenie - Krok za krokom

### Krok 1: Zastavte Next.js server

Ak beží `npm run dev`:
- Stlačte **Ctrl+C** v termináli
- Počkajte, kým sa úplne zastaví

### Krok 2: Vymazať cache

```bash
# Windows PowerShell
Remove-Item -Recurse -Force .next

# Alebo dvojklik na: restart-frontend.bat
```

### Krok 3: Skontrolovať porty

```bash
# Skontrolovať, či port 3000 nie je obsadený
netstat -ano | findstr :3000
```

Ak je port obsadený:
- Zastavte proces na porte 3000
- Alebo použite iný port: `npm run dev -- -p 3001`

### Krok 4: Reštartovať Next.js

```bash
npm run dev
```

**Dôležité:** Počkajte, kým uvidíte:
```
▲ Next.js 14.0.4
- Local:        http://localhost:3000
✓ Ready in X seconds
```

### Krok 5: Hard refresh v prehliadači

- **Ctrl+Shift+R** (Windows/Linux)
- **Cmd+Shift+R** (Mac)
- Alebo zatvorte a znova otvorte prehliadač

## 🔍 Diagnostika

### Skontrolujte Next.js konzolu

V termináli, kde beží `npm run dev`, by ste mali vidieť:
- ✅ `Compiled successfully`
- ✅ `Ready in X seconds`
- ❌ Ak vidíte chyby kompilácie, opravte ich

### Skontrolujte Developer Tools

1. Otvorte Developer Tools (F12)
2. Choďte na **Network** tab
3. Obnovte stránku (F5)
4. Pozrite sa, ktoré súbory vracajú 404

### Skontrolujte Console

1. Otvorte Developer Tools (F12)
2. Choďte na **Console** tab
3. Pozrite sa na chybové správy

## ⚠️ O chybe "listener indicated an asynchronous response"

Toto **NIE JE chyba našej aplikácie!**

Toto je chyba z **browser extension** (napr. ad blocker, password manager, atď.). Môžete ju **ignorovať** - neovplyvňuje funkčnosť aplikácie.

## 🐛 Ak problémy pretrvávajú

### 1. Skontrolujte node_modules

```bash
# Vymazať a reinštalovať
rmdir /s /q node_modules
npm install
```

### 2. Skontrolujte TypeScript chyby

```bash
npm run lint
```

### 3. Skontrolujte, či všetky súbory sú správne

Uistite sa, že:
- `app/layout.tsx` existuje a je správny
- `app/globals.css` existuje
- `app/providers.tsx` existuje

### 4. Skúste iný port

```bash
npm run dev -- -p 3001
```

Potom otvorte: http://localhost:3001

## 📝 Tipy

- **Vždy reštartujte Next.js po zmene konfigurácie**
- **Použite hard refresh** po zmene kódu
- **Sledujte Next.js konzolu** - tam uvidíte skutočné problémy
- **Ignorujte browser extension chyby** - nie sú od našej aplikácie

