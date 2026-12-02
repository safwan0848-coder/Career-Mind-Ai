import { Link } from "react-router-dom";
import BackendStatus from "../components/BackendStatus";

function HomePage() {
  return (
    <div>
      {/* Hero section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              AI-powered career guidance
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Understand your resume. <span className="text-emerald-600">Grow your career.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
              CareerMind AI helps you compare your resume with job descriptions,
              find skill gaps, and get clear career guidance. This Phase 1 version
              sets up the foundation for the full application.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/dashboard"
                className="rounded-md bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Get Started
              </Link>
              <a
                href="#features"
                className="rounded-md border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Learn More
              </a>
            </div>

            <div className="mt-8 max-w-md">
              <BackendStatus />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">What CareerMind AI will do</h2>
            <ul className="mt-4 space-y-4 text-sm text-slate-600">
              <li className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <span className="font-medium text-slate-900">Resume analysis:</span> Review your resume against a job description.
              </li>
              <li className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <span className="font-medium text-slate-900">Skill gap insights:</span> See which skills you already have and which ones to improve.
              </li>
              <li className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <span className="font-medium text-slate-900">Career chatbot:</span> Ask career questions with AI-powered guidance in a later phase.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Simple feature section */}
      <section id="features" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-slate-900">Simple. Clear. Helpful.</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
            The goal is to make career planning easier by turning resume and job information into useful advice.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="font-semibold text-slate-900">Upload Resume</h3>
              <p className="mt-2 text-sm text-slate-600">Resume upload will be added in a future phase.</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="font-semibold text-slate-900">Match Jobs</h3>
              <p className="mt-2 text-sm text-slate-600">Job matching and skill comparison will come later.</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="font-semibold text-slate-900">Get Guidance</h3>
              <p className="mt-2 text-sm text-slate-600">Personalized recommendations will be powered by AI in later phases.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
