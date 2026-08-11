"""
Embedding Model — wraps SentenceTransformers
Provides synchronous and async batch embedding.
Uses all-MiniLM-L6-v2 (384-dim, fast, CPU-friendly).
"""
import logging
from functools import lru_cache
from typing import List
from sentence_transformers import SentenceTransformer
from config import settings

logger = logging.getLogger(__name__)


class EmbeddingModel:
    """Singleton embedding model wrapper."""

    def __init__(self):
        logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}")
        self._model = SentenceTransformer(settings.EMBEDDING_MODEL)
        logger.info("Embedding model loaded successfully.")

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """
        Embed a list of texts.
        Returns a list of float vectors.
        """
        if not texts:
            return []
        embeddings = self._model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
        return embeddings.tolist()

    def embed_text(self, text: str) -> List[float]:
        """Embed a single text string."""
        return self.embed_texts([text])[0]

    def similarity(self, vec1: List[float], vec2: List[float]) -> float:
        """Compute cosine similarity between two vectors."""
        import numpy as np
        v1, v2 = np.array(vec1), np.array(vec2)
        return float(np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-9))


# Singleton instance
embedding_model = EmbeddingModel()
