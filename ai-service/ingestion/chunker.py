"""
Text Chunker — splits documents into overlapping chunks for embedding.
Uses recursive character splitting with configurable chunk size and overlap.
"""
from typing import List, Dict, Any
from langchain_text_splitters import RecursiveCharacterTextSplitter
from config import settings


class Chunker:
    """Splits text documents into chunks suitable for embedding."""

    def __init__(
        self,
        chunk_size: int = settings.RAG_CHUNK_SIZE,
        chunk_overlap: int = settings.RAG_CHUNK_OVERLAP,
    ):
        self._splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

    def chunk_text(self, text: str) -> List[str]:
        """Split a single text string into chunks."""
        if not text or not text.strip():
            return []
        return self._splitter.split_text(text)

    def chunk_documents(
        self, documents: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Chunk a list of documents.
        Each doc: {"text": str, "metadata": dict}
        Returns: [{"text": str, "metadata": dict}]
        """
        result = []
        for doc in documents:
            chunks = self.chunk_text(doc["text"])
            for i, chunk in enumerate(chunks):
                result.append({
                    "text": chunk,
                    "metadata": {**doc.get("metadata", {}), "chunk_index": i},
                })
        return result


# Chunker variants for different document types
company_chunker = Chunker(chunk_size=512, chunk_overlap=64)
resume_chunker = Chunker(chunk_size=256, chunk_overlap=32)
jd_chunker = Chunker(chunk_size=384, chunk_overlap=48)
tech_chunker = Chunker(chunk_size=768, chunk_overlap=128)
history_chunker = Chunker(chunk_size=200, chunk_overlap=20)
