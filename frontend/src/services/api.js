// This file keeps API calls in one place.
// The frontend calls "/api/..." and Vite forwards it to Django in development.

export async function getHealthStatus() {
  const response = await fetch("/api/health/");

  // If the server returns an error status, we treat it as a failed connection.
  if (!response.ok) {
    throw new Error("Backend request failed");
  }

  const data = await response.json();
  return data;
}
