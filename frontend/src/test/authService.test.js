import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import {
  getUserProfile,
  loginUser,
  registerUser,
  saveToken,
} from "../services/authService";

const originalFetch = global.fetch;
const mockFetch = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  global.fetch = mockFetch;
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({}) });
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe("authService public endpoints", () => {
  test("registerUser does not send an old token", async () => {
    saveToken("stale-token");
    const payload = {
      username: "newuser",
      email: "newuser@example.com",
      password: "StrongPassword123",
      confirm_password: "StrongPassword123",
    };

    await registerUser(payload);

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe("/api/accounts/register/");
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(options.headers).not.toHaveProperty("Authorization");
    expect(JSON.parse(options.body)).toEqual(payload);
  });

  test("loginUser does not send an old token", async () => {
    saveToken("stale-token");
    const payload = { username: "newuser", password: "StrongPassword123" };

    await loginUser(payload);

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe("/api/accounts/login/");
    expect(options.method).toBe("POST");
    expect(options.headers).not.toHaveProperty("Authorization");
    expect(JSON.parse(options.body)).toEqual(payload);
  });

  test("authenticated endpoints still send the token", async () => {
    saveToken("valid-token");

    await getUserProfile();

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe("/api/accounts/profile/");
    expect(options.headers.Authorization).toBe("Token valid-token");
  });

  test("safe backend detail errors are passed to the caller", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => ({ detail: "Invalid token." }),
    });

    await expect(
      registerUser({ username: "newuser", password: "StrongPassword123" }),
    ).rejects.toEqual({ detail: "Invalid token." });
  });

  test("non-JSON error responses become a safe error", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    });

    await expect(
      registerUser({ username: "newuser", password: "StrongPassword123" }),
    ).rejects.toThrow("The server returned an unexpected response. Please try again.");
  });
});
