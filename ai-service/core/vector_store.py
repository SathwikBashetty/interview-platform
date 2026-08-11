"""
ChromaDB Vector Store Client
Manages collections for: company knowledge, tech knowledge, DSA, resumes, JDs, history.
Provides upsert, query, and delete operations.
"""
import logging
from typing import List, Dict, Any, Optional
import chromadb
from chromadb import Settings as ChromaSettings
from config import settings
from core.embeddings import embedding_model

logger = logging.getLogger(__name__)


class VectorStore:
    """Singleton ChromaDB client with collection management."""

    def __init__(self):
        logger.info(f"Initializing ChromaDB at: {settings.CHROMA_PERSIST_DIR}")
        self._client = chromadb.PersistentClient(
            path=settings.CHROMA_PERSIST_DIR,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        # Pre-create shared collections
        self._ensure_collection(settings.CHROMA_COLLECTION_COMPANY)
        self._ensure_collection(settings.CHROMA_COLLECTION_TECH)
        self._ensure_collection(settings.CHROMA_COLLECTION_DSA)
        logger.info("ChromaDB initialized successfully.")

    def _ensure_collection(self, name: str) -> chromadb.Collection:
        """Get or create a collection by name."""
        return self._client.get_or_create_collection(
            name=name,
            metadata={"hnsw:space": "cosine"},
        )

    def get_collection(self, name: str) -> chromadb.Collection:
        return self._ensure_collection(name)

    def upsert(
        self,
        collection_name: str,
        documents: List[str],
        metadatas: List[Dict[str, Any]],
        ids: List[str],
    ) -> None:
        """
        Upsert documents with their embeddings into a collection.
        """
        if not documents:
            return
        collection = self._ensure_collection(collection_name)
        embeddings = embedding_model.embed_texts(documents)
        collection.upsert(
            ids=ids,
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas,
        )
        logger.info(f"Upserted {len(documents)} docs into '{collection_name}'")

    def query(
        self,
        collection_name: str,
        query_text: str,
        n_results: int = 8,
        where: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Query collection and return top-k results with metadata.
        Returns: [{"document": str, "metadata": dict, "distance": float}]
        """
        collection = self._ensure_collection(collection_name)
        query_embedding = embedding_model.embed_text(query_text)

        count = collection.count()
        if count == 0:
            logger.warning(f"Collection '{collection_name}' is empty.")
            return []

        actual_k = min(n_results, count)

        kwargs: Dict[str, Any] = {
            "query_embeddings": [query_embedding],
            "n_results": actual_k,
            "include": ["documents", "metadatas", "distances"],
        }
        if where:
            kwargs["where"] = where

        results = collection.query(**kwargs)

        output = []
        if results["documents"] and results["documents"][0]:
            for doc, meta, dist in zip(
                results["documents"][0],
                results["metadatas"][0],
                results["distances"][0],
            ):
                output.append({"document": doc, "metadata": meta, "distance": dist})
        return output

    def delete_by_metadata(self, collection_name: str, where: Dict[str, Any]) -> None:
        """Delete documents matching a metadata filter."""
        collection = self._ensure_collection(collection_name)
        collection.delete(where=where)
        logger.info(f"Deleted docs from '{collection_name}' where {where}")

    def count(self, collection_name: str) -> int:
        """Return number of documents in a collection."""
        try:
            return self._ensure_collection(collection_name).count()
        except Exception:
            return 0

    def collection_exists_and_populated(self, collection_name: str) -> bool:
        return self.count(collection_name) > 0


# Singleton instance
vector_store = VectorStore()
