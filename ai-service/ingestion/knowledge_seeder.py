"""
Knowledge Seeder — seeds ChromaDB with company and tech knowledge on startup.
Runs only if the collections are empty (idempotent).
"""
import logging
from pathlib import Path
from core.vector_store import vector_store
from ingestion.embedder import embed_company_knowledge, embed_tech_knowledge, embed_dsa_knowledge
from config import settings

logger = logging.getLogger(__name__)

# Path to knowledge data files
DATA_DIR = Path(__file__).parent.parent / "data"

COMPANY_FILES = {
    "google": "google.txt",
    "amazon": "amazon.txt",
    "microsoft": "microsoft.txt",
    "meta": "meta.txt",
    "oracle": "oracle.txt",
    "adobe": "adobe.txt",
    "flipkart": "flipkart.txt",
    "walmart": "walmart.txt",
    "accenture": "accenture.txt",
    "tcs": "tcs.txt",
    "infosys": "infosys.txt",
    "cognizant": "cognizant.txt",
    "servicenow": "servicenow.txt",
    "salesforce": "salesforce.txt",
}

TECH_FILES = {
    "java_springboot": "java_springboot.txt",
    "dsa_concepts": "dsa_concepts.txt",
    "dbms_sql": "dbms_sql.txt",
    "system_design": "system_design.txt",
}

DSA_FILE = "dsa_concepts.txt"


def seed_company_knowledge(force: bool = False) -> None:
    """Seed company interview knowledge into ChromaDB."""
    collection_name = settings.CHROMA_COLLECTION_COMPANY
    if not force and vector_store.collection_exists_and_populated(collection_name):
        count = vector_store.count(collection_name)
        logger.info(f"Company knowledge already seeded ({count} chunks). Skipping.")
        return

    logger.info("Seeding company knowledge base...")
    company_dir = DATA_DIR / "company_knowledge"
    seeded = 0
    for company, filename in COMPANY_FILES.items():
        file_path = company_dir / filename
        if not file_path.exists():
            logger.warning(f"Company file not found: {file_path}")
            continue
        try:
            text = file_path.read_text(encoding="utf-8")
            ids = embed_company_knowledge(company, text)
            logger.info(f"  Seeded {company}: {len(ids)} chunks")
            seeded += len(ids)
        except Exception as e:
            logger.error(f"  Failed to seed {company}: {e}")

    logger.info(f"Company knowledge seeding complete: {seeded} total chunks.")


def seed_tech_knowledge(force: bool = False) -> None:
    """Seed technical CS knowledge into ChromaDB."""
    collection_name = settings.CHROMA_COLLECTION_TECH
    if not force and vector_store.collection_exists_and_populated(collection_name):
        count = vector_store.count(collection_name)
        logger.info(f"Tech knowledge already seeded ({count} chunks). Skipping.")
        return

    logger.info("Seeding technical knowledge base...")
    tech_dir = DATA_DIR / "tech_knowledge"
    seeded = 0
    for topic, filename in TECH_FILES.items():
        file_path = tech_dir / filename
        if not file_path.exists():
            logger.warning(f"Tech file not found: {file_path}")
            continue
        try:
            text = file_path.read_text(encoding="utf-8")
            ids = embed_tech_knowledge(topic, text)
            logger.info(f"  Seeded {topic}: {len(ids)} chunks")
            seeded += len(ids)
        except Exception as e:
            logger.error(f"  Failed to seed {topic}: {e}")

    # Also seed DSA into DSA collection
    dsa_path = tech_dir / DSA_FILE
    if dsa_path.exists():
        try:
            text = dsa_path.read_text(encoding="utf-8")
            ids = embed_dsa_knowledge("algorithms", text)
            logger.info(f"  Seeded DSA collection: {len(ids)} chunks")
            seeded += len(ids)
        except Exception as e:
            logger.error(f"  Failed to seed DSA: {e}")

    logger.info(f"Tech knowledge seeding complete: {seeded} total chunks.")


def seed_all(force: bool = False) -> None:
    """Seed all knowledge bases on startup."""
    logger.info("=" * 50)
    logger.info("Starting knowledge base seeding...")
    seed_company_knowledge(force=force)
    seed_tech_knowledge(force=force)
    logger.info("Knowledge base seeding complete.")
    logger.info("=" * 50)
