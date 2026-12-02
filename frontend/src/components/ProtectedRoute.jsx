import { Navigate } from "react-router-dom";

function ProtectedRoute({ user, isLoadingAuth, children }) {
  // While we are checking the saved token, show a simple loading message.
  if (isLoadingAuth) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-slate-600">Checking your login...</p>
      </div>
    );
  }

  // If there is no user, send them to the login page.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
