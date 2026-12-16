"""Initialize PostgreSQL database with schema.sql and seed.sql using psycopg2."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlparse

import psycopg2
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")


def _to_libpq_url(url: str) -> str:
    if url.startswith("postgresql+psycopg2://"):
        return url.replace("postgresql+psycopg2://", "postgresql://", 1)
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql://", 1)
    return url


def main() -> None:
    parser = argparse.ArgumentParser(description="Initialize TechOps Hub PostgreSQL database.")
    parser.add_argument(
        "--if-empty",
        action="store_true",
        help="Only apply schema.sql and seed.sql if the employees table does not exist yet.",
    )
    args = parser.parse_args()

    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not set in .env or environment variables.")

    pg_url = _to_libpq_url(database_url)
    parsed = urlparse(pg_url)
    print(
        f"Connecting to PostgreSQL database '{parsed.path.lstrip('/')}' "
        f"at {parsed.hostname}:{parsed.port or 5432}..."
    )

    schema_sql = (ROOT_DIR / "db" / "schema.sql").read_text(encoding="utf-8")
    seed_sql = (ROOT_DIR / "db" / "seed.sql").read_text(encoding="utf-8")

    conn = psycopg2.connect(pg_url)
    try:
        conn.autocommit = True
        with conn.cursor() as cur:
            if args.if_empty:
                cur.execute(
                    "SELECT EXISTS ("
                    "SELECT FROM information_schema.tables "
                    "WHERE table_schema = 'public' AND table_name = 'employees'"
                    ");"
                )
                exists = cur.fetchone()[0]
                if exists:
                    print("Database already initialized ('employees' table exists). Skipping.")
                    return

            print("Applying db/schema.sql...")
            cur.execute(schema_sql)
            print("Applying db/seed.sql...")
            cur.execute(seed_sql)
        print("PostgreSQL database initialized and seeded successfully.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
