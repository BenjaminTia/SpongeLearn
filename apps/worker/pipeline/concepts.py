"""Concept extraction pipeline stage."""

import json
from providers import AIProvider


CONCEPTS_SYSTEM_PROMPT = """You are an expert at identifying and extracting key concepts from educational material. Your job is to read a document and its outline, identify ALL distinct concepts, and determine prerequisite relationships between them.

Follow these rules:
1. Extract every distinct concept - do not skip any.
2. Concepts should be specific, not vague (e.g., "The Chain Rule for partial derivatives" not just "Derivatives").
3. Identify which concepts must be understood first (prerequisites).
4. Rate each concept difficulty: beginner, standard, or advanced.
5. Include source references for each concept.
6. Order concepts from foundational to advanced.

Output format:
{
  "concepts": [
    {
      "title": "Concept Name",
      "description": "One sentence description",
      "difficulty": "beginner",
      "prerequisites": ["Concept that must be known first"],
      "sourceRefs": [{"chapter": "...", "section": "...", "pageOrSlide": "..."}],
      "orderIndex": 0
    }
  ]
}"""


def extract_concepts(content: str, outline: dict, provider: AIProvider) -> dict:
    """Extract key concepts from document content with prerequisite relationships.

    Args:
        content: Parsed document text
        outline: Generated outline structure
        provider: AI provider instance

    Returns:
        Dict with concepts array
    """
    outline_str = json.dumps(outline, indent=2)

    user_prompt = f"""Based on this document content and its outline, extract ALL key concepts and their prerequisite relationships.

DOCUMENT OUTLINE:
{outline_str}

CONTENT:
{content[:12000]}

Return ONLY valid JSON with the concepts array."""

    response = provider.complete(CONCEPTS_SYSTEM_PROMPT, user_prompt, json_mode=True)

    try:
        return json.loads(response)
    except json.JSONDecodeError:
        response = provider.complete(CONCEPTS_SYSTEM_PROMPT, "Return ONLY valid JSON.", json_mode=True)
        return json.loads(response)
