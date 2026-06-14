"""Document parsing pipeline.

Handles: PDF, EPUB, MOBI, DOC, DOCX, PPT, PPTX, TXT, MD
"""

import os
from pathlib import Path
from typing import Optional


def parse_file(file_path: str, file_type: str) -> str:
    """Parse a file and return normalized text content.

    Args:
        file_path: Absolute path to the file
        file_type: File extension without dot (pdf, epub, docx, etc.)

    Returns:
        Extracted and normalized text content
    """
    file_type = file_type.lower().strip(".")

    parsers = {
        "pdf": _parse_pdf,
        "epub": _parse_epub,
        "mobi": _parse_txt,  # MOBI is complex, fall back to basic
        "doc": _parse_docx,
        "docx": _parse_docx,
        "ppt": _parse_pptx,
        "pptx": _parse_pptx,
        "txt": _parse_txt,
        "md": _parse_markdown,
        "markdown": _parse_markdown,
    }

    parser = parsers.get(file_type)
    if not parser:
        raise ValueError(f"Unsupported file type: {file_type}")

    return parser(file_path)


def _parse_pdf(file_path: str) -> str:
    """Parse PDF using PyMuPDF (fitz)."""
    import fitz  # PyMuPDF

    doc = fitz.open(file_path)
    parts = []

    for page_num, page in enumerate(doc, 1):
        text = page.get_text()
        if text.strip():
            parts.append(f"[Page {page_num}]\n{text}")

    doc.close()
    return "\n\n".join(parts)


def _parse_epub(file_path: str) -> str:
    """Parse EPUB using ebooklib."""
    from ebooklib import epub
    from bs4 import BeautifulSoup

    book = epub.read_epub(file_path)
    parts = []

    for item in book.get_items():
        if item.get_type() == 9:  # ITEM_DOCUMENT
            soup = BeautifulSoup(item.get_content(), "html.parser")
            text = soup.get_text(separator="\n", strip=True)
            if text.strip():
                parts.append(text)

    return "\n\n".join(parts)


def _parse_docx(file_path: str) -> str:
    """Parse DOCX using python-docx."""
    from docx import Document

    doc = Document(file_path)
    parts = []

    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            continue

        # Detect heading style
        if para.style.name.startswith("Heading"):
            level = para.style.name.replace("Heading ", "")
            prefix = "#" * int(level)
            parts.append(f"{prefix} {text}")
        else:
            parts.append(text)

    # Also extract tables
    for table in doc.tables:
        table_text = []
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells]
            table_text.append(" | ".join(cells))
        parts.append("\n" + "\n".join(table_text) + "\n")

    return "\n\n".join(parts)


def _parse_pptx(file_path: str) -> str:
    """Parse PPTX using python-pptx."""
    from pptx import Presentation

    prs = Presentation(file_path)
    parts = []

    for slide_num, slide in enumerate(prs.slides, 1):
        slide_parts = [f"[Slide {slide_num}]"]

        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    text = para.text.strip()
                    if text:
                        slide_parts.append(text)

            if shape.has_table:
                table = shape.table
                for row in table.rows:
                    cells = [cell.text.strip() for cell in row.cells]
                    slide_parts.append(" | ".join(cells))

        if len(slide_parts) > 1:  # More than just the slide number
            parts.append("\n".join(slide_parts))

    return "\n\n".join(parts)


def _parse_txt(file_path: str) -> str:
    """Parse plain text or MOBI (basic)."""
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        return f.read()


def _parse_markdown(file_path: str) -> str:
    """Parse Markdown - passes through normalized."""
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        return f.read()
