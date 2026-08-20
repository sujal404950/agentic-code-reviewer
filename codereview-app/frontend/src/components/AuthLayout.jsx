export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-accent to-accent2 flex items-center justify-center font-bold text-panel2">
            ⌁
          </div>
          <span className="text-lg font-semibold tracking-tight">Code Review Agent</span>
        </div>

        <div className="bg-panel/80 backdrop-blur border border-white/5 rounded-2xl p-8 shadow-2xl shadow-black/40">
          <h1 className="text-2xl font-bold mb-1">{title}</h1>
          {subtitle && <p className="text-sm text-slate-400 mb-6">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {message}
    </div>
  );
}

export function FormSuccess({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
      {message}
    </div>
  );
}

export function Field({ label, ...props }) {
  return (
    <label className="block mb-4">
      <span className="block text-sm text-slate-300 mb-1.5">{label}</span>
      <input
        {...props}
        className="w-full rounded-lg bg-panel2 border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent placeholder:text-slate-500"
      />
    </label>
  );
}

export function SubmitButton({ children, loading, ...props }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className="w-full rounded-lg bg-gradient-to-r from-accent to-accent2 py-2.5 text-sm font-semibold text-panel2 transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}
