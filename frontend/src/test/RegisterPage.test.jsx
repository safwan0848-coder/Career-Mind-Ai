import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { vi } from "vitest";
import RegisterPage from "../pages/RegisterPage";

const mockRegisterUser = vi.fn();
const mockLoginUser = vi.fn();
const mockSaveToken = vi.fn();

vi.mock("../services/authService", () => ({
  registerUser: (...args) => mockRegisterUser(...args),
  loginUser: (...args) => mockLoginUser(...args),
  saveToken: (...args) => mockSaveToken(...args),
}));

const validFormData = {
  username: "newuser",
  email: "newuser@example.com",
  password: "StrongPassword123",
  confirm_password: "StrongPassword123",
};

function fillValidForm() {
  fireEvent.change(screen.getByLabelText("Username"), {
    target: { value: validFormData.username },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: validFormData.email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: validFormData.password },
  });
  fireEvent.change(screen.getByLabelText("Confirm Password"), {
    target: { value: validFormData.confirm_password },
  });
}

function LoginStub() {
  const location = useLocation();
  return <div>Login Page {location.state?.message}</div>;
}

function renderRegisterPage(onLogin = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterPage onLogin={onLogin} />} />
        <Route path="/dashboard" element={<div>Dashboard Page</div>} />
        <Route path="/login" element={<LoginStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoginUser.mockResolvedValue({
      token: "test-token",
      user: { id: 1, username: validFormData.username, email: validFormData.email },
    });
    mockSaveToken.mockImplementation(() => {});
  });

  test("renders the registration form correctly", () => {
    renderRegisterPage();

    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register" })).toBeInTheDocument();
  });

  test("input fields accept values", () => {
    renderRegisterPage();
    fillValidForm();

    expect(screen.getByLabelText("Username")).toHaveValue(validFormData.username);
    expect(screen.getByLabelText("Email")).toHaveValue(validFormData.email);
    expect(screen.getByLabelText("Password")).toHaveValue(validFormData.password);
    expect(screen.getByLabelText("Confirm Password")).toHaveValue(validFormData.confirm_password);
  });

  test("submit handler calls the API with the correct payload", async () => {
    mockRegisterUser.mockResolvedValue({ message: "Account created successfully." });
    renderRegisterPage();
    fillValidForm();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => {
      expect(mockRegisterUser).toHaveBeenCalledWith(validFormData);
    });
  });

  test("shows a loading state while submitting", async () => {
    let resolveRegister;
    mockRegisterUser.mockImplementation(() => new Promise((resolve) => { resolveRegister = resolve; }));
    renderRegisterPage();
    fillValidForm();

    const button = screen.getByRole("button", { name: "Register" });
    fireEvent.click(button);

    expect(await screen.findByRole("button", { name: "Creating account..." })).toBeDisabled();

    resolveRegister({ message: "Account created successfully." });
    await waitFor(() => {
      expect(mockLoginUser).toHaveBeenCalled();
    });
  });

  test("shows validation errors before calling the API", async () => {
    renderRegisterPage();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText("Please fill in all fields.")).toBeInTheDocument();
    expect(mockRegisterUser).not.toHaveBeenCalled();
  });

  test("shows password mismatch validation before calling the API", async () => {
    mockRegisterUser.mockResolvedValue({ message: "ok" });
    renderRegisterPage();

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "newuser" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "newuser@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "StrongPassword123" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "DifferentPassword123" } });
    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(mockRegisterUser).not.toHaveBeenCalled();
  });

  test("shows API validation errors", async () => {
    mockRegisterUser.mockRejectedValue({
      email: ["A user with this email already exists."],
    });
    renderRegisterPage();
    fillValidForm();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(
      await screen.findByText("A user with this email already exists."),
    ).toBeInTheDocument();
  });

  test("shows a useful error when the network request fails", async () => {
    mockRegisterUser.mockRejectedValue(new Error("Failed to fetch"));
    renderRegisterPage();
    fillValidForm();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(
      await screen.findByText(
        "Unable to connect to the server. Please check your connection and try again.",
      ),
    ).toBeInTheDocument();
    expect(mockLoginUser).not.toHaveBeenCalled();
  });

  test("shows safe backend detail errors instead of a generic failure", async () => {
    mockRegisterUser.mockRejectedValue({ detail: "Invalid token." });
    renderRegisterPage();
    fillValidForm();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText("Invalid token.")).toBeInTheDocument();
    expect(screen.queryByText(/Registration failed/)).not.toBeInTheDocument();
  });

  test("auto-login failure does not display a registration failure", async () => {
    mockRegisterUser.mockResolvedValue({ message: "Account created successfully." });
    mockLoginUser.mockRejectedValue(new Error("Auto-login unavailable"));
    renderRegisterPage();

    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(
      await screen.findByText(/Account created successfully. Please log in./),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Registration failed/)).not.toBeInTheDocument();
    expect(mockSaveToken).not.toHaveBeenCalled();
  });

  test("successful registration updates authentication state and enters the app", async () => {
    mockRegisterUser.mockResolvedValue({ message: "Account created successfully." });
    const onLogin = vi.fn();
    renderRegisterPage(onLogin);
    fillValidForm();

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText("Dashboard Page")).toBeInTheDocument();
    expect(mockRegisterUser).toHaveBeenCalledWith(validFormData);
    expect(mockLoginUser).toHaveBeenCalledWith({
      username: validFormData.username,
      password: validFormData.password,
    });
    expect(mockSaveToken).toHaveBeenCalledWith("test-token");
    expect(onLogin).toHaveBeenCalledWith({
      id: 1,
      username: validFormData.username,
      email: validFormData.email,
    });
  });

  test("prevents duplicate submissions", async () => {
    let resolveRegister;
    mockRegisterUser.mockImplementation(() => new Promise((resolve) => { resolveRegister = resolve; }));
    renderRegisterPage();
    fillValidForm();

    const form = screen.getByRole("button", { name: "Register" }).closest("form");
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(mockRegisterUser).toHaveBeenCalledTimes(1);

    resolveRegister({ message: "Account created successfully." });
    await waitFor(() => {
      expect(mockLoginUser).toHaveBeenCalledTimes(1);
    });
  });
});
