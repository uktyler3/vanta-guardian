import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
CORS_ORIGINS = [o.strip() for o in os.environ["CORS_ORIGINS"].split(",") if o.strip()]

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "").strip().lower()
ADMIN_AUTO_PROMOTE = os.environ.get("ADMIN_AUTO_PROMOTE", "true").lower() == "true"
APP_URL = os.environ.get("APP_URL", "").rstrip("/")

SESSION_DAYS = int(os.environ.get("SESSION_DAYS", "14"))
COOKIE_NAME = "vanta_session"
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "true").lower() == "true"
COOKIE_SAMESITE = os.environ.get("COOKIE_SAMESITE", "lax")
COOKIE_DOMAIN = os.environ.get("COOKIE_DOMAIN") or None

AI_PROVIDER_NAME = os.environ.get("AI_PROVIDER_NAME", "OpenAI-compatible endpoint")
AI_BASE_URL = os.environ.get("AI_PROVIDER_BASE_URL", "").rstrip("/")
AI_API_KEY = os.environ.get("AI_PROVIDER_API_KEY", "")
AI_MODEL = os.environ.get("AI_DEFAULT_MODEL", "")
AI_TIMEOUT = float(os.environ.get("AI_TIMEOUT_SECONDS", "120"))

SMTP_HOST = os.environ.get("SMTP_HOST", "")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_FROM = os.environ.get("SMTP_FROM", "")

RATE_LIMIT_PER_MIN = int(os.environ.get("RATE_LIMIT_PER_MIN", "240"))
AUTH_RATE_LIMIT_PER_MIN = int(os.environ.get("AUTH_RATE_LIMIT_PER_MIN", "20"))

APP_VERSION = "0.1.0-phase1"
