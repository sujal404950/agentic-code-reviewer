import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { extractError } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

const PLACEHOLDER_CODE = `const fetchUser = async (id) => {
  const response = await fetch('/api/user/' + id)
  const data = await response.json()
  return data
}

export default async function handler(req, res) {
  const user = await fetchUser(req.query.id)
  return res.status(200).json(user)
}`;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [code, setCode] = useState(PLACEHOLDER_CODE);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    loadReviews();
  }, []);

  async function loadReviews() {
    try {
      const res = await api.get("/reviews");
      setReviews(res.data.reviews);
    } catch {
      // Non-fatal: sidebar just stays empty.
    }
  }

  async function runReview() {
    setError("");
    setResult(null);
    setRunning(true);
    try {
      const res = await api.post("/reviews", { code });
      setResult(res.data);
      loadReviews();
    } catch (err) {
      setError(extractError(err, "The AI review failed. Please try again."));
    } finally {
      setRunning(false);
    }
  }

  function handleSignOut() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-6xl grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="bg-panel/80 backdrop-blur border border-white/5 rounded-2xl p-6 h-fit">
          <div className="flex items-center gap-3 mb-1">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-accent to-accent2 flex items-center justify-center font-bold text-panel2">
              {user?.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div>
              <p className="text-xs text-slate-400">Signed in as</p>
              <p className="font-semibold">{user?.name}</p>
            </div>
          </div>

          <div className="mt-5 mb-5">
            <p className="text-xs text-slate-400 mb-1">User ID</p>
            <p className="text-sm font-mono font-semibold">{user?.userId}</p>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full rounded-lg bg-panel2 border border-white/10 py-2.5 text-sm font-medium hover:bg-white/5 transition"
          >
            Sign Out
          </button>

          <div className="mt-8">
            <p className="text-sm font-semibold text-slate-300 mb-3">Recent reviews</p>
            {reviews.length === 0 && (
              <p className="text-xs text-slate-500">No reviews yet — run one to see it here.</p>
            )}
            <div className="space-y-3">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="bg-panel2 border border-white/5 rounded-xl px-4 py-3"
                >
                  <p className="text-xs text-accent font-medium">{r.language}</p>
                  <p className="text-sm font-semibold">Review Request</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main workspace */}
        <main className="bg-panel/80 backdrop-blur border border-white/5 rounded-2xl p-6 md:p-8">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm text-slate-400">Code review agent</p>
            <span className="text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-full px-3 py-1">
              Auto-detected: {result?.language || "javascript"}
            </span>
          </div>
          <h1 className="text-2xl font-bold mb-5">Submission workspace</h1>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full h-64 rounded-xl bg-panel2 border border-white/10 p-4 font-mono text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-y"
          />

          <button
            onClick={runReview}
            disabled={running}
            className="mt-5 w-full rounded-xl bg-gradient-to-r from-accent to-accent2 py-3 text-sm font-semibold text-panel2 hover:opacity-90 transition disabled:opacity-50"
          >
            {running ? "Running AI review…" : "Run AI review"}
          </button>

          {error && (
            <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {result && (
            <div className="mt-6 bg-panel2/70 border border-white/5 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold">Quality score</p>
                <p className="text-2xl font-bold text-emerald-400">{result.quality_score}</p>
              </div>
              <p className="text-sm text-slate-300 mb-5">{result.summary}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="font-semibold text-sm mb-2">Risks</p>
                  <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                    {result.risks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-sm mb-2">Suggestions</p>
                  <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                    {result.suggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
