import { getToken } from "./authService";

// Helper to build auth headers. Do NOT set Content-Type for FormData uploads.
function getAuthHeaders() {
  const token = getToken();
  const headers = {};
  if (token) {
    headers["Authorization"] = "Token " + token;
  }
  return headers;
}

async function handleResponse(response) {
  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }
  if (!response.ok) {
    throw data;
  }
  return data;
}

export async function getResumes() {
  const response = await fetch("/api/resumes/", {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function uploadResume(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/resumes/", {
    method: "POST",
    headers: getAuthHeaders(), // No Content-Type here; browser sets multipart boundary
    body: formData,
  });
  return handleResponse(response);
}

export async function getResumeDetail(id) {
  const response = await fetch(`/api/resumes/${id}/`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function deleteResume(id) {
  const response = await fetch(`/api/resumes/${id}/`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}
