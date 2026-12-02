from django.urls import path

from . import views

urlpatterns = [
    path("", views.resume_list_create, name="resume-list-create"),
    path("<int:resume_id>/", views.resume_detail, name="resume-detail"),
]
