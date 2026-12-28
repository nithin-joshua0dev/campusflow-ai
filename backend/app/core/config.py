"""Server-only configuration. The sample demo works without AI credentials."""
import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "")
LIVE_ACCESS_CODE = os.getenv("LIVE_ACCESS_CODE", "")
CORS_ORIGIN = os.getenv("CORS_ORIGIN", "http://localhost:5173")
