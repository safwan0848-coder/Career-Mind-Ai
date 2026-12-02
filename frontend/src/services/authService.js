// This file contains authentication API calls.
// We keep them in one place so components stay simple.

const TOKEN_KEY = "careermind_token";

// Save or remove the token in localStorage.
// localStorage is easy for learning, but in real production apps a successful
// XSS attack could expose tokens stored here.
export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Build headers for API requests. If a token exists, include it.
function getAuthHeaders(includeJson = false) {
  const headers = {};

  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }

  const token = getToken();
  if (token) {
    headers["Authorization"] = "Token " + token;
  }

  return headers;
}

// Helper to read JSON safely and return useful errors.
async function handleResponse(response) {
  let data = {};

  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok) {
    // Pass backend error data to the calling component.
    throw data;
  }

  return data;
}

export async function registerUser(formData) {
  const response = await fetch("/api/accounts/register/", {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(formData),
  });

  return handleResponse(response);
}

export async function loginUser(formData) {
  const response = await fetch("/api/accounts/login/", {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(formData),
  });

  return handleResponse(response);
}

export async function getUserProfile() {
  const response = await fetch("/api/accounts/profile/", {
    method: "GET",
    headers: getAuthHeaders(false),
  });

  return handleResponse(response);
}

export async function logoutUser() {
  const response = await fetch("/api/accounts/logout/", {
    method: "POST",
    headers: getAuthHeaders(false),
  });

  return handleResponse(response);
}
