"""
Central configuration for CivicMind AI backend.
All values are read from environment variables so the same image can be
promoted from `dev` -> `demo` -> production Cloud Run services without
rebuilding.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- Core project ---
    project_id: str = "civicmind-ai-hackathon"
    region: str = "asia-south1"
    environment: str = "dev"  # dev | demo | prod

    # --- Gemini / Vertex AI ---
    gemini_model: str = "gemini-2.5-flash"
    gemini_pro_model: str = "gemini-2.5-pro"  # used for high-stakes reasoning
    vertex_location: str = "us-central1"

    # --- Firestore ---
    firestore_database: str = "(default)"

    # --- BigQuery ---
    bigquery_dataset: str = "civicmind_analytics"

    # --- Storage ---
    uploads_bucket: str = "civicmind-ai-uploads"
    reports_bucket: str = "civicmind-ai-reports"

    # --- Auth ---
    firebase_project_id: str = "civicmind-ai-hackathon"

    # --- Misc ---
    cors_origins: str = "http://localhost:3000"
    log_level: str = "INFO"


@lru_cache
def get_settings() -> Settings:
    return Settings()
