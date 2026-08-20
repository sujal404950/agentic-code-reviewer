import { useState } from "react";
import { Link } from "react-router-dom";
import api, { extractError } from "../api.js";
import AuthLayout, { Field, FormError, FormSuccess, SubmitButton } from "../components/AuthLayout.jsx";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMessage(res.data.message);
      if (res.data.devResetUrl) setDevResetUrl(res.data.devResetUrl);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we'll send you a reset link"
    >
      <form onSubmit={handleSubmit}>
        <FormError message={error} />
        <FormSuccess message={message} />

        {devResetUrl && (
          <div className="mb-4 rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent break-all">
            <p className="mb-1 font-semibold text-slate-300">
              Dev mode — no email service configured, use this link directly:
            </p>
            <Link to={devResetUrl.replace(window.location.origin, "")} className="underline">
              {devResetUrl}
            </Link>
          </div>
        )}

        <Field
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
        <SubmitButton loading={loading}>Send reset link</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Remembered it?{" "}
        <Link to="/login" className="text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
