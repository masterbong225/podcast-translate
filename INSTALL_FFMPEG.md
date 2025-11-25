# Inštalácia FFmpeg pre Windows

## ❌ Problém

Chyba: `[WinError 2] The system cannot find the file specified`

**Príčina:** FFmpeg nie je nainštalovaný alebo nie je v PATH. Whisper potrebuje FFmpeg pre spracovanie audio súborov.

## ✅ Riešenie - Inštalácia FFmpeg

### Metóda 1: Pomocou Chocolatey (Odporúčané)

1. **Nainštalujte Chocolatey** (ak ho nemáte):
   ```powershell
   Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
   ```

2. **Nainštalujte FFmpeg**:
   ```powershell
   choco install ffmpeg
   ```

3. **Reštartujte terminál** a skontrolujte:
   ```powershell
   ffmpeg -version
   ```

### Metóda 2: Manuálna inštalácia

1. **Stiahnite FFmpeg:**
   - Choďte na: https://www.gyan.dev/ffmpeg/builds/
   - Stiahnite "ffmpeg-release-essentials.zip"

2. **Rozbaľte súbor:**
   - Rozbaľte do napr. `C:\ffmpeg`

3. **Pridajte do PATH:**
   - Otvorte "System Properties" → "Environment Variables"
   - V "System variables" nájdite "Path"
   - Kliknite "Edit" → "New"
   - Pridajte: `C:\ffmpeg\bin`
   - Kliknite "OK" na všetkých oknách

4. **Reštartujte terminál** a skontrolujte:
   ```powershell
   ffmpeg -version
   ```

### Metóda 3: Pomocou winget (Windows 10/11)

```powershell
winget install ffmpeg
```

## ✅ Overenie inštalácie

Po inštalácii spustite v termináli:

```powershell
ffmpeg -version
```

Mali by ste vidieť informácie o verzii FFmpeg.

## ⚠️ Dôležité

- **Po inštalácii FFmpeg musíte reštartovať terminál** (alebo celý počítač)
- **Reštartujte backend** po inštalácii FFmpeg
- FFmpeg musí byť dostupný v PATH

## 🔍 Testovanie

Po inštalácii a reštarte backendu skúste znova vytvoriť projekt. Whisper by mal teraz fungovať správne.

