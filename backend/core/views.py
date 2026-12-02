from django.shortcuts import render


def home(request):
    """Show the landing page."""
    return render(request, "core/home.html")


def dashboard(request):
    """Show the dashboard page.

    In this phase we pass simple placeholder values. Later, these values will
    come from real resume analysis data stored in the database.
    """
    context = {
        "analysis_count": 0,
    }
    return render(request, "core/dashboard.html", context)
