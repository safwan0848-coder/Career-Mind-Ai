from django.urls import path

from . import views

# A name lets us write {% url 'home' %} in templates instead of hard-coding "/".
urlpatterns = [
    path("", views.home, name="home"),
    path("dashboard/", views.dashboard, name="dashboard"),
]
