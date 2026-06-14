"""Shared schemas and validation for AI outputs."""

from pydantic import BaseModel, Field
from typing import List, Optional, Literal


class SourceRef(BaseModel):
    chapter: Optional[str] = None
    section: Optional[str] = None
    page_or_slide: Optional[str] = Field(None, alias="pageOrSlide")

    class Config:
        populate_by_name = True


class CornellNote(BaseModel):
    heading: str
    content: str


class Cornell(BaseModel):
    cues: List[str] = Field(default_factory=list)
    notes: List[CornellNote] = Field(default_factory=list)
    summary: str = ""


class Feynman(BaseModel):
    simple_explanation: str = Field("", alias="simpleExplanation")
    teach_back_prompt: str = Field("", alias="teachBackPrompt")
    gaps_to_watch: List[str] = Field(default_factory=list, alias="gapsToWatch")

    class Config:
        populate_by_name = True


class Analogy(BaseModel):
    analogy: str
    mapping: str
    limitation: str


class Example(BaseModel):
    level: Literal["simple", "intermediate", "advanced"]
    example: str


class QuizQuestion(BaseModel):
    question: str
    type: Literal["mcq", "short_answer", "application"] = "mcq"
    options: Optional[List[str]] = None
    answer: str
    explanation: str = ""


class PracticeProblem(BaseModel):
    problem: str
    hint: str = ""
    solution_steps: List[str] = Field(default_factory=list, alias="solutionSteps")
    final_answer: str = Field("", alias="finalAnswer")

    class Config:
        populate_by_name = True


class Prerequisite(BaseModel):
    title: str
    why_needed: str = Field("", alias="whyNeeded")

    class Config:
        populate_by_name = True


class NotePageContent(BaseModel):
    concept_id: Optional[str] = Field(None, alias="conceptId")
    title: str
    difficulty: Literal["beginner", "standard", "advanced"] = "standard"
    prerequisites: List[Prerequisite] = Field(default_factory=list)
    cornel: Cornell = Field(default_factory=Cornell)
    feynman: Feynman = Field(default_factory=Feynman)
    analogies: List[Analogy] = Field(default_factory=list)
    examples: List[Example] = Field(default_factory=list)
    misconceptions: List[str] = Field(default_factory=list)
    recall_questions: List[str] = Field(default_factory=list, alias="recallQuestions")
    quiz_questions: List[QuizQuestion] = Field(default_factory=list, alias="quizQuestions")
    practice_problems: List[PracticeProblem] = Field(default_factory=list, alias="practiceProblems")
    source_refs: List[SourceRef] = Field(default_factory=list, alias="sourceRefs")

    class Config:
        populate_by_name = True


class OutlineNode(BaseModel):
    title: str
    node_type: Literal["part", "chapter", "section", "subsection", "slide_group"] = Field(alias="nodeType")
    order_index: int = Field(0, alias="orderIndex")
    source_ref: Optional[str] = Field(None, alias="sourceRef")
    children: List["OutlineNode"] = Field(default_factory=list)

    class Config:
        populate_by_name = True


class OutlineResponse(BaseModel):
    title: str
    outline: List[OutlineNode]


class ConceptItem(BaseModel):
    title: str
    description: str = ""
    difficulty: Literal["beginner", "standard", "advanced"] = "standard"
    prerequisites: List[str] = Field(default_factory=list)
    source_refs: List[SourceRef] = Field(default_factory=list, alias="sourceRefs")
    order_index: int = Field(0, alias="orderIndex")

    class Config:
        populate_by_name = True


class ConceptResponse(BaseModel):
    concepts: List[ConceptItem]


class FlashcardItem(BaseModel):
    front: str
    back: str
    difficulty: str = "standard"


class FlashcardResponse(BaseModel):
    flashcards: List[FlashcardItem]


class QuizItem(BaseModel):
    question: str
    type: str = "mcq"
    options: Optional[List[str]] = None
    answer: str
    explanation: str = ""


class QuizResponse(BaseModel):
    title: str = "Quiz"
    description: str = ""
    questions: List[QuizItem]
