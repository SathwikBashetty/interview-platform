"""
Technical Knowledge RAG
Retrieves authoritative CS knowledge for grounded interview evaluation.
"""
import logging
from typing import List, Dict, Any, Optional
from rag.pipeline import RAGPipeline
from core.gemini_client import gemini_client
from config import settings

logger = logging.getLogger(__name__)


class KnowledgeRAG(RAGPipeline):
    """RAG pipeline for technical knowledge retrieval and grounded evaluation."""

    def __init__(self):
        super().__init__(collection_name=settings.CHROMA_COLLECTION_TECH)

    async def evaluate_answer(
        self,
        question: str,
        answer: str,
        topic: str,
        question_type: str = "conceptual",
    ) -> Dict[str, Any]:
        """
        Evaluate a candidate's answer against retrieved technical knowledge.
        Returns grounded, knowledge-based feedback.
        """
        query = f"{topic} {question}"
        context = self.get_context(query=query)

        system_prompt = """You are a technical interviewer with access to authoritative knowledge.
Evaluate the candidate's answer by comparing it against the provided knowledge base.
Be precise, constructive, and grounded in the retrieved knowledge.
Return valid JSON only."""

        user_prompt = f"""Evaluate this interview answer.

Question: {question}
Topic: {topic}
Question Type: {question_type}
Candidate's Answer: {answer}

Provide a grounded evaluation comparing the answer to authoritative knowledge.

Return ONLY this JSON:
{{
  "score": <1-10>,
  "accuracy": <1-10>,
  "completeness": <1-10>,
  "depth": <1-10>,
  "verdict": "<Excellent|Good|Partial|Poor|Incorrect>",
  "what_was_correct": ["<point 1>", "<point 2>"],
  "what_was_missing": ["<important concept not mentioned>"],
  "what_was_incorrect": ["<any factual errors>"],
  "ideal_answer_summary": "<2-3 sentence summary of complete answer>",
  "feedback": "<constructive 2-3 sentence feedback>",
  "knowledge_gap": "<the most important thing to study>"
}}"""

        raw = await self.generate_with_context(system_prompt, user_prompt, context, use_flash=True)
        return gemini_client.parse_json_response(raw)

    async def search_knowledge(
        self,
        query: str,
        topic_filter: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Search the technical knowledge base."""
        filter_dict = {"topic": topic_filter} if topic_filter else None
        return self.retrieve(query=query, metadata_filter=filter_dict)


# Singleton
knowledge_rag = KnowledgeRAG()
