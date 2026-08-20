import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import db from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

function buildPrompt(code) {
  return `You are a senior code reviewer. Review the following code submission.

Respond with ONLY a JSON object (no markdown fences, no commentary) matching this exact shape:
{
  "language": "detected programming language, lowercase",
  "quality_score": integer from 0-100,
  "summary": "1-2 sentence overview of code quality",
  "risks": ["short bullet describing a risk or issue", "..."],
  "suggestions": ["short bullet describing an improvement", "..."]
}

If there are no notable risks, return a single item like "No major issues detected in the submitted snippet."
Keep each bullet under 20 words.

CODE:
"""
${code}
"""`;
}

function safeParseModelJson(text) {
  // Strip markdown fences if the model added them despite instructions.
  const cleaned = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}

// ---------- RUN AI REVIEW ----------
router.post("/", async (req, res) => {
  const { code } = req.body || {};
  if (!code || !code.trim()) {
    return res.status(400).json({ error: "Please paste some code to review." });
  }

  if (!genAI) {
    return res.status(500).json({
      error:
        "Gemini API key is not configured on the server. Add GEMINI_API_KEY to backend/.env.",
    });
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent(buildPrompt(code));
    const text = result.response.text();

    let parsed;
    try {
      parsed = safeParseModelJson(text);
    } catch {
      return res.status(502).json({ error: "AI response could not be parsed. Please try again." });
    }

    const quality_score = Math.max(0, Math.min(100, Number(parsed.quality_score) || 0));
    const language = (parsed.language || "unknown").toLowerCase();
    const summary = parsed.summary || "";
    const risks = Array.isArray(parsed.risks) ? parsed.risks : [];
    const suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];

    const info = db
      .prepare(
        `INSERT INTO reviews (user_id, language, code_snippet, quality_score, summary, risks, suggestions)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.user.id,
        language,
        code,
        quality_score,
        summary,
        JSON.stringify(risks),
        JSON.stringify(suggestions)
      );

    res.status(201).json({
      id: info.lastInsertRowid,
      language,
      quality_score,
      summary,
      risks,
      suggestions,
    });
  } catch (err) {
    console.error("Gemini review error:", err.message);
    res.status(502).json({ error: "The AI review service failed. Please try again shortly." });
  }
});

// ---------- LIST RECENT REVIEWS ----------
router.get("/", (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, language, quality_score, summary, created_at
       FROM reviews WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
    )
    .all(req.user.id);
  res.json({ reviews: rows });
});

// ---------- GET ONE REVIEW ----------
router.get("/:id", (req, res) => {
  const row = db
    .prepare(`SELECT * FROM reviews WHERE id = ? AND user_id = ?`)
    .get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: "Review not found." });
  res.json({
    ...row,
    risks: JSON.parse(row.risks || "[]"),
    suggestions: JSON.parse(row.suggestions || "[]"),
  });
});

export default router;
