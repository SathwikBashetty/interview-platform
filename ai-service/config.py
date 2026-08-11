"""
AI Service Configuration
Uses Pydantic BaseSettings for environment-variable driven config.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # ── Google Gemini ──
    GEMINI_API_KEY: str = ""
    GEMINI_PRO_MODEL: str = "gemini-2.5-flash"
    GEMINI_FLASH_MODEL: str = "gemini-2.5-flash"

    # ── ChromaDB ──
    CHROMA_PERSIST_DIR: str = "./chroma_db"
    CHROMA_COLLECTION_COMPANY: str = "company_knowledge"
    CHROMA_COLLECTION_TECH: str = "tech_knowledge"
    CHROMA_COLLECTION_DSA: str = "dsa_knowledge"
    CHROMA_COLLECTION_RESUME_PREFIX: str = "resume_"
    CHROMA_COLLECTION_JD_PREFIX: str = "jd_"
    CHROMA_COLLECTION_HISTORY_PREFIX: str = "history_"

    # ── Embeddings ──
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"

    # ── RAG Settings ──
    RAG_TOP_K: int = 8
    RAG_CHUNK_SIZE: int = 512
    RAG_CHUNK_OVERLAP: int = 64

    # ── Redis Cache (optional) ──
    REDIS_URL: str = "redis://localhost:6379"
    REDIS_ENABLED: bool = False
    CACHE_TTL_SECONDS: int = 86400  # 24 hours

    # ── Service ──
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True
    SPRING_BOOT_SECRET: str = "interview-ai-internal-secret"  # shared secret


settings = Settings()
