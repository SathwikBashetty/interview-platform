"""
FastAPI AI Service — Main Application Entry Point
Bootstraps ChromaDB, seeds knowledge on startup, and registers all routers.
"""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from routers.rag_router import router as rag_router

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle."""
    logger.info("🚀 AI Service starting up...")

    # 1. Initialize ChromaDB (vector store) — singleton auto-initializes
    logger.info("✅ ChromaDB initialized")

    # 2. Seed knowledge bases (idempotent — skips if already populated)
    try:
        from ingestion.knowledge_seeder import seed_all
        seed_all(force=False)
        logger.info("✅ Knowledge bases seeded")
    except Exception as e:
        logger.error(f"❌ Knowledge seeding failed: {e}")

    logger.info("🟢 AI Service ready.")

    yield  # App is running

    logger.info("AI Service shutting down...")


# ── FastAPI App ──
app = FastAPI(
    title="Interview AI — AI Service",
    description="RAG pipeline, embeddings, and LLM evaluation for the Interview AI Platform",
    version="2.0.0",
    lifespan=lifespan,
)

# ── CORS (Spring Boot only in production; open for dev) ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global Exception Handler ──
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": str(exc)},
    )


# ── Routers ──
app.include_router(rag_router)


# ── Health Check ──
@app.get("/health", tags=["Health"])
async def health():
    """Health check endpoint for Spring Boot to verify AI service is up."""
    from core.vector_store import vector_store
    from config import settings
    return {
        "status": "healthy",
        "service": "interview-ai-service",
        "version": "2.0.0",
        "chromadb": {
            "company_chunks": vector_store.count(settings.CHROMA_COLLECTION_COMPANY),
            "tech_chunks": vector_store.count(settings.CHROMA_COLLECTION_TECH),
            "dsa_chunks": vector_store.count(settings.CHROMA_COLLECTION_DSA),
        },
    }


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Interview AI — AI Service v2.0",
        "docs": "/docs",
        "health": "/health",
        "endpoints": ["/rag/company", "/rag/dsa", "/rag/knowledge/evaluate", "/rag/knowledge/search"],
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        log_level="info",
    )
