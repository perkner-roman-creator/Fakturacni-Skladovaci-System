"""
Database configuration a connection management
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# SQLite databáze (pro produkci použít PostgreSQL)
SQLALCHEMY_DATABASE_URL = "sqlite:///./fakturacni_system.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}  # Pouze pro SQLite
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Dependency pro získání databázové session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
