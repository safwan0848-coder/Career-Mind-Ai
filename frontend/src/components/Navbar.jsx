import { Link, NavLink, useNavigate } from "react-router-dom";

function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  // This function decides the style for navigation links.
  function getLinkClass(isActive) {
    const baseClass = "rounded-md px-3 py-2 text-sm font-medium transition";

    if (isActive) {
      return baseClass + " bg-emerald-50 text-emerald-700";
    }

    return baseClass + " text-slate-600 hover:bg-slate-100 hover:text-slate-900";
  }

  async function handleLogoutClick() {
    await onLogout();
    navigate("/");
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link to="/" className="text-xl font-bold text-slate-900">
          <span className="text-emerald-600">CareerMind</span> AI
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <NavLink to="/" end className={({ isActive }) => getLinkClass(isActive)}>
            Home
          </NavLink>

          {user ? (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => getLinkClass(isActive)}
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/resumes"
                className={({ isActive }) => getLinkClass(isActive)}
              >
                Resumes
              </NavLink>
              <button
                type="button"
                onClick={handleLogoutClick}
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) => getLinkClass(isActive)}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) => getLinkClass(isActive)}
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
