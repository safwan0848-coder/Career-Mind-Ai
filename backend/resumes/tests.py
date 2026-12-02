import io
import os
import shutil
import tempfile

import pymupdf
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from docx import Document
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Resume


# Create a temporary folder for test file uploads so we don't touch real media.
TEMP_MEDIA_ROOT = tempfile.mkdtemp()


def make_pdf_file(text="Hello from PDF resume", pages=1):
    """Create a simple PDF file in memory for testing."""
    pdf = pymupdf.open()
    for page_index in range(pages):
        page = pdf.new_page()
        page.insert_text((72, 72), f"{text} - page {page_index + 1}")
    file_bytes = pdf.tobytes()
    pdf.close()
    return SimpleUploadedFile("resume.pdf", file_bytes, content_type="application/pdf")


def make_docx_file(text="Hello from DOCX resume"):
    """Create a simple DOCX file in memory for testing."""
    buffer = io.BytesIO()
    document = Document()
    document.add_paragraph(text)
    document.save(buffer)
    buffer.seek(0)
    return SimpleUploadedFile(
        "resume.docx",
        buffer.read(),
        content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


@override_settings(MEDIA_ROOT=TEMP_MEDIA_ROOT)
class ResumeApiTests(APITestCase):
    """Tests for resume upload, list, detail, delete, and security."""

    @classmethod
    def tearDownClass(cls):
        # Clean up temporary test upload folder.
        shutil.rmtree(TEMP_MEDIA_ROOT, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        self.user_a = User.objects.create_user(
            username="usera", email="a@example.com", password="StrongPassword123"
        )
        self.user_b = User.objects.create_user(
            username="userb", email="b@example.com", password="StrongPassword123"
        )
        self.token_a = Token.objects.create(user=self.user_a)
        self.token_b = Token.objects.create(user=self.user_b)

    def auth_as(self, token):
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token.key)

    # -------------------- Authentication --------------------
    def test_anonymous_upload_rejected(self):
        response = self.client.post("/api/resumes/", {"file": make_pdf_file()}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_anonymous_list_rejected(self):
        response = self.client.get("/api/resumes/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_anonymous_detail_rejected(self):
        response = self.client.get("/api/resumes/1/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_anonymous_delete_rejected(self):
        response = self.client.delete("/api/resumes/1/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # -------------------- File upload --------------------
    def test_upload_valid_pdf(self):
        self.auth_as(self.token_a)
        response = self.client.post("/api/resumes/", {"file": make_pdf_file("My PDF skills")}, format="multipart")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["resume"]["status"], "processed")
        self.assertIn("My PDF skills", response.data["resume"]["extracted_text"])
        self.assertTrue(Resume.objects.filter(user=self.user_a).exists())

    def test_upload_valid_docx(self):
        self.auth_as(self.token_a)
        response = self.client.post("/api/resumes/", {"file": make_docx_file("My DOCX skills")}, format="multipart")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["resume"]["file_type"], "docx")
        self.assertIn("My DOCX skills", response.data["resume"]["extracted_text"])

    def test_upload_unsupported_extension(self):
        self.auth_as(self.token_a)
        bad_file = SimpleUploadedFile("resume.txt", b"hello", content_type="text/plain")
        response = self.client.post("/api/resumes/", {"file": bad_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_invalid_content_with_pdf_extension(self):
        self.auth_as(self.token_a)
        bad_file = SimpleUploadedFile("resume.pdf", b"not a real pdf", content_type="application/pdf")
        response = self.client.post("/api/resumes/", {"file": bad_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_invalid_content_with_docx_extension(self):
        self.auth_as(self.token_a)
        bad_file = SimpleUploadedFile("resume.docx", b"not a real docx", content_type="application/octet-stream")
        response = self.client.post("/api/resumes/", {"file": bad_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_empty_file(self):
        self.auth_as(self.token_a)
        empty_file = SimpleUploadedFile("resume.pdf", b"", content_type="application/pdf")
        response = self.client.post("/api/resumes/", {"file": empty_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_oversized_file(self):
        self.auth_as(self.token_a)
        big_content = b"%PDF-1.4\n" + (b"a" * (5 * 1024 * 1024 + 1))
        big_file = SimpleUploadedFile("resume.pdf", big_content, content_type="application/pdf")
        response = self.client.post("/api/resumes/", {"file": big_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_corrupt_pdf(self):
        self.auth_as(self.token_a)
        # Starts like a PDF but contains broken content that should fail parsing.
        corrupt_file = SimpleUploadedFile(
            "resume.pdf",
            b"%PDF-1.4\n%" + os.urandom(256),
            content_type="application/pdf",
        )
        response = self.client.post("/api/resumes/", {"file": corrupt_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_corrupt_docx(self):
        self.auth_as(self.token_a)
        corrupt_file = SimpleUploadedFile("resume.docx", b"PK\x03\x04corrupt", content_type="application/octet-stream")
        response = self.client.post("/api/resumes/", {"file": corrupt_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_upload_missing_file_field(self):
        self.auth_as(self.token_a)
        response = self.client.post("/api/resumes/", {}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_multiple_uploads(self):
        self.auth_as(self.token_a)
        r1 = self.client.post("/api/resumes/", {"file": make_pdf_file("One")}, format="multipart")
        r2 = self.client.post("/api/resumes/", {"file": make_docx_file("Two")}, format="multipart")
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Resume.objects.filter(user=self.user_a).count(), 2)

    def test_database_persistence(self):
        self.auth_as(self.token_a)
        self.client.post("/api/resumes/", {"file": make_pdf_file("Persist me")}, format="multipart")
        resume = Resume.objects.get(user=self.user_a)
        self.assertEqual(resume.file_type, "pdf")
        self.assertIn("Persist me", resume.extracted_text)

    # -------------------- Text extraction --------------------
    def test_correct_pdf_extraction(self):
        self.auth_as(self.token_a)
        response = self.client.post("/api/resumes/", {"file": make_pdf_file("Python Django React")}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("Python Django React", response.data["resume"]["extracted_text"])

    def test_correct_docx_extraction(self):
        self.auth_as(self.token_a)
        response = self.client.post("/api/resumes/", {"file": make_docx_file("Python Django React")}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("Python Django React", response.data["resume"]["extracted_text"])

    def test_multipage_pdf(self):
        self.auth_as(self.token_a)
        response = self.client.post("/api/resumes/", {"file": make_pdf_file("Page text", pages=3)}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        text = response.data["resume"]["extracted_text"]
        self.assertIn("page 1", text)
        self.assertIn("page 3", text)

    def test_empty_document(self):
        self.auth_as(self.token_a)
        # Create a PDF with no text
        pdf = pymupdf.open()
        pdf.new_page()
        file_bytes = pdf.tobytes()
        pdf.close()
        empty_pdf = SimpleUploadedFile("empty.pdf", file_bytes, content_type="application/pdf")
        response = self.client.post("/api/resumes/", {"file": empty_pdf}, format="multipart")
        # Empty but valid PDF should still be accepted with empty extracted text
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["resume"]["extracted_text"], "")

    def test_extraction_error_handling(self):
        self.auth_as(self.token_a)
        corrupt_file = SimpleUploadedFile("resume.pdf", b"%PDF-1.4\nbroken", content_type="application/pdf")
        response = self.client.post("/api/resumes/", {"file": corrupt_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Resume.objects.count(), 0)

    # -------------------- Ownership --------------------
    def test_cross_user_list_isolation(self):
        self.auth_as(self.token_a)
        self.client.post("/api/resumes/", {"file": make_pdf_file("A resume")}, format="multipart")
        self.auth_as(self.token_b)
        self.client.post("/api/resumes/", {"file": make_pdf_file("B resume")}, format="multipart")

        self.auth_as(self.token_a)
        response = self.client.get("/api/resumes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_cross_user_detail_denied(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Secret")}, format="multipart")
        resume_id = upload.data["resume"]["id"]

        self.auth_as(self.token_b)
        response = self.client.get(f"/api/resumes/{resume_id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_cross_user_delete_denied(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Secret")}, format="multipart")
        resume_id = upload.data["resume"]["id"]

        self.auth_as(self.token_b)
        response = self.client.delete(f"/api/resumes/{resume_id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Resume.objects.filter(id=resume_id).exists())

    def test_cross_user_file_access_denied(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Secret")}, format="multipart")
        resume_id = upload.data["resume"]["id"]
        resume = Resume.objects.get(id=resume_id)
        file_path = resume.file.name

        # No public file URL should be exposed in API responses
        self.assertNotIn("file", upload.data["resume"])
        self.assertNotIn("http", str(upload.data))

        # Trying to access private media path directly should not work
        response = self.client.get(f"/private_media/{file_path}")
        self.assertIn(response.status_code, [status.HTTP_404_NOT_FOUND, status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    # -------------------- Deletion --------------------
    def test_delete_removes_record(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Delete me")}, format="multipart")
        resume_id = upload.data["resume"]["id"]

        response = self.client.delete(f"/api/resumes/{resume_id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Resume.objects.filter(id=resume_id).exists())

    def test_delete_removes_stored_file(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Delete me")}, format="multipart")
        resume_id = upload.data["resume"]["id"]
        resume = Resume.objects.get(id=resume_id)
        file_path = resume.file.path

        self.client.delete(f"/api/resumes/{resume_id}/")
        self.assertFalse(os.path.exists(file_path))

    def test_delete_missing_file_handled_safely(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Delete me")}, format="multipart")
        resume_id = upload.data["resume"]["id"]
        resume = Resume.objects.get(id=resume_id)
        # Remove the physical file manually to simulate a missing file.
        if os.path.exists(resume.file.path):
            os.remove(resume.file.path)

        response = self.client.delete(f"/api/resumes/{resume_id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Resume.objects.filter(id=resume_id).exists())

    def test_delete_nonexistent_returns_404(self):
        self.auth_as(self.token_a)
        response = self.client.delete("/api/resumes/99999/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # -------------------- API behavior --------------------
    def test_list_does_not_return_full_text(self):
        self.auth_as(self.token_a)
        self.client.post("/api/resumes/", {"file": make_pdf_file("Secret text")}, format="multipart")
        response = self.client.get("/api/resumes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn("extracted_text", response.data[0])

    def test_detail_returns_extracted_text_for_owner(self):
        self.auth_as(self.token_a)
        upload = self.client.post("/api/resumes/", {"file": make_pdf_file("Detail text")}, format="multipart")
        resume_id = upload.data["resume"]["id"]
        response = self.client.get(f"/api/resumes/{resume_id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("extracted_text", response.data)

    def test_invalid_id_format(self):
        self.auth_as(self.token_a)
        response = self.client.get("/api/resumes/abc/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
