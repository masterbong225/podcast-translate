"""
Watchdog script pre auto-restart backendu pri páde
"""
import subprocess
import time
import sys
import os
from pathlib import Path

BACKEND_DIR = Path(__file__).parent
BACKEND_SCRIPT = "main.py"
MAX_RESTARTS = 10
RESTART_DELAY = 5  # sekundy

def run_backend():
    """Spustí backend a sleduje ho"""
    restart_count = 0
    
    while restart_count < MAX_RESTARTS:
        try:
            print(f"\n{'='*60}")
            print(f"Spúšťam backend (pokus {restart_count + 1}/{MAX_RESTARTS})...")
            print(f"{'='*60}\n")
            
            # Spustiť backend
            process = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
                cwd=BACKEND_DIR,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                universal_newlines=True
            )
            
            # Sledovať výstup
            for line in process.stdout:
                print(line, end='')
                # Ak proces zlyhá, break
                if process.poll() is not None:
                    break
            
            # Počkať na ukončenie
            return_code = process.wait()
            
            if return_code == 0:
                print("\n✅ Backend sa ukončil normálne")
                break
            else:
                restart_count += 1
                print(f"\n❌ Backend sa zrútil s kódom {return_code}")
                if restart_count < MAX_RESTARTS:
                    print(f"⏳ Reštartujem za {RESTART_DELAY} sekúnd...")
                    time.sleep(RESTART_DELAY)
                else:
                    print(f"\n❌ Dosiahnutý maximálny počet reštartov ({MAX_RESTARTS})")
                    print("Prosím, skontrolujte logy a opravte problém manuálne.")
                    sys.exit(1)
                    
        except KeyboardInterrupt:
            print("\n\n⚠️  Zastavené používateľom (Ctrl+C)")
            if process:
                process.terminate()
            break
        except Exception as e:
            restart_count += 1
            print(f"\n❌ Chyba pri spúšťaní backendu: {e}")
            if restart_count < MAX_RESTARTS:
                print(f"⏳ Reštartujem za {RESTART_DELAY} sekúnd...")
                time.sleep(RESTART_DELAY)
            else:
                print(f"\n❌ Dosiahnutý maximálny počet reštartov ({MAX_RESTARTS})")
                sys.exit(1)

if __name__ == "__main__":
    print("🔄 Backend Watchdog - Auto-restart mechanizmus")
    print("Stlačte Ctrl+C pre zastavenie\n")
    run_backend()

