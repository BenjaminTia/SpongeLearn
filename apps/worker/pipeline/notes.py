"""Note page generation pipeline stage.

Generates Cornell-style notes with Feynman explanations, analogies, examples,
misconceptions, and practice content.
"""

import json
from typing import List, Dict, Any
from providers import AIProvider


NOTE_SYSTEM_PROMPT = """You are a master educator who creates comprehensive learning materials using pedagogical best practices. You create Cornell-style notes, Feynman explanations, analogies, examples, and practice items.

CRITICAL RULES:
- Assume the learner knows NOTHING about this concept.
- Define all jargon immediately when first introduced.
- Start with intuition before formalism.
- Build layer by layer, from simple to advanced.
- Use analogies generously - clearly state where each analogy works and where it breaks.
- Use concrete examples before general principles.
- Include common misconceptions and confusion points.
- Ask the learner to teach back in their own words.
- Create recall questions that test genuine understanding, not memorization.
- Create practice problems that build from easy to hard.
- Provide full worked solutions with step-by-step reasoning.

For EVERY concept, generate a COMPLETE note page with ALL sections below.

Output format:
{
  "title": "Concept Title",
  "difficulty": "beginner",
  "prerequisites": [{"title": "...", "whyNeeded": "..."}],
  "cornell": {
    "cues": ["Key term 1", "Trigger question 1", "What should I be able to explain: ..."],
    "notes": [
      {"heading": "Plain-Language Explanation", "content": "..."},
      {"heading": "Why This Matters", "content": "..."},
      {"heading": "Core Definition", "content": "..."},
      {"heading": "Step-by-Step Breakdown", "content": "..."},
      {"heading": "Key Relationships", "content": "..."},
      {"heading": "Practical Applications", "content": "..."}
    ],
    "summary": "3-7 sentence concise summary connecting to the bigger picture."
  },
  "feynman": {
    "simpleExplanation": "Explain as if to a complete beginner with zero background knowledge.",
    "teachBackPrompt": "Prompt asking the learner to explain this concept back.",
    "gapsToWatch": ["Common gap in understanding 1", "Common gap 2"]
  },
  "analogies": [
    {"analogy": "...", "mapping": "How the analogy maps to the concept", "limitation": "Where the analogy breaks down"}
  ],
  "examples": [
    {"level": "simple", "example": "A basic example"},
    {"level": "intermediate", "example": "A more realistic example"},
    {"level": "advanced", "example": "A complex example"}
  ],
  "misconceptions": ["Common misconception 1 with why it's wrong"],
  "recallQuestions": ["Question that tests deep understanding"],
  "quizQuestions": [
    {
      "question": "Multiple choice question",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "B) ...",
      "explanation": "Why this is correct and why others are wrong"
    },
    {
      "question": "Short answer question",
      "type": "short_answer",
      "answer": "The expected answer",
      "explanation": "Detailed reasoning"
    }
  ],
  "practiceProblems": [
    {
      "problem": "Problem statement",
      "hint": "A helpful hint without giving away the answer",
      "solutionSteps": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
      "finalAnswer": "The complete solution"
    }
  ],
  "sourceRefs": [{"chapter": "...", "section": "...", "pageOrSlide": "..."}]
}"""


def generate_note_pages(
    concepts: Dict[str, Any],
    full_content: str,
    provider: AIProvider,
    user_settings: Dict = None,
) -> List[Dict]:
    """Generate comprehensive note pages for each concept.

    Args:
        concepts: Extracted concepts dict with 'concepts' array
        full_content: Full parsed document text
        provider: AI provider instance
        user_settings: User preferences for generation style

    Returns:
        List of generated note page dicts
    """
    concept_list = concepts.get("concepts", [])
    settings_str = json.dumps(user_settings or {})
    results = []

    for concept in concept_list:
        title = concept.get("title", "")
        difficulty = concept.get("difficulty", "standard")

        user_prompt = f"""Create a COMPLETE learning note page for this concept.

CONCEPT: {title}
DIFFICULTY LEVEL: {difficulty}
USER PREFERENCES: {settings_str}

SOURCE CONTEXT:
{full_content[:8000]}

Generate EVERY section listed in the system prompt. Be thorough and educational. Return ONLY valid JSON."""

        try:
            response = provider.complete(NOTE_SYSTEM_PROMPT, user_prompt, json_mode=True)
            note_page = json.loads(response)
            note_page["concept_id"] = concept.get("title", "")
            results.append(note_page)
        except Exception as e:
            print(f"Error generating note for '{title}': {e}")
            # Create a minimal fallback page
            results.append({
                "title": title,
                "difficulty": difficulty,
                "concept_id": title,
                "prerequisites": [],
                "cornell": {
                    "cues": [f"Define: {title}", "Why is this important?"],
                    "notes": [{"heading": "Overview", "content": concept.get("description", "")}],
                    "summary": concept.get("description", ""),
                },
                "feynman": {"simpleExplanation": "", "teachBackPrompt": "", "gapsToWatch": []},
                "analogies": [],
                "examples": [],
                "misconceptions": [],
                "recallQuestions": [],
                "quizQuestions": [],
                "practiceProblems": [],
                "sourceRefs": concept.get("sourceRefs", []),
            })

    return results
