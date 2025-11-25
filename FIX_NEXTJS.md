# Riešenie problémov s Next.js (404 chyby)

## ❌ Problém: Chyby 404 pre statické súbory

Ak vidíte chyby typu:
```
GET http://localhost:3000/_next/static/css/app/layout.css net::ERR_ABORTED 404
GET http://localhost:3000/_next/static/chunks/... net::ERR_ABORTED 404
```

## ✅ Riešenie

### Krok 1: Zastavte Next.js server

Ak beží `npm run dev`, zastavte ho (Ctrl+C v termináli).

### Krok 2: Vymazať cache

```bash
# Windows
rmdir /s /q .next

# Alebo PowerShell
Remove-Item -Recurse -Force .next
```

### Krok 3: Reštartovať Next.js

```bash
npm run dev
```

### Krok 4: Obnoviť stránku

V prehliadači:
- Stlačte Ctrl+Shift+R (hard refresh)
- Alebo Ctrl+F5
- Alebo zatvorte a znova otvorte prehliadač

## 🔄 Rýchly reštart (Windows)

Dvojkliknite na: **restart-frontend.bat**

Alebo v PowerShell:
```powershell
.\restart-frontend.bat
```

## 🐛 Ak problémy pretrvávajú

### 1. Skontrolujte, či Next.js beží

Otvorte http://localhost:3000 - mala by sa zobraziť stránka.

### 2. Skontrolujte porty

```bash
netstat -ano | findstr :3000
```

Ak je port obsadený, buď:
- Zastavte proces na porte 3000
- Alebo zmeňte port: `npm run dev -- -p 3001`

### 3. Skontrolujte node_modules

```bash
# Vymazať a reinštalovať
rmdir /s /q node_modules
npm install
```

### 4. Skontrolujte chyby v konzole

Otvorte Developer Tools (F12) a pozrite sa na:
- Console tab - pre JavaScript chyby
- Network tab - pre chyby pri načítaní súborov

## 📝 Tipy

- **Vždy reštartujte Next.js po zmene konfigurácie** (next.config.js, .env.local)
- **Použite hard refresh** (Ctrl+Shift+R) po zmene kódu
- **Sledujte Next.js konzolu** - tam uvidíte chyby kompilácie

