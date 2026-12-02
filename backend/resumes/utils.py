import os

import pymupdf
from django.core.exceptions import ValidationError
from docx import Document


ALLOWED_EXTENSIONS = {".pdf", ".docx"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


def get_file_extension(filename):
    """Return the lowercase file extension, like '.pdf'."""
    return os.path.splitext(filename)[1].lower()


def validate_resume_file(uploaded_file):
    """Check that the uploaded file is a safe, supported PDF or DOCX."""
    if not uploaded_file:
        raise ValidationError("No file was uploaded.")

    filename = uploaded_file.name or ""
    extension = get_file_extension(filename)

    # 1) Extension check
    if extension not in ALLOWED_EXTENSIONS:
        raise ValidationError("Only PDF and DOCX files are allowed.")

    # 2) Empty file check
    if uploaded_file.size == 0:
        raise ValidationError("The uploaded file is empty.")

    # 3) File size check
    if uploaded_file.size > MAX_FILE_SIZE:
        raise ValidationError("File size must be 5 MB or less.")

    # Read the first bytes for signature checks.
    uploaded_file.seek(0)
    header = uploaded_file.read(8)
    uploaded_file.seek(0)

    # 4) Actual file signature / structure check
    if extension == ".pdf":
        if not header.startswith(b"%PDF-"):
            raise ValidationError("The file is not a valid PDF document.")
    elif extension == ".docx":
        # DOCX files are ZIP packages and usually start with PK.
        if not header.startswith(b"PK"):
            raise ValidationError("The file is not a valid DOCX document.")

    # 5) MIME type as an additional check (not the only check)
    content_type = (getattr(uploaded_file, "content_type", "") or "").lower()
    allowed_mime_types = {
        ".pdf": ["application/pdf"],
        ".docx": [
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/octet-stream",
            "application/zip",
        ],
    }
    if content_type and content_type not in allowed_mime_types[extension]:
        raise ValidationError("The file type does not match the file content.")

    return extension


def extract_text_from_pdf(uploaded_file):
    """Extract text from all readable pages in a PDF."""
    uploaded_file.seek(0)
    file_bytes = uploaded_file.read()
    uploaded_file.seek(0)

    try:
        pdf_document = pymupdf.open(stream=file_bytes, filetype="pdf")
    except Exception:
        raise ValidationError("The PDF file is corrupt or cannot be read.")

    try:
        text_parts = []
        for page in pdf_document:
            page_text = page.get_text("text")
            if page_text:
                text_parts.append(page_text.strip())
        return "\n\n".join(text_parts).strip()
    except Exception:
        raise ValidationError("Could not extract text from the PDF file.")
    finally:
        pdf_document.close()


def extract_text_from_docx(uploaded_file):
    """Extract paragraph text from a DOCX file."""
    uploaded_file.seek(0)

    try:
        document = Document(uploaded_file)
    except Exception:
        uploaded_file.seek(0)
        raise ValidationError("The DOCX file is corrupt or cannot be read.")

    uploaded_file.seek(0)

    try:
        text_parts = []
        for paragraph in document.paragraphs:
            if paragraph.text and paragraph.text.strip():
                text_parts.append(paragraph.text.strip())
        return "\n".join(text_parts).strip()
    except Exception:
        raise ValidationError("Could not extract text from the DOCX file.")


def extract_resume_text(uploaded_file, extension):
    """Choose the right extraction function based on file extension."""
    if extension == ".pdf":
        return extract_text_from_pdf(uploaded_file)
    if extension == ".docx":
        return extract_text_from_docx(uploaded_file)
    raise ValidationError("Unsupported file format.")
