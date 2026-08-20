import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { nanoid, customAlphabet } from "nanoid";
import db from "../db.js";

const router = Router();

const userIdAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const genUserId = customAlphabet(userIdAlphabet, 8);

function signToken(user) {
  return jwt.sign(
    { id: user.id, userId: user.user_id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function publicUser(user) {
  return { id: user.id, userId: user.user_id, name: user.name, email: user.email };
}

// ---------- SIGN UP ----------
router.post("/signup", (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Please enter your name." });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const userId = `USR-${genUserId()}`;

  const info = db
    .prepare(
      "INSERT INTO users (user_id, name, email, password_hash) VALUES (?, ?, ?, ?)"
    )
    .run(userId, name.trim(), email.toLowerCase(), passwordHash);

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
  const token = signToken(user);

  res.status(201).json({ token, user: publicUser(user) });
});

// ---------- LOGIN ----------
router.post("/login", (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "Please enter your email and password." });
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Incorrect email or password." });
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// ---------- CURRENT USER ----------
router.get("/me", (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not signed in." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(payload.id);
    if (!user) return res.status(401).json({ error: "Account no longer exists." });
    res.json({ user: publicUser(user) });
  } catch {
    res.status(401).json({ error: "Session expired. Please sign in again." });
  }
});

// ---------- FORGOT PASSWORD ----------
// Generates a reset token valid for 30 minutes. In production, email this
// link to the user instead of returning it directly (see README for wiring
// up an email provider). For local development we return it in the response
// so the flow is testable without an email server.
router.post("/forgot-password", (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: "Please enter your email address." });

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase());

  // Always respond the same way, whether or not the account exists,
  // so we don't leak which emails are registered.
  const genericResponse = {
    message: "If an account exists for that email, a reset link has been generated.",
  };

  if (!user) return res.json(genericResponse);

  const token = nanoid(32);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  db.prepare(
    "INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)"
  ).run(user.id, token, expiresAt);

  const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password?token=${token}`;

  res.json({ ...genericResponse, devResetUrl: resetUrl });
});

// ---------- RESET PASSWORD ----------
router.post("/reset-password", (req, res) => {
  const { token, password } = req.body || {};
  if (!token || !password) {
    return res.status(400).json({ error: "Missing token or new password." });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const reset = db
    .prepare("SELECT * FROM password_resets WHERE token = ? AND used = 0")
    .get(token);

  if (!reset || new Date(reset.expires_at) < new Date()) {
    return res.status(400).json({ error: "This reset link is invalid or has expired." });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    passwordHash,
    reset.user_id
  );
  db.prepare("UPDATE password_resets SET used = 1 WHERE id = ?").run(reset.id);

  res.json({ message: "Password updated. You can now sign in." });
});

export default router;
