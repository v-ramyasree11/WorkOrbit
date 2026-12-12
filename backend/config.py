import os
from datetime import datetime
from zoneinfo import ZoneInfo
from dotenv import load_dotenv

load_dotenv()
env = os.getenv
DATABASE_URL = env("DATABASE_URL", "sqlite:///./workorbit.db")
LLM_PROVIDER = env("LLM_PROVIDER", "").lower()
LLM_API_KEY = env("LLM_API_KEY", "")
LLM_MODEL = env("LLM_MODEL", "")
ORIGINS = env("FRONTEND_ORIGIN", "http://localhost:8080,http://127.0.0.1:8080").split(",")
TZ = ZoneInfo(env("TIMEZONE", "Asia/Kolkata"))
REMINDER_MINUTES = int(env("REMINDER_MINUTES", "60"))
ESCALATE_MINUTES = int(env("ESCALATE_MINUTES", "60"))
SCHEDULER_ENABLED = env("SCHEDULER_ENABLED", "true").lower() == "true"

def now() -> datetime:
    """Current wall-clock time in the app timezone (naive, to match stored deadlines)."""
    return datetime.now(TZ).replace(tzinfo=None)

def stamp() -> str:
    return datetime.now(TZ).isoformat(timespec="seconds")
