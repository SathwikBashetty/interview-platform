"""
Base RAG Pipeline
Provides the core: retrieve → format context → prompt → LLM → parse.
"""
import logging
from typing import List, Dict, Any, Optional
from core.vector_store import vector_store
from core.gemini_client import gemini_client
from config import settings

logger = logging.getLogger(__name__)


def format_context(retrieved_docs: List[Dict[str, Any]], max_chars: int = 8000) -> str:
    """
    Format retrieved documents into a context string for the prompt.
    Limits total size to avoid exceeding LLM context window.
    """
    if not retrieved_docs:
        return "No relevant context found."
    
    context_parts = []
    total_chars = 0
    for i, doc in enumerate(retrieved_docs, 1):
        text = doc["document"]
        if total_chars + len(text) > max_chars:
            break
        context_parts.append(f"[{i}] {text}")
        total_chars += len(text)
    
    return "\n\n".join(context_parts)


class RAGPipeline:
    """
    Base RAG pipeline.
    Subclasses implement generate() with domain-specific prompts.
    """

    def __init__(
        self,
        collection_name: str,
        top_k: int = settings.RAG_TOP_K,
    ):
        self.collection_name = collection_name
        self.top_k = top_k

    def retrieve(
        self,
        query: str,
        metadata_filter: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Retrieve top-k relevant documents from ChromaDB.
        """
        docs = vector_store.query(
            collection_name=self.collection_name,
            query_text=query,
            n_results=self.top_k,
            where=metadata_filter,
        )
        logger.info(f"Retrieved {len(docs)} docs from '{self.collection_name}'")
        return docs

    def get_context(
        self,
        query: str,
        metadata_filter: Optional[Dict[str, Any]] = None,
    ) -> str:
        """Retrieve and format context for prompt injection."""
        docs = self.retrieve(query, metadata_filter)
        return format_context(docs)

    async def generate_with_context(
        self,
        system_prompt: str,
        user_prompt: str,
        context: str,
        use_flash: bool = False,
    ) -> str:
        """
        Inject context into prompt and call Gemini.
        use_flash=True for quick evaluations, False for complex generation.
        """
        full_system = f"{system_prompt}\n\nRelevant Context:\n{context}"
        if use_flash:
            return await gemini_client.generate_flash(full_system, user_prompt)
        return await gemini_client.generate_pro(full_system, user_prompt)
