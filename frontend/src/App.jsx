import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ResumePage from "./pages/ResumePage";
import { getToken, getUserProfile, logoutUser, removeToken } from "./services/authService";

function App() {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // When the app loads, check if a token is saved.
  // If it is, ask the backend who the user is.
  useEffect(() => {
    async function loadUser() {
      const token = getToken();

      if (!token) {
        setIsLoadingAuth(false);
        return;
      }

      try {
        const profile = await getUserProfile();
        setUser(profile);
      } catch (error) {
        // If the token is invalid or expired, clear it.
        removeToken();
        setUser(null);
      } finally {
        setIsLoadingAuth(false);
      }
    }

    loadUser();
  }, []);

  function handleLogin(userData) {
    setUser(userData);
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch (error) {
      // Even if the API call fails, clear local login state.
    } finally {
      removeToken();
      setUser(null);
    }
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <Navbar user={user} onLogout={handleLogout} />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />

            <Route
              path="/login"
              element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />}
            />

            <Route
              path="/register"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <RegisterPage onLogin={handleLogin} />
                )
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute user={user} isLoadingAuth={isLoadingAuth}>
                  <DashboardPage user={user} onLogout={handleLogout} />
                </ProtectedRoute>
              }
            />

            <Route
              path="/resumes"
              element={
                <ProtectedRoute user={user} isLoadingAuth={isLoadingAuth}>
                  <ResumePage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
