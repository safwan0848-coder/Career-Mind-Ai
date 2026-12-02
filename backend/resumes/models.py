import os
import uuid

from django.contrib.auth.models import User
from django.db import models
from django.db.models.signals import post_delete
from django.dispatch import receiver


def resume_upload_path(instance, filename):
    """Create a safe file name so uploaded files do not collide or overwrite."""
    extension = os.path.splitext(filename)[1].lower()
    new_name = uuid.uuid4().hex + extension
    return "resumes/" + new_name


class Resume(models.Model):
    """A resume file uploaded by a user."""

    STATUS_CHOICES = [
        ("processed", "Processed"),
        ("failed", "Failed"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="resumes")
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to=resume_upload_path)
    file_type = models.CharField(max_length=10)
    extracted_text = models.TextField(blank=True)
    file_size = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="processed")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.user.username})"


@receiver(post_delete, sender=Resume)
def delete_resume_file(sender, instance, **kwargs):
    """Delete the physical file when a Resume record is deleted.

    If the file is already missing, ignore the error so the database record
    can still be deleted safely.
    """
    if instance.file and instance.file.name:
        try:
            instance.file.delete(save=False)
        except Exception:
            # The physical file may already be missing; that is safe to ignore.
            pass
