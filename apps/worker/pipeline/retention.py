"""Retention assets generation - flashcards and quizzes."""

import json
from typing import Tuple, List, Dict
from providers import AIProvider


FLASHCARD_SYSTEM_PROMPT = """You create high-quality flashcards for spaced repetition learning. Each flashcard should test genuine understanding, not rote memorization.

Rules:
- Front: a clear question or prompt
- Back: a concise, accurate answer
- Cover definitions, relationships, applications, and edge cases
- Vary difficulty: easy, standard, hard
- Avoid trivial cards that test only memorization
- Generate at least 10-20 cards

Output format:
{
  "flashcards": [
    {
      "front": "Question or prompt",
      "back": "Answer or explanation",
      "difficulty": "standard"
    }
  ]
}"""


QUIZ_SYSTEM_PROMPT = """You create comprehensive quizzes to test understanding. Include a mix of multiple choice and short answer questions.

Rules:
- Test conceptual understanding, not just recall
- Include application questions that use the concept in new contexts
- Provide detailed explanations for every answer
- Distractors for MCQs should be plausible but clearly wrong upon reflection

Output format:
{
  "title": "Quiz Title",
  "description": "Brief quiz description",
  "questions": [
    {
      "question": "Question text",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "B) ...",
      "explanation": "Clear explanation"
    }
  ]
}"""


def generate_retention_assets(
    notes_content: str,
    concept_count: int,
    provider: AIProvider,
) -> Tuple[List[Dict], Dict]:
    """Generate flashcards and a comprehensive quiz.

    Args:
        notes_content: Concatenated notes text from all pages
        concept_count: Number of concepts (for quiz sizing)
        provider: AI provider instance

    Returns:
        Tuple of (flashcards list, quiz dict)
    """
    # Generate flashcards
    flashcard_prompt = f"""Create flashcards from these learning notes. Generate at least 10-20 cards that cover the key ideas deeply:

{notes_content[:10000]}

Return ONLY valid JSON."""

    flashcards = []
    try:
        response = provider.complete(FLASHCARD_SYSTEM_PROMPT, flashcard_prompt, json_mode=True)
        data = json.loads(response)
        flashcards = data.get("flashcards", [])
    except Exception as e:
        print(f"Error generating flashcards: {e}")

    # Generate quiz
    quiz_prompt = f"""Create a quiz with {min(concept_count * 2, 20)} questions covering these concepts:

{notes_content[:12000]}

Return ONLY valid JSON."""

    quiz = {}
    try:
        response = provider.complete(QUIZ_SYSTEM_PROMPT, quiz_prompt, json_mode=True)
        quiz = json.loads(response)
    except Exception as e:
        print(f"Error generating quiz: {e}")
        quiz = {"title": "Quiz", "description": "", "questions": []}

    return flashcards, quiz
