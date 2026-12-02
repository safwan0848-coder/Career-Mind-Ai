from django.apps import AppConfig


class CoreConfig(AppConfig):
    """Configuration for the core app.

    The core app holds the main pages such as the home page and dashboard.
    """

    default_auto_field = "django.db.models.BigAutoField"
    name = "core"
