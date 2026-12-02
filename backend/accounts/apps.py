from django.apps import AppConfig


class AccountsConfig(AppConfig):
    """Configuration for the accounts app.

    We create this app now, but we will add real authentication in a later phase.
    """

    default_auto_field = "django.db.models.BigAutoField"
    name = "accounts"
