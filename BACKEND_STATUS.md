# Status Backendu

## ✅ Backend beží!

Ak vidíte správu:
```json
{"message":"Podcast Translator API","status":"running"}
```

Znamená to, že backend API beží správne na http://localhost:8000

## ⚠️ Chyba v konzole prehliadača

Chyba:
```
Uncaught (in promise) Error: A listener indicated an asynchronous response...
```

**Toto NIE JE chyba našej aplikácie!** Toto je chyba z browser extension (napr. ad blocker, password manager, atď.). Môžete ju ignorovať.

## 🔍 Testovanie komunikácie

### 1. Skontrolujte, či backend odpovedá:

Otvorte v prehliadači: http://localhost:8000/health

Mali by ste vidieť:
```json
{"status": "healthy"}
```

### 2. Skúste vytvoriť projekt

1. Obnovte stránku aplikácie (F5)
2. Skúste nahrať **malý audio súbor** (1-2 minúty)
3. Vyberte jazyky
4. Kliknite na "Začať preklad"

### 3. Sledujte backend konzolu

V termináli, kde beží backend, by ste mali vidieť:
```
Received process request for project: ...
Starting STT for project ...
Loading Whisper model... (môže to trvať niekoľko minút pri prvom spustení)
```

## ⏱️ Prvé spustenie

**Dôležité:** Pri prvom spustení sa Whisper model musí stiahnuť a načítať. To môže trvať:
- **Tiny model**: ~1-2 minúty
- **Base model**: ~5-10 minút
- **Larger models**: 15+ minút

Po prvom načítaní bude rýchlejší.

## 🐛 Ak projekt stále zlyháva

1. **Skontrolujte backend konzolu** - tam uvidíte detailné chyby
2. **Skontrolujte Network tab** v Developer Tools (F12)
3. **Skúste menší súbor** - začnite s 30 sekundovým audio súborom
4. **Skontrolujte OpenAI API kľúč** - musí byť nastavený v `.env.local`

## 📝 Tipy

- **Prvý test**: Použite krátky audio súbor (30 sekúnd - 1 minúta)
- **Sledujte backend konzolu**: Tam uvidíte, čo sa deje
- **Trpezlivosť**: Prvé spracovanie môže trvať dlhšie kvôli načítaniu modelu

