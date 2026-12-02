from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for creating a new user account."""

    # We add confirm_password because the ModelSerializer only knows about
    # fields that exist on the User model.
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "confirm_password"]
        extra_kwargs = {
            "password": {"write_only": True},
            "email": {"required": True},
        }

    def validate_username(self, value):
        # Check if the username is already taken.
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        # Check if the email is already used by another account.
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate(self, attrs):
        password = attrs.get("password")
        confirm_password = attrs.get("confirm_password")

        # Make sure both password fields match before creating the user.
        if password != confirm_password:
            raise serializers.ValidationError(
                {"confirm_password": "Password and confirm password do not match."}
            )

        # Use Django's built-in password validators (length, common password, etc.).
        user_for_validation = User(
            username=attrs.get("username"),
            email=attrs.get("email"),
        )
        try:
            validate_password(password, user=user_for_validation)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})

        return attrs

    def create(self, validated_data):
        # Remove confirm_password because User.objects.create_user() does not need it.
        validated_data.pop("confirm_password")

        # create_user() hashes the password before saving it.
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for returning safe user information."""

    class Meta:
        model = User
        fields = ["id", "username", "email"]
