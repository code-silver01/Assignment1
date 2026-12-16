"""Initialize PostgreSQL database with schema.sql and seed.sql using psycopg2."""
import os
from pathlib import Path
from urllib.parse import urlparse

import psycopg2
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")


def main() -> None:
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not set in .env or environment variables.")

    # Convert SQLAlchemy URL (postgresql+psycopg2://...) to standard libpq URI
    pg_url = database_url.replace("postgresql+psycopg2://", "postgresql://", 1)
    parsed = urlparse(pg_url)
    print(f"Connecting to PostgreSQL database '{parsed.path.lstrip('/')}' at {parsed.hostname}:{parsed.port or 5432}...")

    schema_sql = (ROOT_DIR / "db" / "schema.sql").read_text(encoding="utf-8")
    seed_sql = (ROOT_DIR / "db" / "seed.sql").read_text(encoding="utf-8")

    conn = psycopg2.connect(pg_url)
    try:
        conn.autocommit = True
        with conn.cursor() as cur:
            print("Applying db/schema.sql...")
            cur.execute(schema_sql)
            print("Applying db/seed.sql...")
            cur.execute(seed_sql)
        print("PostgreSQL database initialized and seeded successfully.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
