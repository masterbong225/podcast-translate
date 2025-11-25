# Funkcie projektu

## ✅ Implementované

### Autentifikácia
- ✅ Registrácia cez email a heslo
- ✅ Prihlásenie cez email a heslo
- ✅ OAuth prihlásenie (Google, Apple) - pripravené
- ✅ Session management s NextAuth.js
- ⏳ 2FA (pripravené v schéme, implementácia v pláne)

### Upload a spracovanie
- ✅ Upload audio súborov (MP3, WAV, M4A)
- ✅ Upload video súborov (MP4)
- ✅ Vloženie linkov (YouTube, Spotify, RSS)
- ✅ Drag & drop upload
- ✅ Progress tracking

### Speech-to-Text (STT)
- ✅ OpenAI Whisper integrácia
- ✅ Automatická detekcia jazyka
- ✅ Podpora viacerých jazykov

### Preklad
- ✅ DeepL integrácia
- ✅ OpenAI fallback pre preklad
- ✅ Podpora viacerých jazykov

### Text-to-Speech (TTS)
- ✅ OpenAI TTS (syntetický hlas)
- ✅ Podpora viacerých jazykov
- ⏳ Klonovanie hlasu (pripravené v schéme)

### Video processing
- ✅ FFmpeg integrácia
- ✅ Extrakcia audia z videa
- ✅ Dabing videa (nahradenie audia)
- ⏳ Lipsync (v pláne)

### Predplatné a platby
- ✅ Systém predplatného (FREE, BASIC, PREMIUM, PRO, ENTERPRISE)
- ✅ Správa kredít (minúty)
- ✅ Stripe integrácia
- ⏳ PayPal integrácia (pripravené v kóde)
- ✅ Webhook handling pre Stripe

### Admin panel
- ✅ Prehľad štatistík
- ✅ Zoznam používateľov
- ⏳ Detailné štatistiky (v pláne)

### UI/UX
- ✅ Moderný dizajn s Tailwind CSS
- ✅ Responzívny layout
- ✅ Loading states
- ✅ Error handling

## ⏳ V pláne

### Klonovanie hlasu
- Integrácia s ElevenLabs alebo Play.ht
- Tréning hlasu z pôvodného audia
- Použitie klonovaného hlasu v TTS

### Lipsync
- Synchronizácia pohybu úst s dabingom
- Integrácia s Wav2Lip alebo podobným nástrojom

### API
- REST API pre externé integrácie
- API keys management
- Rate limiting

### Ďalšie funkcie
- Batch processing (hromadné spracovanie)
- Export titulkov (SRT)
- Histórie projektov s vyhľadávaním
- Zdieľanie projektov
- Email notifikácie
- Webhook notifikácie

## 🔧 Technické poznámky

### Backend
- FastAPI pre audio/video processing
- Asynchrónne spracovanie (v produkcii použite queue systém)
- Cloud storage pre uploads (v produkcii)

### Frontend
- Next.js 14 s App Router
- React Query pre data fetching
- Zustand pre state management (ak potrebné)

### Databáza
- PostgreSQL s Prisma ORM
- Migrácie pripravené

### Deployment
- Frontend: Vercel/Netlify
- Backend: vlastný hosting (Docker, Kubernetes)
- Databáza: managed PostgreSQL
- Storage: AWS S3 / GCP Storage / Azure Blob

