"""Outline generation pipeline stage."""

import json
from providers import AIProvider


OUTLINE_SYSTEM_PROMPT = """You are an expert educational content architect. Your job is to analyze a document and produce a structured outline of its contents, organized as a hierarchical tree.

Follow these rules:
1. Identify parts, chapters, sections, and subsections.
2. For slides, group related slides together.
3. Preserve the original document's logical structure.
4. Be thorough - capture every major section and subsection.
5. Output valid JSON only.

Output format:
{
  "title": "Document Title",
  "outline": [
    {
      "title": "Chapter/Section Title",
      "nodeType": "chapter",
      "orderIndex": 0,
      "sourceRef": "Chapter 1 or page 1-10",
      "children": [
        {
          "title": "Section Title",
          "nodeType": "section",
          "orderIndex": 0,
          "sourceRef": "page 1-3"
        }
      ]
    }
  ]
}"""


def generate_outline(content: str, provider: AIProvider) -> dict:
    """Generate a hierarchical outline from document content.

    Args:
        content: Parsed document text
        provider: AI provider instance

    Returns:
        Dict with title and outline tree
    """
    user_prompt = f"""Here is the content of a document. Create a hierarchical outline that captures every major section and subsection:

{content[:15000]}

Return ONLY valid JSON."""

    response = provider.complete(OUTLINE_SYSTEM_PROMPT, user_prompt, json_mode=True)

    try:
        return json.loads(response)
    except json.JSONDecodeError:
        # Retry with strict instructions
        retry_prompt = "The previous response was not valid JSON. Please return ONLY valid JSON with the outline structure. No markdown, no extra text."
        response = provider.complete(OUTLINE_SYSTEM_PROMPT, retry_prompt, json_mode=True)
        return json.loads(response)
