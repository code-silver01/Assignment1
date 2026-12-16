import os
from functools import lru_cache
from typing import List
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Application settings loaded from environment variables."""

    def __init__(self) -> None:
        self.database_url: str = os.getenv(
            "DATABASE_URL",
            "postgresql+psycopg2://techops:techops_password@localhost:5432/techops_db",
        )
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
