from rest_framework import serializers

from .models import Resume


class ResumeListSerializer(serializers.ModelSerializer):
    """Serializer for listing resumes (without full extracted text)."""

    class Meta:
        model = Resume
        fields = [
            "id",
            "title",
            "file_type",
            "file_size",
            "status",
            "created_at",
            "updated_at",
        ]


class ResumeDetailSerializer(serializers.ModelSerializer):
    """Serializer for a single resume, including extracted text."""

    class Meta:
        model = Resume
        fields = [
            "id",
            "title",
            "file_type",
            "file_size",
            "status",
            "extracted_text",
            "created_at",
            "updated_at",
        ]
