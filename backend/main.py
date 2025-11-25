from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel
from typing import Optional
import os
import asyncio
from pathlib import Path

# Načítať environment variables z .env súboru
try:
    from dotenv import load_dotenv
    # Skúsiť načítať .env z root projektu (kde je .env.local)
    env_path = Path(__file__).parent.parent / '.env.local'
    if env_path.exists():
        load_dotenv(env_path)
        print(f"✅ Loaded environment variables from: {env_path}")
    else:
        # Skúsiť .env v root
        env_path = Path(__file__).parent.parent / '.env'
        if env_path.exists():
            load_dotenv(env_path)
            print(f"✅ Loaded environment variables from: {env_path}")
        else:
            # Skúsiť .env v backend adresári
            env_path = Path(__file__).parent / '.env'
            if env_path.exists():
                load_dotenv(env_path)
                print(f"✅ Loaded environment variables from: {env_path}")
            else:
                print("⚠️  No .env file found - using system environment variables")
except ImportError:
    print("⚠️  python-dotenv not installed - using system environment variables only")
try:
    import whisper
except ImportError:
    try:
        import openai_whisper as whisper
    except ImportError:
        whisper = None
        print("WARNING: Whisper nie je nainštalovaný. STT nebude fungovať.")
try:
    from openai import OpenAI
except ImportError:
    OpenAI = None

try:
    from deepl import Translator
except ImportError:
    Translator = None

import ffmpeg
from pydub import AudioSegment
import httpx
import json
try:
    import yt_dlp
except ImportError:
    yt_dlp = None

app = FastAPI(title="Podcast Translator API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Konfigurácia
# Použiť absolútne cesty - uploads v root projekte (kde je frontend)
BACKEND_DIR = Path(__file__).parent
PROJECT_ROOT = BACKEND_DIR.parent
UPLOAD_DIR = PROJECT_ROOT / "uploads"
OUTPUT_DIR = PROJECT_ROOT / "outputs"
UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)
print(f"Upload directory: {UPLOAD_DIR}")
print(f"Output directory: {OUTPUT_DIR}")

# Inicializácia modelov
whisper_model = None
openai_client = None
deepl_translator = None

def init_models():
    global whisper_model, openai_client, deepl_translator
    
    # OpenAI
    openai_key = os.getenv("OPENAI_API_KEY")
    if openai_key and OpenAI:
        openai_client = OpenAI(api_key=openai_key)
        print("✅ OpenAI client initialized")
    else:
        print("⚠️  OPENAI_API_KEY not found - OpenAI translation/TTS will not work")
    
    # DeepL
    deepl_key = os.getenv("DEEPL_API_KEY")
    if deepl_key and Translator:
        deepl_translator = Translator(deepl_key)
        print("✅ DeepL translator initialized")
    else:
        print("⚠️  DEEPL_API_KEY not found - DeepL translation will not work")
    
    # Whisper model (načíta sa pri prvom použití)
    if not openai_key and not deepl_key:
        print("❌ ERROR: No translation API keys found!")
        print("   Please set OPENAI_API_KEY or DEEPL_API_KEY in .env file")
    print("Modely inicializované")

init_models()

class ProcessRequest(BaseModel):
    projectId: str
    inputFile: Optional[str] = None
    inputUrl: Optional[str] = None
    inputLanguage: str = "auto"
    outputLanguage: str = "sk"
    useVoiceClone: bool = False

@app.get("/")
async def root():
    return {"message": "Podcast Translator API", "status": "running"}

@app.get("/health")
async def health():
    """Health check endpoint - používa sa na kontrolu, či backend beží"""
    try:
        # Základná kontrola
        try:
            import psutil
            import os
            process = psutil.Process(os.getpid())
            memory_mb = process.memory_info().rss / 1024 / 1024
            
            return {
                "status": "healthy",
                "memory_mb": round(memory_mb, 2),
                "cpu_percent": process.cpu_percent(interval=0.1),
            }
        except ImportError:
            # Ak psutil nie je nainštalovaný, vrátiť základný status
            return {"status": "healthy", "note": "psutil not installed"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

async def update_progress(project_id: str, progress: int, status: str = None):
    """
    Aktualizovať progress projektu cez Next.js API endpoint
    """
    if not httpx:
        return  # Ak httpx nie je nainštalovaný, preskočiť
    
    try:
        frontend_url = os.getenv("FRONTEND_URL", "http://127.0.0.1:3000")
        url = f"{frontend_url}/api/projects/{project_id}/progress"
        
        data = {"progress": progress}
        if status:
            data["status"] = status
        
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.post(url, json=data)
            if response.status_code == 200:
                print(f"✅ Progress updated: {progress}%")
            else:
                print(f"⚠️  Failed to update progress: {response.status_code}")
    except Exception as e:
        # Nech to neblokuje spracovanie, len logovať
        print(f"⚠️  Error updating progress: {str(e)}")

@app.post("/api/process")
async def process_audio(request: ProcessRequest):
    """
    Spracuje audio/video súbor: STT -> Preklad -> TTS -> Výstup
    Odolné spracovanie s retry mechanizmom a lepším error handlingom
    """
    import time
    import traceback
    start_time = time.time()
    max_retries = 3
    retry_delay = 5  # sekundy
    
    try:
        print(f"Received process request for project: {request.projectId}")
        print(f"Input: {request.inputFile or request.inputUrl}")
        print(f"Input type: {type(request.inputFile)}")
        if request.inputFile:
            print(f"Input file path: {request.inputFile}")
            print(f"Is absolute: {Path(request.inputFile).is_absolute()}")
        print(f"Languages: {request.inputLanguage} -> {request.outputLanguage}")
        print(f"PROJECT_ROOT: {PROJECT_ROOT}")
        print(f"UPLOAD_DIR: {UPLOAD_DIR}")
        print(f"Start time: {time.strftime('%Y-%m-%d %H:%M:%S')}")
        
        project_id = request.projectId
        transcript = None
        detected_language = None
        translated_text = None
        output_audio_path = None
        output_video_path = None
        duration = 0
        
        # 1. STT - Speech to Text (s retry)
        await update_progress(project_id, 10, "PROCESSING")
        print(f"Starting STT for project {project_id}")
        for attempt in range(max_retries):
            try:
                transcript_result = await perform_stt(
                    request.inputFile or request.inputUrl,
                    request.inputLanguage
                )
                transcript = transcript_result["text"]
                detected_language = transcript_result["language"]
                duration = transcript_result.get("duration", 0)
                print(f"STT completed successfully on attempt {attempt + 1}")
                break
            except Exception as e:
                if attempt < max_retries - 1:
                    print(f"STT attempt {attempt + 1} failed: {str(e)}, retrying in {retry_delay}s...")
                    await asyncio.sleep(retry_delay)
                else:
                    print(f"STT failed after {max_retries} attempts: {str(e)}")
                    raise
        
        if not transcript:
            raise HTTPException(status_code=500, detail="Nepodarilo sa dokončiť transkripciu")
        
        # 2. Preklad (s retry)
        await update_progress(project_id, 40, "PROCESSING")
        print(f"Translating to {request.outputLanguage}")
        for attempt in range(max_retries):
            try:
                translated_text = await translate_text(
                    transcript,
                    detected_language,
                    request.outputLanguage
                )
                print(f"Translation completed successfully on attempt {attempt + 1}")
                break
            except Exception as e:
                if attempt < max_retries - 1:
                    print(f"Translation attempt {attempt + 1} failed: {str(e)}, retrying in {retry_delay}s...")
                    await asyncio.sleep(retry_delay)
                else:
                    print(f"Translation failed after {max_retries} attempts: {str(e)}")
                    raise
        
        if not translated_text:
            raise HTTPException(status_code=500, detail="Nepodarilo sa dokončiť preklad")
        
        # 3. TTS - Text to Speech (s retry)
        await update_progress(project_id, 70, "PROCESSING")
        print(f"Generating TTS")
        for attempt in range(max_retries):
            try:
                output_audio_path = await perform_tts(
                    translated_text,
                    request.outputLanguage,
                    request.useVoiceClone,
                    project_id
                )
                print(f"TTS completed successfully on attempt {attempt + 1}")
                break
            except Exception as e:
                if attempt < max_retries - 1:
                    print(f"TTS attempt {attempt + 1} failed: {str(e)}, retrying in {retry_delay}s...")
                    await asyncio.sleep(retry_delay)
                else:
                    print(f"TTS failed after {max_retries} attempts: {str(e)}")
                    raise
        
        if not output_audio_path:
            raise HTTPException(status_code=500, detail="Nepodarilo sa vygenerovať audio")
        
        # 4. Ak je to video, vložiť audio späť (s retry)
        if request.inputFile and request.inputFile.endswith(('.mp4', '.mov', '.avi')):
            await update_progress(project_id, 90, "PROCESSING")
            print("Processing video with new audio")
            for attempt in range(max_retries):
                try:
                    output_video_path = await replace_audio_in_video(
                        request.inputFile,
                        output_audio_path,
                        project_id
                    )
                    print(f"Video processing completed successfully on attempt {attempt + 1}")
                    break
                except Exception as e:
                    if attempt < max_retries - 1:
                        print(f"Video processing attempt {attempt + 1} failed: {str(e)}, retrying in {retry_delay}s...")
                        await asyncio.sleep(retry_delay)
                    else:
                        print(f"Video processing failed after {max_retries} attempts: {str(e)}")
                        # Video processing nie je kritické, pokračovať s audio
        else:
            await update_progress(project_id, 95, "PROCESSING")
        
        elapsed_time = time.time() - start_time
        print(f"Processing completed in {elapsed_time:.2f} seconds ({elapsed_time/60:.2f} minutes)")
        print(f"End time: {time.strftime('%Y-%m-%d %H:%M:%S')}")
        
        # Aktualizovať progress na 100% pred vrátením výsledku
        await update_progress(project_id, 100, "PROCESSING")
        
        # Uložiť výsledky do JSON súboru pre prípad, že frontend-backend komunikácia zlyhá
        # Toto umožní polling mechanizmu načítať dáta aj keď backend neodpovedá
        try:
            results_file = OUTPUT_DIR / f"{project_id}_results.json"
            results_data = {
                "projectId": project_id,
                "transcript": transcript,
                "transcriptLanguage": detected_language,
                "translatedText": translated_text,
                "outputFile": output_audio_path,
                "outputVideo": output_video_path,
                "duration": duration,
            }
            import json
            with open(results_file, 'w', encoding='utf-8') as f:
                json.dump(results_data, f, ensure_ascii=False, indent=2)
            print(f"✅ Results saved to: {results_file}")
        except Exception as e:
            print(f"⚠️  Failed to save results to file: {str(e)}")
        
        return {
            "projectId": project_id,
            "transcript": transcript,
            "transcriptLanguage": detected_language,
            "translatedText": translated_text,
            "outputFile": output_audio_path,
            "outputVideo": output_video_path,
            "duration": duration,
        }
    except HTTPException:
        # Re-raise HTTP exceptions (už majú správny formát)
        raise
    except Exception as e:
        # Zachytiť všetky ostatné chyby a logovať ich
        elapsed_time = time.time() - start_time if 'start_time' in locals() else 0
        error_traceback = traceback.format_exc()
        print(f"\n{'='*60}")
        print(f"❌ KRITICKÁ CHYBA pri spracovaní projektu {request.projectId}")
        print(f"Čas spracovania: {elapsed_time:.2f} sekúnd")
        print(f"Chyba: {str(e)}")
        print(f"Traceback:")
        print(error_traceback)
        print(f"{'='*60}\n")
        
        # Vrátiť chybu bez pádu backendu
        raise HTTPException(
            status_code=500,
            detail=f"Chyba pri spracovaní: {str(e)}. Skontrolujte backend logy pre viac detailov."
        )

async def download_from_url(url: str) -> str:
    """
    Stiahne audio z YouTube, Spotify alebo inej URL
    """
    if not yt_dlp:
        raise HTTPException(status_code=500, detail="yt-dlp nie je nainštalovaný")
    
    # Opraviť nesprávne zakódovanú URL (backslashes namiesto forward slashes)
    # Dekódovať URL a opraviť backslashes
    import urllib.parse
    try:
        # Dekódovať URL ak je zakódovaná
        decoded_url = urllib.parse.unquote(url)
        # Opraviť backslashes na forward slashes
        decoded_url = decoded_url.replace('\\', '/')
        # Opraviť https:/ na https:// (ak chýba jedno lomítko)
        decoded_url = decoded_url.replace('https:/', 'https://').replace('http:/', 'http://')
        # Odstrániť duplicitné lomítka po https:// alebo http://
        if decoded_url.startswith('https://'):
            decoded_url = 'https://' + decoded_url[8:].lstrip('/')
        elif decoded_url.startswith('http://'):
            decoded_url = 'http://' + decoded_url[7:].lstrip('/')
        # Normalizovať URL (odstrániť duplicitné slashes v ceste, ale zachovať prvé)
        if decoded_url.startswith('http://') or decoded_url.startswith('https://'):
            parts = decoded_url.split('://', 1)
            if len(parts) == 2:
                # Normalizovať cestu - odstrániť duplicitné slashes, ale zachovať prvé ak existuje
                path_parts = [p for p in parts[1].split('/') if p]
                normalized_path = '/'.join(path_parts)
                decoded_url = f"{parts[0]}://{normalized_path}"
        url = decoded_url
        print(f"[download_from_url] Fixed URL: {url}")
    except Exception as e:
        print(f"[download_from_url] Warning: Could not decode URL: {e}, using original")
        # Aj tak opraviť základné veci
        url = url.replace('\\', '/').replace('https:/', 'https://').replace('http:/', 'http://')
        # Odstrániť duplicitné lomítka
        if url.startswith('https://'):
            url = 'https://' + url[8:].lstrip('/')
        elif url.startswith('http://'):
            url = 'http://' + url[7:].lstrip('/')
    
    # Zistiť, či je to YouTube alebo Spotify
    is_youtube = "youtube.com" in url or "youtu.be" in url
    is_spotify = "spotify.com" in url
    
    if not (is_youtube or is_spotify):
        # Skúsiť stiahnuť priamo
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(url, timeout=30.0)
                if response.status_code == 200:
                    temp_path = UPLOAD_DIR / f"temp_{Path(url).name}"
                    temp_path.write_bytes(response.content)
                    return str(temp_path)
            except:
                pass
    
    # Použiť yt-dlp pre YouTube/Spotify
    output_path = str(UPLOAD_DIR / f"downloaded_%(title)s.%(ext)s")
    
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': output_path,
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
        'quiet': True,
        'no_warnings': True,
    }
    
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
            # Nájsť stiahnutý súbor
            downloaded_files = list(UPLOAD_DIR.glob("downloaded_*.mp3"))
            if downloaded_files:
                return str(downloaded_files[0])
            raise HTTPException(status_code=500, detail="Nepodarilo sa stiahnuť audio")
    except Exception as e:
        error_msg = str(e)
        # Špecifická chybová správa pre Spotify blokovanie
        if "403" in error_msg or "URL Blocked" in error_msg or ("spotify" in url.lower() and "403" in error_msg):
            raise HTTPException(
                status_code=403,
                detail="Spotify blokuje automatické sťahovanie cez yt-dlp. "
                       "Prosím, použite alternatívu: "
                       "1) Stiahnite podcast manuálne a nahrajte súbor, "
                       "2) Použite RSS feed URL ak je dostupný, "
                       "3) Alebo použite YouTube/Apple Podcasts link."
            )
        raise HTTPException(status_code=500, detail=f"Chyba pri sťahovaní: {error_msg}")

async def perform_stt(input_path: str, language: str = "auto"):
    """
    Speech-to-Text pomocou OpenAI Whisper
    """
    global whisper_model
    
    if whisper is None:
        raise HTTPException(status_code=500, detail="Whisper nie je nainštalovaný. Nainštalujte: pip install openai-whisper")
    
    if whisper_model is None:
        print("Loading Whisper model... (môže to trvať niekoľko minút pri prvom spustení)")
        try:
            # Použiť base model - lepší kompromis medzi rýchlosťou a kvalitou
            # tiny = najrýchlejší, ale horšia kvalita
            # base = dobrý kompromis (rýchlejší ako small, lepšia kvalita ako tiny)
            whisper_model = whisper.load_model("base")
            print("Whisper model načítaný!")
        except Exception as e:
            print(f"Chyba pri načítaní Whisper modelu: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Chyba pri načítaní Whisper modelu: {str(e)}")
    
    # Normalizovať cestu (pre Windows backslashes a forward slashes)
    # DÔLEŽITÉ: URL NESMIE byť normalizované cez Path(), lebo to zmení forward slashes na backslashes
    original_path = input_path
    is_url = input_path.startswith("http")
    
    if is_url:
        # Pre URL - len opraviť backslashes na forward slashes (ak nejaké sú)
        input_path = input_path.replace('\\', '/')
        # Opraviť https:/ na https:// (ak chýba jedno lomítko)
        input_path = input_path.replace('https:/', 'https://').replace('http:/', 'http://')
        # Odstrániť duplicitné lomítka po https:// alebo http://
        if input_path.startswith('https://'):
            input_path = 'https://' + input_path[8:].lstrip('/')
        elif input_path.startswith('http://'):
            input_path = 'http://' + input_path[7:].lstrip('/')
        print(f"[perform_stt] Original path: {original_path}")
        print(f"[perform_stt] Normalized URL: {input_path}")
        print(f"[perform_stt] Path type: <class 'str'> (URL)")
        
        # Stiahnuť súbor z URL
        print(f"Downloading from URL: {input_path}")
        input_path = await download_from_url(input_path)
        print(f"Downloaded to: {input_path}")
    else:
        # Pre lokálne cesty - normalizovať cez Path()
        input_path = str(Path(input_path))
        
        # Ak je to Windows cesta s forward slashes, skúsiť ju konvertovať
        if os.name == 'nt' and '/' in input_path:
            # Skúsiť ako Windows cestu
            windows_path = input_path.replace('/', '\\')
            if Path(windows_path).exists():
                input_path = windows_path
            # Alebo skúsiť normalizovať cez Path
            try:
                normalized = Path(input_path).resolve()
                if normalized.exists():
                    input_path = str(normalized)
            except:
                pass
        
        print(f"[perform_stt] Original path: {original_path}")
        print(f"[perform_stt] Normalized path: {input_path}")
        print(f"[perform_stt] Path type: {type(input_path)}")
    
    # Skontrolovať, či súbor existuje (ak nie je URL)
    if not input_path.startswith("http"):
        file_path = Path(input_path)
        print(f"[perform_stt] Checking file: {file_path}")
        print(f"[perform_stt] Is absolute: {file_path.is_absolute()}")
        print(f"[perform_stt] Exists: {file_path.exists()}")
        
        # Ak cesta nie je absolútna, skúsiť ju nájsť
        if not file_path.is_absolute():
            # Skúsiť ako relatívnu k PROJECT_ROOT
            file_path = PROJECT_ROOT / input_path
            print(f"[perform_stt] Trying relative to PROJECT_ROOT: {file_path}")
        
        # Skontrolovať existenciu
        if not file_path.exists():
            # Skúsiť nájsť súbor podľa mena v uploads adresári
            file_name = Path(input_path).name
            print(f"[perform_stt] File not found, searching by name: {file_name}")
            print(f"[perform_stt] PROJECT_ROOT: {PROJECT_ROOT}")
            print(f"[perform_stt] UPLOAD_DIR: {UPLOAD_DIR}")
            print(f"[perform_stt] UPLOAD_DIR exists: {UPLOAD_DIR.exists()}")
            
            # Vypísať všetky súbory v uploads adresári pre debugging
            if UPLOAD_DIR.exists():
                files_in_uploads = list(UPLOAD_DIR.iterdir())
                print(f"[perform_stt] Files in uploads directory ({len(files_in_uploads)}):")
                for f in files_in_uploads[:10]:  # Prvých 10 súborov
                    print(f"  - {f.name} (exists: {f.exists()}, is_file: {f.is_file()})")
            
            possible_paths = [
                file_path,  # Pôvodná cesta
                PROJECT_ROOT / input_path,  # V root projekte
                UPLOAD_DIR / file_name,  # V uploads podľa mena
            ]
            
            # Skúsiť aj s normalizovanou cestou
            try:
                possible_paths.append(Path(input_path).resolve())
            except:
                pass
            
            # Skúsiť aj nájsť súbor s podobným menom (iba timestamp sa líši)
            if file_name and file_name[0].isdigit() if file_name else False:
                # Ak začína číslom (timestamp), skúsiť nájsť súbor bez timestampu
                name_parts = file_name.split('-')
                if len(name_parts) > 1:
                    name_without_timestamp = '-'.join(name_parts[1:])
                    possible_paths.append(UPLOAD_DIR / name_without_timestamp)
                    
                    # Skúsiť nájsť akýkoľvek súbor s rovnakým názvom (bez timestampu)
                    if UPLOAD_DIR.exists():
                        for existing_file in UPLOAD_DIR.iterdir():
                            if existing_file.is_file() and existing_file.name.endswith(name_without_timestamp):
                                possible_paths.append(existing_file)
                                print(f"[perform_stt] Found similar file: {existing_file}")
            
            found = False
            for path in possible_paths:
                path_obj = Path(path)
                exists = path_obj.exists()
                is_file = path_obj.is_file() if exists else False
                print(f"[perform_stt] Trying: {path_obj}")
                print(f"  -> exists: {exists}, is_file: {is_file}")
                if exists and is_file:
                    input_path = str(path_obj.resolve())
                    print(f"[perform_stt] ✅ Found file at: {input_path}")
                    found = True
                    break
            
            if not found:
                error_msg = f"Súbor nebol nájdený: {original_path}. Hľadané v: {UPLOAD_DIR}"
                print(f"ERROR: {error_msg}")
                print(f"ERROR: Searched {len(possible_paths)} possible paths")
                raise HTTPException(status_code=404, detail=error_msg)
        else:
            input_path = str(file_path.resolve())
            print(f"[perform_stt] Using file: {input_path}")
    
    # Ak je to video, extrahovať audio
    if input_path.endswith(('.mp4', '.mov', '.avi')):
        print(f"[perform_stt] Extracting audio from video: {input_path}")
        audio_path = extract_audio_from_video(input_path)
        print(f"[perform_stt] Audio extracted to: {audio_path}")
    else:
        audio_path = input_path
        print(f"[perform_stt] Using audio file directly: {audio_path}")
    
    # Skontrolovať, či audio súbor existuje
    if not Path(audio_path).exists():
        raise HTTPException(
            status_code=404, 
            detail=f"Audio súbor nebol nájdený: {audio_path}"
        )
    
    print(f"[perform_stt] Starting transcription of: {audio_path}")
    
    # Skontrolovať, či audio súbor skutočne existuje a je čitateľný
    audio_file = Path(audio_path)
    if not audio_file.exists():
        raise HTTPException(
            status_code=404, 
            detail=f"Audio súbor nebol nájdený: {audio_path}"
        )
    if not audio_file.is_file():
        raise HTTPException(
            status_code=400, 
            detail=f"Cesta nie je súbor: {audio_path}"
        )
    
    # Konvertovať na absolútnu cestu a normalizovať pre Windows
    audio_path_absolute = str(audio_file.resolve())
    print(f"[perform_stt] Absolute audio path: {audio_path_absolute}")
    print(f"[perform_stt] File size: {audio_file.stat().st_size} bytes")
    
    # Transkripcia
    try:
        import time
        stt_start_time = time.time()
        print(f"[perform_stt] Calling whisper.transcribe()...")
        print(f"[perform_stt] This may take a while for longer audio files...")
        print(f"[perform_stt] Start time: {time.strftime('%Y-%m-%d %H:%M:%S')}")
        
        result = whisper_model.transcribe(
            audio_path_absolute,
            language=None if language == "auto" else language
        )
        
        stt_elapsed = time.time() - stt_start_time
        print(f"[perform_stt] Transcription completed successfully!")
        print(f"[perform_stt] Time taken: {stt_elapsed:.2f} seconds ({stt_elapsed/60:.2f} minutes)")
        print(f"[perform_stt] End time: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    except Exception as e:
        print(f"[perform_stt] Whisper transcribe error: {str(e)}")
        print(f"[perform_stt] Error type: {type(e).__name__}")
        import traceback
        print(f"[perform_stt] Traceback: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500, 
            detail=f"Chyba pri transkripcii: {str(e)}. Skontrolujte, či je FFmpeg nainštalovaný a dostupný v PATH."
        )
    
    return {
        "text": result["text"],
        "language": result["language"],
        "duration": result.get("duration", 0),
    }

async def translate_text(text: str, source_lang: str, target_lang: str) -> str:
    """
    Preklad textu pomocou DeepL alebo OpenAI
    """
    # Mapovanie jazykových kódov
    lang_map = {
        "sk": "SK",
        "en": "EN",
        "de": "DE",
        "es": "ES",
        "fr": "FR",
        "it": "IT",
        "pl": "PL",
        "cs": "CS",
    }
    
    target_lang_code = lang_map.get(target_lang, "EN")
    
    # Skúsiť DeepL najprv
    if deepl_translator:
        try:
            result = deepl_translator.translate_text(
                text,
                source_lang=source_lang.upper() if source_lang != "auto" else None,
                target_lang=target_lang_code
            )
            return result.text
        except Exception as e:
            print(f"DeepL translation failed: {e}, trying OpenAI")
    
    # Fallback na OpenAI
    if openai_client:
        try:
            print(f"[translate_text] Using OpenAI for translation (EN -> {target_lang})")
            print(f"[translate_text] Text length: {len(text)} characters")
            
            # Rozdeliť dlhý text na menšie časti (OpenAI má limit tokenov)
            max_chunk_size = 3000  # Bezpečný limit pre GPT-3.5
            if len(text) > max_chunk_size:
                print(f"[translate_text] Text is long, splitting into chunks...")
                chunks = []
                words = text.split()
                current_chunk = []
                current_length = 0
                
                for word in words:
                    word_length = len(word) + 1  # +1 pre medzeru
                    if current_length + word_length > max_chunk_size and current_chunk:
                        chunks.append(' '.join(current_chunk))
                        current_chunk = [word]
                        current_length = word_length
                    else:
                        current_chunk.append(word)
                        current_length += word_length
                
                if current_chunk:
                    chunks.append(' '.join(current_chunk))
                
                print(f"[translate_text] Split into {len(chunks)} chunks")
                translated_chunks = []
                
                for i, chunk in enumerate(chunks):
                    print(f"[translate_text] Translating chunk {i+1}/{len(chunks)}...")
                    response = openai_client.chat.completions.create(
                        model="gpt-3.5-turbo",
                        messages=[
                            {
                                "role": "system",
                                "content": f"Prelož nasledujúci text do jazyka '{target_lang}' a uprav ho tak, aby bol prirodzený a dával zmysel v tomto jazyku. Text je z podcastu, takže by mal byť hovorový a prirodzený. Uprav preklad tak, aby znel prirodzene v jazyku '{target_lang}', nie doslovne. Zachovaj význam, ale uprav formulácie tak, aby boli prirodzené v jazyku '{target_lang}'. Vráť iba upravený a preložený text bez komentárov, bez úvodzoviek, bez vysvetlení."
                            },
                            {
                                "role": "user",
                                "content": chunk
                            }
                        ],
                        temperature=0.3,
                    )
                    translated_chunks.append(response.choices[0].message.content.strip())
                
                return ' '.join(translated_chunks)
            else:
                response = openai_client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {
                            "role": "system",
                            "content": f"Prelož nasledujúci text do jazyka '{target_lang}' a uprav ho tak, aby bol prirodzený a dával zmysel v tomto jazyku. Text je z podcastu, takže by mal byť hovorový a prirodzený. Uprav preklad tak, aby znel prirodzene v jazyku '{target_lang}', nie doslovne. Zachovaj význam, ale uprav formulácie tak, aby boli prirodzené v jazyku '{target_lang}'. Vráť iba upravený a preložený text bez komentárov, bez úvodzoviek, bez vysvetlení."
                        },
                        {
                            "role": "user",
                            "content": text
                        }
                    ],
                    temperature=0.3,
                )
                translated = response.choices[0].message.content.strip()
                print(f"[translate_text] Translation completed: {len(translated)} characters")
                return translated
        except Exception as e:
            print(f"[translate_text] OpenAI translation failed: {e}")
            import traceback
            print(f"[translate_text] Traceback: {traceback.format_exc()}")
            raise HTTPException(status_code=500, detail=f"Translation failed: {str(e)}")
    
    raise HTTPException(status_code=500, detail="No translation service available. Please set OPENAI_API_KEY or DEEPL_API_KEY in .env.local file.")

async def perform_tts(
    text: str,
    language: str,
    use_voice_clone: bool,
    project_id: str
) -> str:
    """
    Text-to-Speech pomocou OpenAI TTS alebo klonovaného hlasu
    """
    if use_voice_clone:
        # TODO: Implementovať klonovanie hlasu (napr. ElevenLabs, Play.ht)
        # Zatiaľ použijeme OpenAI TTS s custom hlasom
        pass
    
    # OpenAI TTS
    if openai_client:
        try:
            # Mapovanie jazykov na OpenAI TTS hlasy
            voice_map = {
                "sk": "alloy",  # OpenAI nemá slovenčinu, použije sa anglický hlas
                "en": "alloy",
                "de": "echo",
                "es": "fable",
                "fr": "onyx",
                "it": "nova",
            }
            
            voice = voice_map.get(language, "alloy")
            
            # Uistiť sa, že OUTPUT_DIR existuje
            OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
            
            print(f"[perform_tts] Text length: {len(text)} characters")
            print(f"[perform_tts] Using voice: {voice}")
            
            # OpenAI TTS má limit 4096 znakov - rozdeliť text na časti
            max_chunk_size = 3000  # Bezpečný limit (menej ako 4096)
            
            if len(text) > max_chunk_size:
                print(f"[perform_tts] Text is long, splitting into chunks for TTS...")
                
                # Rozdeliť text na menšie časti
                chunks = []
                words = text.split()
                current_chunk = []
                current_length = 0
                
                for word in words:
                    word_length = len(word) + 1  # +1 pre medzeru
                    if current_length + word_length > max_chunk_size and current_chunk:
                        chunks.append(' '.join(current_chunk))
                        current_chunk = [word]
                        current_length = word_length
                    else:
                        current_chunk.append(word)
                        current_length += word_length
                
                if current_chunk:
                    chunks.append(' '.join(current_chunk))
                
                print(f"[perform_tts] Split into {len(chunks)} chunks")
                
                # Generovať TTS pre každú časť a spojiť ich
                import io
                
                audio_segments = []
                
                for i, chunk in enumerate(chunks):
                    print(f"[perform_tts] Generating TTS for chunk {i+1}/{len(chunks)} ({len(chunk)} chars)...")
                    response = openai_client.audio.speech.create(
                        model="tts-1",
                        voice=voice,
                        input=chunk,
                    )
                    
                    # Načítať audio do AudioSegment
                    audio_data = io.BytesIO(response.content)
                    segment = AudioSegment.from_mp3(audio_data)
                    audio_segments.append(segment)
                
                # Spojiť všetky segmenty
                print(f"[perform_tts] Combining {len(audio_segments)} audio segments...")
                final_audio = sum(audio_segments)
                
                # Uložiť výsledok
                output_path = OUTPUT_DIR / f"{project_id}_output.mp3"
                final_audio.export(str(output_path), format="mp3")
                print(f"[perform_tts] TTS file saved: {output_path}")
                print(f"[perform_tts] File size: {output_path.stat().st_size} bytes")
                
                # Vrátiť relatívnu cestu pre databázu
                return f"outputs/{project_id}_output.mp3"
            else:
                # Krátky text - normálne spracovanie
                print(f"[perform_tts] Text is short enough, generating TTS directly...")
                response = openai_client.audio.speech.create(
                    model="tts-1",
                    voice=voice,
                    input=text,
                )
                output_path = OUTPUT_DIR / f"{project_id}_output.mp3"
                print(f"[perform_tts] Output path: {output_path}")
                print(f"[perform_tts] Output dir exists: {OUTPUT_DIR.exists()}")
                
                output_path.write_bytes(response.content)
                print(f"[perform_tts] File written successfully: {output_path.exists()}")
                print(f"[perform_tts] File size: {output_path.stat().st_size} bytes")
                
                # Vrátiť relatívnu cestu pre databázu
                return f"outputs/{project_id}_output.mp3"
            
        except Exception as e:
            print(f"OpenAI TTS failed: {e}")
            raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")
    
    raise HTTPException(status_code=500, detail="No TTS service available")

def extract_audio_from_video(video_path: str) -> str:
    """
    Extrahuje audio z videa pomocou FFmpeg
    """
    # Normalizovať cestu
    video_path = str(Path(video_path).resolve())
    print(f"[extract_audio] Video path: {video_path}")
    print(f"[extract_audio] Video exists: {Path(video_path).exists()}")
    
    # Uistiť sa, že UPLOAD_DIR existuje
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    
    audio_path = str(UPLOAD_DIR / f"{Path(video_path).stem}.wav")
    print(f"[extract_audio] Audio output path: {audio_path}")
    
    try:
        (
            ffmpeg
            .input(video_path)
            .output(audio_path, acodec='pcm_s16le', ac=1, ar='16k')
            .overwrite_output()
            .run(quiet=True, capture_output=True)
        )
        print(f"[extract_audio] Audio extracted successfully")
        print(f"[extract_audio] Audio file exists: {Path(audio_path).exists()}")
        return audio_path
    except Exception as e:
        print(f"[extract_audio] FFmpeg error: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Chyba pri extrakcii audio z videa: {str(e)}. Skontrolujte, či je FFmpeg nainštalovaný a dostupný v PATH."
        )

async def replace_audio_in_video(
    video_path: str,
    audio_path: str,
    project_id: str
) -> str:
    """
    Nahradí audio vo videu novým dabingom
    """
    output_path = OUTPUT_DIR / f"{project_id}_dubbed.mp4"
    
    video = ffmpeg.input(video_path)
    audio = ffmpeg.input(audio_path)
    
    (
        ffmpeg
        .output(video, audio, str(output_path), vcodec='copy', acodec='aac', strict='experimental')
        .overwrite_output()
        .run(quiet=True)
    )
    
    # Vrátiť relatívnu cestu od backend adresára
    return f"outputs/{project_id}_dubbed.mp4"

@app.get("/api/project/{project_id}/status")
async def get_project_status(project_id: str):
    """
    Získa stav projektu (volané z frontendu)
    """
    # V produkcii by toto čítalo z databázy
    return {"status": "processing", "progress": 50}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

