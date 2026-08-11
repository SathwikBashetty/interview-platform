"""
Document Loader — supports PDF, DOCX, and plain text ingestion.
"""
import io
import logging
from pathlib import Path
from typing import Optional
import fitz  # PyMuPDF

logger = logging.getLogger(__name__)


def load_pdf_bytes(pdf_bytes: bytes) -> str:
    """Extract text from PDF bytes using PyMuPDF."""
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        text_parts = []
        for page in doc:
            text_parts.append(page.get_text("text"))
        doc.close()
        return "\n\n".join(text_parts).strip()
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise ValueError(f"Failed to extract text from PDF: {str(e)}")


def load_pdf_file(file_path: str) -> str:
    """Extract text from a PDF file path."""
    with open(file_path, "rb") as f:
        return load_pdf_bytes(f.read())


def load_docx_bytes(docx_bytes: bytes) -> str:
    """Extract text from DOCX bytes."""
    try:
        from docx import Document
        doc = Document(io.BytesIO(docx_bytes))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n\n".join(paragraphs).strip()
    except Exception as e:
        logger.error(f"DOCX extraction failed: {e}")
        raise ValueError(f"Failed to extract text from DOCX: {str(e)}")


def load_text_file(file_path: str) -> str:
    """Load plain text from a file."""
    return Path(file_path).read_text(encoding="utf-8")


def load_file_bytes(file_bytes: bytes, filename: str) -> str:
    """
    Auto-detect file type from filename and extract text.
    Supports: .pdf, .docx, .doc, .txt
    """
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        return load_pdf_bytes(file_bytes)
    elif ext in (".docx", ".doc"):
        return load_docx_bytes(file_bytes)
    elif ext == ".txt":
        return file_bytes.decode("utf-8", errors="replace").strip()
    else:
        # Try plain text as fallback
        try:
            return file_bytes.decode("utf-8", errors="replace").strip()
        except Exception:
            raise ValueError(f"Unsupported file type: {ext}")
