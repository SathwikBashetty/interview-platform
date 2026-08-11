"""
Company-Specific Interview RAG
Generates realistic mock interview questions using retrieved company knowledge.

Tier 1 - Local ChromaDB: retrieve exact company knowledge if it exists.
Tier 2 - Gemini Fallback: if no local data found, Gemini generates tailored
          questions based on company industry/tier/domain.
"""
import logging
from typing import List, Dict, Any, Optional
from rag.pipeline import RAGPipeline
from core.gemini_client import gemini_client
from config import settings

logger = logging.getLogger(__name__)

# Known companies that have a local knowledge file in ChromaDB
KNOWN_COMPANIES = {
    "google", "amazon", "microsoft", "meta", "oracle", "adobe",
    "flipkart", "walmart", "salesforce", "servicenow",
    "accenture", "tcs", "infosys", "cognizant",
}

# Simple tier classification for fallback context
COMPANY_TIER_MAP = {
    "faang": ["google", "amazon", "meta", "apple", "netflix", "microsoft"],
    "fintech": ["stripe", "razorpay", "paytm", "zerodha", "cred", "groww", "phonepe"],
    "saas": ["salesforce", "servicenow", "freshworks", "zoho", "hubspot", "atlassian"],
    "ecommerce": ["flipkart", "amazon", "walmart", "meesho", "myntra", "nykaa", "ajio"],
    "enterprise": ["oracle", "ibm", "sap", "cisco", "dell", "hp", "accenture", "capgemini"],
    "it_services": ["tcs", "infosys", "wipro", "cognizant", "hcl", "tech mahindra", "mphasis"],
    "startup": [],  # default tier for unknowns
}


def _classify_company(company_lower: str) -> str:
    """Return the tier label for a given company name."""
    for tier, companies in COMPANY_TIER_MAP.items():
        if any(c in company_lower for c in companies):
            return tier
    return "startup"


class CompanyRAG(RAGPipeline):
    """RAG pipeline for company-specific interview generation."""

    def __init__(self):
        super().__init__(collection_name=settings.CHROMA_COLLECTION_COMPANY)

    def _has_company_data(self, company: str) -> bool:
        """Check if local vector store has data for this company."""
        company_lower = company.lower()
        # Fast-path: if company is not in known list, skip DB call
        if company_lower not in KNOWN_COMPANIES:
            return False
        # Confirm actual docs exist in ChromaDB
        try:
            docs = self.retrieve(
                query=f"{company} interview questions",
                metadata_filter={"company": company_lower},
            )
            return len(docs) > 0
        except Exception:
            return False

    async def generate_questions(
        self,
        company: str,
        role: str = "Software Engineer",
        count: int = 10,
        difficulty: str = "mixed",
        question_types: Optional[List[str]] = None,
        experience_level: str = "fresher",
    ) -> Dict[str, Any]:
        """
        Generate company-specific interview questions using RAG.

        Returns a dict with:
          - company, role, questions
          - exact_match (bool): True if local knowledge was used
          - notice (str | None): User-facing message when exact_match is False
        """
        company_lower = company.lower()
        has_data = self._has_company_data(company_lower)

        if has_data:
            return await self._generate_from_rag(
                company=company,
                role=role,
                count=count,
                difficulty=difficulty,
                question_types=question_types,
                experience_level=experience_level,
            )
        else:
            return await self._generate_from_gemini_fallback(
                company=company,
                role=role,
                count=count,
                difficulty=difficulty,
                question_types=question_types,
                experience_level=experience_level,
            )

    async def _generate_from_rag(
        self,
        company: str,
        role: str,
        count: int,
        difficulty: str,
        question_types: Optional[List[str]],
        experience_level: str,
    ) -> Dict[str, Any]:
        """Tier 1: Generate using retrieved ChromaDB company knowledge."""
        query = f"{company} interview questions {role} {difficulty} coding behavioral system design"
        context = self.get_context(
            query=query,
            metadata_filter={"company": company.lower()},
        )

        types_str = ", ".join(question_types) if question_types else "coding, behavioral, and conceptual"

        system_prompt = f"""You are a senior technical interviewer at {company.title()}.
You have deep knowledge of how {company.title()} conducts interviews, their engineering culture, values, and what they look for in candidates.
Generate realistic, company-specific interview questions that reflect how {company.title()} actually interviews.
Always return valid JSON only. No markdown, no extra text."""

        user_prompt = f"""Based on {company.title()}'s interview patterns and culture, generate exactly {count} interview questions.

Target Role: {role}
Experience Level: {experience_level}
Difficulty: {difficulty}
Question Types: {types_str}

Requirements:
- Make questions feel authentic to {company.title()}'s interview style
- Include company-specific context where relevant (e.g., mention their products, values, LPs for Amazon)
- Mix question types appropriately
- For behavioral questions, reference the company's specific values or principles
- Questions should be at {experience_level} level

Return ONLY this exact JSON:
{{
  "company": "{company}",
  "role": "{role}",
  "exact_match": true,
  "notice": null,
  "questions": [
    {{
      "id": 1,
      "type": "<coding|behavioral|system_design|conceptual>",
      "topic": "<specific topic>",
      "question": "<the full question>",
      "hint": "<brief hint without giving away the answer>",
      "difficulty": "<easy|medium|hard>",
      "company_relevance": "<why this question is typical for {company.title()}>"
    }}
  ]
}}"""

        raw = await self.generate_with_context(system_prompt, user_prompt, context)
        result = gemini_client.parse_json_response(raw)
        # Ensure flags are set correctly
        result["exact_match"] = True
        result["notice"] = None
        return result

    async def _generate_from_gemini_fallback(
        self,
        company: str,
        role: str,
        count: int,
        difficulty: str,
        question_types: Optional[List[str]],
        experience_level: str,
    ) -> Dict[str, Any]:
        """
        Tier 2: Gemini fallback for unknown companies.
        Generates questions based on company tier, domain, and general knowledge.
        """
        tier = _classify_company(company.lower())
        types_str = ", ".join(question_types) if question_types else "coding, behavioral, and conceptual"

        notice = (
            f"We don't have exact archived interview data for {company.title()} in our knowledge base, "
            f"but we've generated high-quality questions tailored to {company.title()}'s industry standards "
            f"and engineering domain to help you prepare effectively."
        )

        system_prompt = f"""You are an expert technical interview coach with deep knowledge of the tech industry.
You are tasked with generating interview preparation questions for {company.title()}, 
a company in the {tier.replace('_', ' ')} sector.

Even if you don't have specific archived interview data for this exact company, 
use your knowledge of:
- The company's products, services, and engineering culture (if known)
- Industry standards for the {tier.replace('_', ' ')} sector
- Common interview patterns for companies of similar tier and domain
- The target role's technical requirements

Always return valid JSON only. No markdown, no extra text."""

        user_prompt = f"""Generate exactly {count} realistic interview preparation questions for {company.title()}.

Target Role: {role}
Experience Level: {experience_level}
Difficulty: {difficulty}
Question Types: {types_str}
Company Tier: {tier.replace('_', ' ')}

Generate questions that:
1. Match the technical standards of a {tier.replace('_', ' ')} company like {company.title()}
2. Cover the most relevant topics for {role} at {company.title()}
3. Reflect the kind of engineering challenges {company.title()} likely faces in their domain
4. Are appropriate for {experience_level} level candidates
5. Mix {types_str} questions in a realistic interview proportion

Return ONLY this exact JSON:
{{
  "company": "{company}",
  "role": "{role}",
  "exact_match": false,
  "notice": "{notice}",
  "questions": [
    {{
      "id": 1,
      "type": "<coding|behavioral|system_design|conceptual>",
      "topic": "<specific topic>",
      "question": "<the full question>",
      "hint": "<brief hint without giving away the answer>",
      "difficulty": "<easy|medium|hard>",
      "company_relevance": "<why this type of question matters for {company.title()} in the {tier.replace('_', ' ')} sector>"
    }}
  ]
}}"""

        # No context injection needed for fallback — Gemini uses its own knowledge
        raw = await self.generate_with_context(
            system_prompt, user_prompt, context="No local context available — using Gemini knowledge."
        )
        result = gemini_client.parse_json_response(raw)
        # Ensure fallback flags are set
        result["exact_match"] = False
        result["notice"] = notice
        return result

    async def generate_behavioral_questions(
        self,
        company: str,
        count: int = 5,
    ) -> Dict[str, Any]:
        """Generate behavioral questions specific to company values."""
        query = f"{company} behavioral questions values culture leadership principles"
        context = self.get_context(
            query=query,
            metadata_filter={"company": company.lower()},
        )

        system_prompt = f"""You are a senior behavioral interviewer at {company.title()}.
Generate behavioral questions that directly test for {company.title()}'s specific values, culture, and leadership principles.
Return valid JSON only."""

        user_prompt = f"""Generate {count} behavioral interview questions for {company.title()}.
Map each question to a specific {company.title()} value or principle.

Return ONLY this JSON:
{{
  "questions": [
    {{
      "id": 1,
      "question": "<behavioral question>",
      "principle": "<which company value/LP this tests>",
      "hint": "<what interviewers look for in the answer>",
      "star_required": true
    }}
  ]
}}"""

        raw = await self.generate_with_context(system_prompt, user_prompt, context)
        return gemini_client.parse_json_response(raw)


# Singleton
company_rag = CompanyRAG()
