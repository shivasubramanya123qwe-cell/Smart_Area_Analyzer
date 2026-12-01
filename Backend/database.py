from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# ─── FORCE MYSQL CONNECTION ───
DATABASE_URL = "mysql+pymysql://eventuser:eventpass123@localhost/smart_area"

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()