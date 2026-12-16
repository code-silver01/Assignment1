import os
from functools import lru_cache
from typing import List
from dotenv import load_dotenv

load_dotenv()


def _normalize_database_url(url: str) -> str:
    """Normalize Render/Heroku postgres:// or postgresql:// URLs for SQLAlchemy + psycopg2."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg2://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


class Settings:
    """Application settings loaded from environment variables."""

    def __init__(self) -> None:
        raw_db_url = os.getenv(
            "DATABASE_URL",
            "postgresql+psycopg2://postgres:your_password@localhost:5432/techops_db",
        )
        self.database_url: str = _normalize_database_url(raw_db_url)
        raw_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173",
        )
        self.cors_origins: List[str] = [
            origin.strip() for origin in raw_origins.split(",") if origin.strip()
        ]
        self.app_title: str = "TechOps Hub API"
        self.app_version: str = "1.0.0"


@lru_cache
def get_settings() -> Settings:
    return Settings()
