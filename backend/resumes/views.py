from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Resume
from .serializers import ResumeDetailSerializer, ResumeListSerializer
from .utils import extract_resume_text, get_file_extension, validate_resume_file


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def resume_list_create(request):
    """List the user's resumes or upload a new resume."""
    if request.method == "GET":
        resumes = Resume.objects.filter(user=request.user)
        serializer = ResumeListSerializer(resumes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # POST: upload a new resume
    uploaded_file = request.FILES.get("file")
    if not uploaded_file:
        return Response(
            {"error": "Please upload a resume file."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Validate the file (extension, size, signature, MIME, etc.).
    try:
        extension = validate_resume_file(uploaded_file)
    except Exception as error:
        message = str(error)
        # Django ValidationError may include brackets; keep message simple.
        if hasattr(error, "messages") and error.messages:
            message = error.messages[0]
        return Response({"error": message}, status=status.HTTP_400_BAD_REQUEST)

    # Extract text before saving. If extraction fails, do not save a processed record.
    try:
        extracted_text = extract_resume_text(uploaded_file, extension)
    except Exception as error:
        message = str(error)
        if hasattr(error, "messages") and error.messages:
            message = error.messages[0]
        return Response({"error": message}, status=status.HTTP_400_BAD_REQUEST)

    # Create the resume record. Use a transaction so DB changes are safe.
    try:
        with transaction.atomic():
            resume = Resume.objects.create(
                user=request.user,
                title=uploaded_file.name,
                file=uploaded_file,
                file_type=extension.replace(".", ""),
                extracted_text=extracted_text,
                file_size=uploaded_file.size,
                status="processed",
            )
    except Exception:
        return Response(
            {"error": "Could not save the resume. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    serializer = ResumeDetailSerializer(resume)
    return Response(
        {
            "message": "Resume uploaded successfully.",
            "resume": serializer.data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def resume_detail(request, resume_id):
    """Get or delete a single resume owned by the current user."""
    # Only look up resumes that belong to this user.
    resume = get_object_or_404(Resume, id=resume_id, user=request.user)

    if request.method == "GET":
        serializer = ResumeDetailSerializer(resume)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # DELETE
    try:
        resume.delete()  # post_delete signal removes the physical file
    except Exception:
        return Response(
            {"error": "Could not delete the resume. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return Response(
        {"message": "Resume deleted successfully."},
        status=status.HTTP_200_OK,
    )
