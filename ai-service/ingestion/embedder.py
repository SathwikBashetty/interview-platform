"""
Embedder — ingests chunked documents into ChromaDB.
Handles ID generation, deduplication, and batch upsert.
"""
import hashlib
import logging
from typing import List, Dict, Any
from core.vector_store import vector_store
from ingestion.chunker import Chunker, company_chunker, tech_chunker

logger = logging.getLogger(__name__)


def _make_id(text: str, prefix: str = "") -> str:
    """Generate a deterministic ID from text content."""
    hash_val = hashlib.md5(text.encode()).hexdigest()[:16]
    return f"{prefix}{hash_val}" if prefix else hash_val


def embed_and_store(
    collection_name: str,
    text: str,
    metadata: Dict[str, Any],
    chunker: Chunker,
    id_prefix: str = "",
) -> List[str]:
    """
    Chunk a text, embed it, and upsert into ChromaDB.
    Returns list of stored document IDs.
    """
    chunks = chunker.chunk_text(text)
    if not chunks:
        logger.warning("No chunks generated from text.")
        return []

    ids = [_make_id(chunk, id_prefix + f"c{i}_") for i, chunk in enumerate(chunks)]
    metadatas = [{**metadata, "chunk_index": i} for i in range(len(chunks))]

    vector_store.upsert(
        collection_name=collection_name,
        documents=chunks,
        metadatas=metadatas,
        ids=ids,
    )
    logger.info(f"Stored {len(chunks)} chunks in '{collection_name}'")
    return ids


def embed_company_knowledge(company: str, text: str) -> List[str]:
    """Embed and store company-specific interview knowledge."""
    return embed_and_store(
        collection_name="company_knowledge",
        text=text,
        metadata={"company": company.lower(), "source_type": "company_knowledge"},
        chunker=company_chunker,
        id_prefix=f"{company.lower()}_",
    )


def embed_tech_knowledge(topic: str, text: str) -> List[str]:
    """Embed and store technical CS knowledge."""
    return embed_and_store(
        collection_name="tech_knowledge",
        text=text,
        metadata={"topic": topic.lower(), "source_type": "tech_knowledge"},
        chunker=tech_chunker,
        id_prefix=f"tech_{topic.lower()}_",
    )


def embed_dsa_knowledge(topic: str, text: str) -> List[str]:
    """Embed and store DSA knowledge."""
    from ingestion.chunker import tech_chunker
    return embed_and_store(
        collection_name="dsa_knowledge",
        text=text,
        metadata={"topic": topic.lower(), "source_type": "dsa"},
        chunker=tech_chunker,
        id_prefix=f"dsa_{topic.lower()}_",
    )
