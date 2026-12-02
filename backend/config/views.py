from django.http import JsonResponse


def health_check(request):
    """Simple endpoint to confirm the backend is running.

    React can call this endpoint and show whether the connection works.
    """
    return JsonResponse(
        {
            "status": "success",
            "message": "CareerMind AI backend is running",
        }
    )
