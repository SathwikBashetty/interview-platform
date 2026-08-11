"""
RAG Router — exposes all RAG endpoints.
Called by Spring Boot AI proxy after JWT validation.
"""
import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from rag.company_rag import company_rag
from rag.dsa_rag import dsa_rag
from rag.knowledge_rag import knowledge_rag

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rag", tags=["RAG"])


from pydantic import BaseModel, Field, field_validator

# ── Request Models ──

class CompanyInterviewRequest(BaseModel):
    company: str = Field(..., description="Company name e.g. 'google', 'amazon'")
    role: Optional[str] = Field(default="Software Engineer")
    count: int = Field(default=10, ge=5, le=20)
    difficulty: Optional[str] = Field(default="mixed")
    question_types: Optional[List[str]] = None
    experience_level: Optional[str] = Field(default="fresher")

    @field_validator("role", "difficulty", "experience_level", mode="before")
    @classmethod
    def set_defaults(cls, v, info):
        defaults = {"role": "Software Engineer", "difficulty": "mixed", "experience_level": "fresher"}
        return v if v else defaults.get(info.field_name, "")


class DSAInterviewRequest(BaseModel):
    topics: List[str] = Field(..., min_length=1, description="At least one DSA topic required")
    difficulty: Optional[str] = Field(default="mixed")
    count: int = Field(default=10, ge=5, le=20)
    company: Optional[str] = None
    experience_level: Optional[str] = Field(default="fresher")

    @field_validator("difficulty", "experience_level", mode="before")
    @classmethod
    def set_defaults(cls, v, info):
        defaults = {"difficulty": "mixed", "experience_level": "fresher"}
        return v if v else defaults.get(info.field_name, "")


class KnowledgeEvalRequest(BaseModel):
    question: str
    answer: str
    topic: str
    question_type: str = "conceptual"


class KnowledgeSearchRequest(BaseModel):
    query: str
    topic_filter: Optional[str] = None


# ── Endpoints ──

@router.post("/company")
async def company_interview(req: CompanyInterviewRequest):
    """
    Generate company-specific interview questions using RAG.
    Retrieves company interview knowledge then prompts Gemini Pro.
    """
    try:
        logger.info(f"Company interview request: company={req.company}, count={req.count}")
        result = await company_rag.generate_questions(
            company=req.company.lower(),
            role=req.role,
            count=req.count,
            difficulty=req.difficulty,
            question_types=req.question_types,
            experience_level=req.experience_level,
        )
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Company RAG failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/company/behavioral")
async def company_behavioral(company: str, count: int = 5):
    """Generate behavioral questions specific to company values."""
    try:
        result = await company_rag.generate_behavioral_questions(
            company=company.lower(),
            count=count,
        )
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Company behavioral RAG failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/dsa")
async def dsa_interview(req: DSAInterviewRequest):
    """
    Generate DSA interview questions using RAG.
    Retrieves algorithmic knowledge then generates problems.
    """
    try:
        logger.info(f"DSA interview request: topics={req.topics}, difficulty={req.difficulty}")
        result = await dsa_rag.generate_questions(
            topics=req.topics,
            difficulty=req.difficulty,
            count=req.count,
            company=req.company,
            experience_level=req.experience_level,
        )
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"DSA RAG failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dsa/topics")
async def get_dsa_topics():
    """Return all available DSA topics."""
    topics = await dsa_rag.get_available_topics()
    return {"success": True, "topics": topics}


@router.post("/knowledge/evaluate")
async def evaluate_with_knowledge(req: KnowledgeEvalRequest):
    """
    Evaluate an answer using the technical knowledge base (grounded evaluation).
    """
    try:
        result = await knowledge_rag.evaluate_answer(
            question=req.question,
            answer=req.answer,
            topic=req.topic,
            question_type=req.question_type,
        )
        return {"success": True, "evaluation": result}
    except Exception as e:
        logger.error(f"Knowledge evaluation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/knowledge/search")
async def search_knowledge(req: KnowledgeSearchRequest):
    """Search the technical knowledge base."""
    try:
        docs = await knowledge_rag.search_knowledge(
            query=req.query,
            topic_filter=req.topic_filter,
        )
        return {"success": True, "results": docs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
