"""
Gemini LLM Client — wraps LangChain ChatGoogleGenerativeAI
Provides both Pro (for RAG, complex tasks) and Flash (for quick reviews)
with retry logic and structured output parsing.
"""
import json
import re
import logging
from typing import Any
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.output_parsers import StrOutputParser
from tenacity import retry, stop_after_attempt, wait_exponential

from config import settings

logger = logging.getLogger(__name__)


class GeminiClient:
    """Singleton Gemini LLM client with Pro and Flash models."""

    def __init__(self):
        self._pro = ChatGoogleGenerativeAI(
            model=settings.GEMINI_PRO_MODEL,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.7,
            max_output_tokens=8192,
        )
        self._flash = ChatGoogleGenerativeAI(
            model=settings.GEMINI_FLASH_MODEL,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.7,
            max_output_tokens=4096,
        )
        self._parser = StrOutputParser()

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def generate_pro(self, system_prompt: str, user_prompt: str) -> str:
        """
        Use Gemini 1.5 Pro for RAG-heavy tasks.
        Returns raw text response.
        """
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]
        response = await self._pro.ainvoke(messages)
        return response.content

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def generate_flash(self, system_prompt: str, user_prompt: str) -> str:
        """
        Use Gemini 2.5 Flash for quick reviews.
        Returns raw text response.
        """
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]
        response = await self._flash.ainvoke(messages)
        return response.content

    def parse_json_response(self, raw: str) -> Any:
        """
        Safely parse JSON from LLM response.
        Strips markdown code blocks if present.
        """
        # Remove ```json ... ``` or ``` ... ``` wrappers
        clean = re.sub(r"```(?:json)?\s*", "", raw).replace("```", "").strip()
        try:
            return json.loads(clean)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse JSON: {e}\nRaw: {raw[:500]}")
            raise ValueError(f"LLM returned invalid JSON: {str(e)}")


# Singleton instance
gemini_client = GeminiClient()
