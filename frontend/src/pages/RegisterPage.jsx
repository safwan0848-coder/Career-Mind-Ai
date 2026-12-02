import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser, registerUser, saveToken } from "../services/authService";

// Turn any thrown value into errors the form can display safely.
function normalizeRegistrationError(errorData) {
  if (errorData instanceof Error) {
    return {
      general: "Unable to connect to the server. Please check your connection and try again.",
    };
  }

  if (errorData && typeof errorData === "object" && !Array.isArray(errorData)) {
    const normalized = {};
    const fieldNames = ["username", "email", "password", "confirm_password"];

    fieldNames.forEach((fieldName) => {
      if (errorData[fieldName]) {
        normalized[fieldName] = errorData[fieldName];
      }
    });

    const generalMessage =
      errorData.general || errorData.non_field_errors || errorData.detail || errorData.error;
    if (generalMessage) {
      normalized.general = Array.isArray(generalMessage)
        ? generalMessage.join(" ")
        : String(generalMessage);
    }

    if (Object.keys(normalized).length > 0) {
      return normalized;
    }
  }

  return { general: "Registration failed. Please try again." };
}

function RegisterPage({ onLogin = () => {} }) {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  function getErrorMessage(fieldName) {
    const error = errors[fieldName];
    if (!error) {
      return "";
    }
    if (Array.isArray(error)) {
      return error.join(" ");
    }
    return error;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // Guard against a second submit while the first one is still running.
    if (isSubmitting) return;

    setErrors({});

    // Simple frontend check before calling the API.
    if (
      !formData.username ||
      !formData.email ||
      !formData.password ||
      !formData.confirm_password
    ) {
      setErrors({ general: "Please fill in all fields." });
      return;
    }

    if (formData.password !== formData.confirm_password) {
      setErrors({ confirm_password: "Passwords do not match." });
      return;
    }

    setIsSubmitting(true);

    try {
      await registerUser(formData);

      // Use the existing login flow so the new account is signed in immediately.
      try {
        const loginData = await loginUser({
          username: formData.username,
          password: formData.password,
        });
        saveToken(loginData.token);
        onLogin(loginData.user);
        navigate("/dashboard", { replace: true });
      } catch (loginError) {
        // The account exists, but auto-login failed. Send the user to Login.
        navigate("/login", {
          replace: true,
          state: { message: "Account created successfully. Please log in." },
        });
      }
    } catch (errorData) {
      setErrors(normalizeRegistrationError(errorData));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-2 text-sm text-slate-600">
          Register to start using CareerMind AI.
        </p>

        {errors.general && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errors.general}
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              value={formData.username}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            {getErrorMessage("username") && (
              <p className="mt-1 text-sm text-red-600">{getErrorMessage("username")}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            {getErrorMessage("email") && (
              <p className="mt-1 text-sm text-red-600">{getErrorMessage("email")}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            {getErrorMessage("password") && (
              <p className="mt-1 text-sm text-red-600">{getErrorMessage("password")}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="confirm_password">
              Confirm Password
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              value={formData.confirm_password}
              onChange={handleChange}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            {getErrorMessage("confirm_password") && (
              <p className="mt-1 text-sm text-red-600">{getErrorMessage("confirm_password")}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {isSubmitting ? "Creating account..." : "Register"}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-emerald-700 hover:text-emerald-800">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;
