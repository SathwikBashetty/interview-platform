"""
DSA Interview RAG
Generates algorithm and data structure interview questions using tech knowledge base.
Supports filtering by topic, difficulty, and company.
"""
import logging
from typing import List, Dict, Any, Optional
from rag.pipeline import RAGPipeline
from core.gemini_client import gemini_client
from config import settings

logger = logging.getLogger(__name__)

DSA_TOPICS = {
    "arrays": "Arrays, subarrays, two pointers, sliding window, prefix sum",
    "strings": "String manipulation, palindromes, pattern matching, anagrams",
    "linked_lists": "Singly and doubly linked lists, cycle detection, reversal",
    "trees": "Binary trees, BST, AVL, heap, tree traversals, LCA",
    "graphs": "BFS, DFS, Dijkstra, topological sort, union-find, MST",
    "dynamic_programming": "Memoization, tabulation, knapsack, LCS, LIS, coin change",
    "greedy": "Activity selection, interval scheduling, fractional knapsack",
    "backtracking": "N-queens, sudoku, permutations, subsets, word search",
    "binary_search": "Search in rotated array, binary search on answer, first/last occurrence",
    "sorting": "Merge sort, quick sort, heap sort, counting sort, radix sort",
    "hashing": "Hash maps, hash sets, rolling hash, frequency counting",
    "stacks_queues": "Monotonic stack, queue using stacks, implement data structures",
    "tries": "Prefix trees, autocomplete, word dictionary",
    "math": "Number theory, GCD, prime sieve, bit manipulation, modular arithmetic",
}


class DSARAG(RAGPipeline):
    """RAG pipeline for DSA interview question generation."""

    def __init__(self):
        super().__init__(collection_name=settings.CHROMA_COLLECTION_DSA)

    async def generate_questions(
        self,
        topics: List[str],
        difficulty: str = "mixed",
        count: int = 10,
        company: Optional[str] = None,
        experience_level: str = "fresher",
    ) -> Dict[str, Any]:
        """
        Generate DSA interview questions for given topics.

        Args:
            topics: List of DSA topics (e.g., ["arrays", "trees", "graphs"])
            difficulty: easy | medium | hard | mixed
            count: Number of questions to generate
            company: Optional company name for company-specific style
            experience_level: fresher | junior | mid | senior
        """
        # Build rich query for retrieval
        topic_descriptions = " ".join([DSA_TOPICS.get(t, t) for t in topics])
        query = f"DSA interview questions {' '.join(topics)} {difficulty} algorithms data structures"
        context = self.get_context(query=query)

        # Also retrieve from tech knowledge for richer context
        from core.vector_store import vector_store
        tech_docs = vector_store.query(
            collection_name=settings.CHROMA_COLLECTION_TECH,
            query_text=query,
            n_results=4,
            where={"topic": "dsa_concepts"},
        )
        if tech_docs:
            tech_context = "\n\n".join([d["document"] for d in tech_docs[:3]])
            context = context + "\n\n" + tech_context

        topics_str = ", ".join([t.replace("_", " ").title() for t in topics])
        company_context = f" (in the style of {company.title()} interviews)" if company else ""

        system_prompt = f"""You are an expert DSA interviewer{company_context}.
Generate algorithmic and data structure interview questions that test deep problem-solving ability.
Always return valid JSON only. No markdown, no extra text."""

        user_prompt = f"""Generate exactly {count} DSA interview questions.

Topics: {topics_str}
Topic Details: {topic_descriptions}
Difficulty: {difficulty}
Experience Level: {experience_level}
{f"Company Style: {company.title()}" if company else ""}

Requirements:
- Each question should be a real algorithm/DS problem
- Include the problem description with clear input/output format
- Specify time and space complexity expectations
- Add helpful hints that guide without giving away the solution
- Problems should be at {experience_level} level
- Mix topics appropriately based on requested topics

Return ONLY this exact JSON:
{{
  "topics": {topics},
  "difficulty": "{difficulty}",
  "questions": [
    {{
      "id": 1,
      "topic": "<specific topic e.g. Arrays, Trees>",
      "sub_topic": "<specific technique e.g. Two Pointers, DFS>",
      "title": "<short problem title>",
      "question": "<full problem description with input/output format and example>",
      "difficulty": "<easy|medium|hard>",
      "hint": "<approach hint without full solution>",
      "expected_complexity": {{
        "time": "<e.g. O(n log n)>",
        "space": "<e.g. O(n)>"
      }},
      "follow_up": "<a follow-up question to ask if they solve it quickly>"
    }}
  ]
}}"""

        raw = await self.generate_with_context(system_prompt, user_prompt, context)
        return gemini_client.parse_json_response(raw)

    async def get_available_topics(self) -> Dict[str, str]:
        """Return available DSA topics with descriptions."""
        return DSA_TOPICS


# Singleton
dsa_rag = DSARAG()
