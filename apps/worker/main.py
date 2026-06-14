"""SpongeLearn Worker - FastAPI service for document processing and AI generation."""

import os
import sys
import json
from pathlib import Path

# Add parent to path
sys.path.insert(0, str(Path(__file__).parent))

from dotenv import load_dotenv
load_dotenv(dotenv_path=Path(__file__).parent.parent.parent / ".env")

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Literal

from providers import get_provider
from pipeline.parser import parse_file
from pipeline.outline import generate_outline
from pipeline.concepts import extract_concepts
from pipeline.notes import generate_note_pages
from pipeline.retention import generate_retention_assets

app = FastAPI(
    title="SpongeLearn Worker",
    version="0.1.0",
    description="Document processing and AI generation pipeline",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ========================
# Request Models
# ========================

class ProcessRequest(BaseModel):
    document_id: str
    file_path: str
    file_type: str
    user_settings: Optional[dict] = None


class OutlineRequest(BaseModel):
    document_id: str
    content: str


class ConceptRequest(BaseModel):
    document_id: str
    content: str
    outline: str


class NoteRequest(BaseModel):
    document_id: str
    concept: dict
    context: str
    user_settings: Optional[dict] = None


class RetentionRequest(BaseModel):
    document_id: str
    notes_content: str
    concept_count: int


class TutorRequest(BaseModel):
    document_id: str
    question: str
    context: str
    difficulty: str = "standard"


# ========================
# Health
# ========================

@app.get("/health")
def health():
    return {"status": "ok", "service": "spongelearn-worker"}


# ========================
# Process endpoint
# ========================

@app.post("/process")
async def process_document(req: ProcessRequest, background_tasks: BackgroundTasks):
    """Start full document processing pipeline."""
    background_tasks.add_task(run_pipeline, req)
    return {"status": "started", "document_id": req.document_id}


async def run_pipeline(req: ProcessRequest):
    """Run the complete pipeline: parse -> outline -> concepts -> notes -> retention."""
    import httpx
    import os

    web_url = os.getenv("WEB_URL", "http://localhost:3000")

    async def update_document(document_id: str, status: str, progress: int):
        """Update document status via web API."""
        try:
            async with httpx.AsyncClient() as client:
                await client.put(
                    f"{web_url}/api/documents/{document_id}",
                    json={"status": status, "progress": progress},
                    headers={"X-Worker-Key": os.getenv("WORKER_API_KEY", "")},
                )
        except Exception:
            pass

    try:
        # Stage 1: Parse
        await update_document(req.document_id, "parsing", 10)
        parsed_content = parse_file(req.file_path, req.file_type)
        await update_document(req.document_id, "parsing", 25)

        # Stage 2: Outline
        await update_document(req.document_id, "outline", 30)
        outline = generate_outline(parsed_content, get_provider())
        await update_document(req.document_id, "outline", 40)

        # Stage 3: Concepts
        await update_document(req.document_id, "generating", 45)
        concepts = extract_concepts(parsed_content, outline, get_provider())
        await update_document(req.document_id, "generating", 55)

        # Stage 4: Notes
        await update_document(req.document_id, "generating", 60)
        notes = generate_note_pages(
            concepts, parsed_content, get_provider(),
            req.user_settings or {}
        )
        await update_document(req.document_id, "generating", 80)

        # Stage 5: Retention
        all_notes_text = json.dumps(notes)
        flashcards, quiz = generate_retention_assets(
            all_notes_text, len(concepts.get("concepts", [])), get_provider()
        )
        await update_document(req.document_id, "ready", 100)

    except Exception as e:
        await update_document(req.document_id, "error", 0)


# ========================
# Individual generation endpoints
# ========================

@app.post("/generate/outline")
def api_generate_outline(req: OutlineRequest):
    """Generate a document outline."""
    try:
        result = generate_outline(req.content, get_provider())
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/generate/concepts")
def api_extract_concepts(req: ConceptRequest):
    """Extract concepts from document content."""
    try:
        result = extract_concepts(req.content, req.outline, get_provider())
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/generate/notes")
def api_generate_notes(req: NoteRequest):
    """Generate note pages for a concept."""
    try:
        notes = generate_note_pages(
            {"concepts": [req.concept]},
            req.context,
            get_provider(),
            req.user_settings or {},
        )
        return notes
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/generate/retention")
def api_generate_retention(req: RetentionRequest):
    """Generate flashcards and quiz."""
    try:
        flashcards, quiz = generate_retention_assets(
            req.notes_content, req.concept_count, get_provider()
        )
        return {"flashcards": flashcards, "quiz": quiz}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/generate/tutor")
def api_tutor(req: TutorRequest):
    """Answer a tutor question grounded in the document."""
    provider = get_provider()

    system_prompt = """You are a knowledgeable tutor grounded ONLY in the provided document.
Answer based on the source. Provide simple and advanced explanations. Cite sections.
Format as JSON: {"answer": "...", "simpleExplanation": "...", "advancedExplanation": "...", "sourceRefs": [...], "relatedConcepts": [...]}"""

    user_prompt = f"""Question: {req.question}
Difficulty: {req.difficulty}
Document context:
{req.context[:10000]}

Return ONLY valid JSON."""

    try:
        response = provider.complete(system_prompt, user_prompt, json_mode=True)
        import json as j
        return j.loads(response)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
