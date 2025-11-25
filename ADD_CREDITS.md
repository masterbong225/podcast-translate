# Ako pridať testovacie kredity

## Rýchle riešenie

Ak nemáte kredity a chcete testovať aplikáciu, máte niekoľko možností:

### 1. Nový účet automaticky dostane 10 minút

Keď sa zaregistrujete, automaticky dostanete **10 minút testovacích kredítov**.

### 2. Pridať kredity cez API (pre testovanie)

Môžete použiť tento endpoint na pridanie kredít:

**V prehliadači (konzola):**
```javascript
fetch('/api/admin/add-credits', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ credits: 10 })
})
.then(res => res.json())
.then(data => console.log(data))
```

**Alebo pomocou curl:**
```bash
curl -X POST http://localhost:3000/api/admin/add-credits \
  -H "Content-Type: application/json" \
  -d '{"credits": 10}'
```

### 3. Pridať kredity priamo do databázy

Ak chcete pridať kredity priamo do databázy:

```bash
# Otvorte databázu
npx prisma studio
```

Alebo pomocou SQL:
```sql
-- V Prisma Studio alebo SQLite databáze
UPDATE User SET credits = credits + 10 WHERE email = 'vas@email.com';
```

### 4. Zmeniť subscription tier

Pre neobmedzené testovanie môžete zmeniť subscription tier na ENTERPRISE:

```sql
UPDATE User SET subscriptionTier = 'ENTERPRISE' WHERE email = 'vas@email.com';
```

## Koľko kredít potrebujem?

- **1 minúta audio/video** = 1 kredit (minúta)
- **10 minút** = dosť na základné testovanie
- **30 minút** = dosť na testovanie väčších súborov

## Tipy

- Pre testovanie použite **krátke audio súbory** (1-2 minúty)
- FREE tier má **10 minút** pri registrácii
- Po spotrebovaní kredít môžete pridať ďalšie cez API endpoint

