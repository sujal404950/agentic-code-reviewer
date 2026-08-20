# Code Review Agent — Full Stack App

A full-stack app with email/password auth (sign up, login, forgot/reset password)
and an AI code review dashboard powered by Google Gemini.

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** SQLite (via `better-sqlite3`, zero setup required)
- **AI:** Google Gemini (`@google/generative-ai`, model `gemini-2.0-flash`)

## Project structure

```
codereview-app/
  backend/     Express API, SQLite database, Gemini integration
  frontend/    React app (Vite + Tailwind)
```

## 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
- `JWT_SECRET` — any long random string (the .env.example comment shows how to generate one)
- `GEMINI_API_KEY` — get a free key at https://aistudio.google.com/app/apikey
- `PORT` — defaults to 4000
- `FRONTEND_URL` — defaults to http://localhost:5173

Start the server:

```bash
npm run dev
```

The SQLite database file (`data.sqlite`) is created automatically on first run —
no separate database install needed.

## 2. Frontend setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Visit **http://localhost:5173**. API requests are proxied to the backend automatically
(see `vite.config.js`).

## How auth works

- Passwords are hashed with bcrypt before storage.
- On sign up / login, the server returns a JWT (7-day expiry) which the frontend
  stores in `localStorage` and sends as `Authorization: Bearer <token>`.
- **Forgot password:** generates a single-use token valid for 30 minutes, stored in
  the `password_resets` table. Since no email provider is wired up, the API returns
  the reset link directly in the response (`devResetUrl`) and the UI shows it inline
  so you can test the full flow locally. For production, replace this with a real
  email send (see "Adding email delivery" below) and stop returning `devResetUrl`.
- **Reset password:** validates the token + expiry, updates the password hash, and
  marks the token used so it can't be replayed.

## How the AI review works

`POST /api/reviews` (protected route) sends your code to Gemini with a prompt that
asks for a strict JSON response: detected language, a 0–100 quality score, a summary,
a list of risks, and a list of suggestions. The result is parsed, stored in the
`reviews` table, and returned to the dashboard. Your most recent reviews appear in
the sidebar, matching the workspace shown in the screenshot.

## Adding email delivery (optional, for production)

Swap the `devResetUrl` response in `backend/routes/auth.js` for an actual email send,
e.g. with [Resend](https://resend.com), [Nodemailer](https://nodemailer.com/), or
SendGrid. Send `resetUrl` to the user's email instead of returning it in the API
response.

## Notes

- This is a local-dev-ready starter, not a production hardened deployment: for
  production you'd want rate limiting on auth endpoints, HTTPS, an httpOnly cookie
  instead of localStorage for the JWT, and a managed Postgres/MySQL database instead
  of SQLite if you expect concurrent write-heavy traffic.
- Never commit your `.env` file — it contains your Gemini API key and JWT secret.
