import BackendStatus from "../components/BackendStatus";

function DashboardPage({ user, onLogout }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Welcome, {user?.username || "User"}
          </h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            This dashboard will show your resume analysis results in future phases.
            You are logged in as <span className="font-medium text-slate-800">{user?.username}</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Logout
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">New Resume Analysis</h2>
              <p className="mt-1 text-sm text-slate-600">
                Upload a resume and compare it with a job description.
              </p>
            </div>
            <button
              type="button"
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              New Resume Analysis
            </button>
          </div>

          <div className="mt-8 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="text-base font-medium text-slate-800">No resume analysis yet</p>
            <p className="mt-2 text-sm text-slate-600">
              When this feature is built, your analysis results will appear here.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Getting started</h2>
            <p className="mt-2 text-sm text-slate-600">
              CareerMind AI will help you understand how well your resume matches a job and what skills to improve.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Connection check</h2>
            <div className="mt-3">
              <BackendStatus />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
