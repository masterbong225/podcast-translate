# Vysvetlenie Whisper varovania

## ⚠️ Varovanie

```
UserWarning: FP16 is not supported on CPU; using FP32 instead
```

## 📝 Čo to znamená?

**FP16** = Half Precision (16-bit floating point)  
**FP32** = Single Precision (32-bit floating point)

- **FP16** je rýchlejšie a používa menej pamäte, ale vyžaduje GPU (grafickú kartu)
- **FP32** je pomalšie, ale funguje na CPU (procesor)

## ✅ Je to problém?

**NIE!** Toto je len **informačné varovanie**, nie chyba.

- Whisper automaticky prepne na FP32, pretože beží na CPU
- Všetko funguje správne, len môže byť trochu pomalšie
- Ak máte GPU s CUDA podporou, Whisper by použil FP16 a bol by rýchlejší

## 🔍 Prečo sa to zobrazuje?

- Whisper sa pokúša použiť FP16 (rýchlejšie)
- Zistí, že CPU nepodporuje FP16
- Automaticky prepne na FP32
- Zobrazí varovanie, aby ste vedeli, čo sa deje

## 💡 Môžem to ignorovať?

**ÁNO!** Môžete to úplne ignorovať. Je to normálne správanie.

## 🚀 Ako to vypnúť (voliteľné)?

Ak chcete, môžete toto varovanie potlačiť v `backend/main.py`:

```python
import warnings
warnings.filterwarnings("ignore", category=UserWarning, module="whisper")
```

Ale **nie je to potrebné** - varovanie neovplyvňuje funkčnosť.

## 📊 Výkon

- **FP32 na CPU**: Funguje, ale pomalšie (normálne pre CPU)
- **FP16 na GPU**: Rýchlejšie (ak máte GPU s CUDA)

Pre väčšinu používateľov je FP32 na CPU úplne v poriadku!

