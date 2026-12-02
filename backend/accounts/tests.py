from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase


class AccountsApiTests(APITestCase):
    """Tests for registration, login, profile, and logout APIs."""

    def setUp(self):
        # This user exists before some tests run.
        self.existing_user = User.objects.create_user(
            username="existinguser",
            email="existing@example.com",
            password="StrongPassword123",
        )

    def test_register_valid_user(self):
        data = {
            "username": "safwan",
            "email": "safwan@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["user"]["username"], "safwan")
        self.assertNotIn("password", response.data["user"])
        self.assertTrue(User.objects.filter(username="safwan").exists())

    def test_register_existing_username(self):
        data = {
            "username": "existinguser",
            "email": "new@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_register_existing_email(self):
        data = {
            "username": "newuser",
            "email": "existing@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_register_mismatched_passwords(self):
        data = {
            "username": "safwan",
            "email": "safwan@example.com",
            "password": "StrongPassword123",
            "confirm_password": "DifferentPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("confirm_password", response.data)

    def test_register_weak_password(self):
        data = {
            "username": "safwan",
            "email": "safwan@example.com",
            "password": "123",
            "confirm_password": "123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)

    def test_register_missing_required_fields(self):
        response = self.client.post("/api/accounts/register/", {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ["username", "email", "password", "confirm_password"]:
            self.assertIn(field, response.data)
        self.assertFalse(User.objects.filter(username="safwan").exists())

    def test_register_invalid_email(self):
        data = {
            "username": "safwan",
            "email": "not-an-email",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)
        self.assertFalse(User.objects.filter(username="safwan").exists())

    def test_register_hashes_password(self):
        data = {
            "username": "safwan",
            "email": "safwan@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="safwan")
        self.assertNotEqual(user.password, "StrongPassword123")
        self.assertTrue(user.check_password("StrongPassword123"))

    def test_register_response_structure(self):
        data = {
            "username": "safwan",
            "email": "safwan@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }
        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["message"], "Account created successfully.")
        self.assertIn("user", response.data)
        self.assertIn("id", response.data["user"])
        self.assertEqual(response.data["user"]["username"], "safwan")
        self.assertEqual(response.data["user"]["email"], "safwan@example.com")
        self.assertNotIn("password", response.data["user"])
        self.assertNotIn("confirm_password", response.data["user"])
        self.assertNotIn("token", response.data)

    def test_register_is_anonymous(self):
        self.client.credentials()
        data = {
            "username": "anonymoussignup",
            "email": "anonymoussignup@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        }

        response = self.client.post("/api/accounts/register/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username="anonymoussignup").exists())

    def test_login_valid_credentials(self):
        data = {"username": "existinguser", "password": "StrongPassword123"}
        response = self.client.post("/api/accounts/login/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("token", response.data)
        self.assertEqual(response.data["user"]["username"], "existinguser")

    def test_login_incorrect_credentials(self):
        data = {"username": "existinguser", "password": "WrongPassword123"}
        response = self.client.post("/api/accounts/login/", data, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data["error"], "Invalid username or password.")

    def test_login_missing_fields(self):
        response = self.client.post("/api/accounts/login/", {"username": ""}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)

    def test_profile_without_token(self):
        response = self.client.get("/api/accounts/profile/")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_with_valid_token(self):
        token = Token.objects.create(user=self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token.key)

        response = self.client.get("/api/accounts/profile/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "existinguser")
        self.assertEqual(response.data["id"], self.existing_user.id)

    def test_profile_returns_authenticated_user_only(self):
        other_user = User.objects.create_user(
            username="otheruser",
            email="other@example.com",
            password="StrongPassword123",
        )
        token = Token.objects.create(user=self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token.key)

        response = self.client.get("/api/accounts/profile/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.existing_user.id)
        self.assertNotEqual(response.data["id"], other_user.id)

    def test_logout_with_valid_token(self):
        token = Token.objects.create(user=self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token.key)

        response = self.client.post("/api/accounts/logout/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Token.objects.filter(key=token.key).exists())

    def test_old_token_rejected_after_logout(self):
        token = Token.objects.create(user=self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token.key)
        self.client.post("/api/accounts/logout/")

        # Try using the old token again.
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token.key)
        response = self.client.get("/api/accounts/profile/")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
