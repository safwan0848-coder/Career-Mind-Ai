"""Top-level URL configuration for CareerMind AI backend."""

from django.contrib import admin
from django.urls import include, path

from .views import health_check

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/accounts/", include("accounts.urls")),
    path("api/resumes/", include("resumes.urls")),
]
