import os
from datetime import timezone, timedelta
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

# Load .env from project root first, then bot/ dir
load_dotenv(ROOT_DIR / ".env")
load_dotenv(BASE_DIR / ".env")

BOT_TOKEN: str = os.getenv("BOT_TOKEN", "").strip()

raw_admins = os.getenv("ADMIN_IDS", "").strip()
ADMIN_IDS: list[int] = [
    int(x.strip()) for x in raw_admins.split(",") if x.strip().lstrip("-").isdigit()
]

DATABASE_URL: str = os.getenv("DATABASE_URL", "").strip()
SQLITE_PATH: str = os.getenv("SQLITE_PATH", str(BASE_DIR / "aura_dental.db"))

RENDER_EXTERNAL_URL: str = os.getenv("RENDER_EXTERNAL_URL", "").strip().rstrip("/")
WEBAPP_URL: str = (
    os.getenv("WEBAPP_URL", "").strip().rstrip("/")
    or RENDER_EXTERNAL_URL
    or "http://localhost:8000"
)
ENABLE_BOT_POLLING: bool = os.getenv("ENABLE_BOT_POLLING", "true").strip().lower() in (
    "1",
    "true",
    "yes",
)
PORT: int = int(os.getenv("PORT", "8000"))

FRONTEND_DIST_DIR: Path = ROOT_DIR / "frontend" / "dist"

raw_cors = os.getenv("CORS_ORIGINS", "*").strip()
CORS_ORIGINS: list[str] = (
    ["*"] if raw_cors == "*" else [x.strip() for x in raw_cors.split(",") if x.strip()]
)

DEMO_MODE: bool = os.getenv("DEMO_MODE", "true").strip().lower() in (
    "1",
    "true",
    "yes",
)

ALLOW_DEV_ADMIN_SWITCH: bool = os.getenv("ALLOW_DEV_ADMIN_SWITCH", "false").strip().lower() in (
    "1",
    "true",
    "yes",
)

# Tashkent UTC+5
TASHKENT_TZ = timezone(timedelta(hours=5))

CLINIC_INFO = {
    "name": "Aura Dental",
    "subtitle": "Premium stomatologiya klinikasi",
    "rating": 4.9,
    "review_count": 128,
    "hours": "Du–Sha, 09:00–20:00",
    "address": "Toshkent, Chilonzor",
    "full_address": "Toshkent sh., Chilonzor tumani, Bunyodkor shoh ko‘chasi, 15",
    "phone": "+998 71 200 45 67",
    "map_url": "https://yandex.uz/maps/?text=Toshkent+Chilonzor+Aura+Dental",
}

DEFAULT_TIME_SLOTS = ["09:30", "10:30", "11:00", "12:30", "14:00", "15:30", "17:00"]
