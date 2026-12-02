import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";

describe("ProtectedRoute", () => {
  test("redirects unauthenticated user to login", () => {
    render(
      <MemoryRouter initialEntries={["/resumes"]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/resumes"
            element={
              <ProtectedRoute user={null} isLoadingAuth={false}>
                <div>Resumes Page</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  test("shows protected content for authenticated user", () => {
    render(
      <MemoryRouter initialEntries={["/resumes"]}>
        <Routes>
          <Route
            path="/resumes"
            element={
              <ProtectedRoute user={{ username: "test" }} isLoadingAuth={false}>
                <div>Resumes Page</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Resumes Page")).toBeInTheDocument();
  });
});
