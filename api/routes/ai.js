const express = require("express");
const router = express.Router();

// ─── OpenAI client (only if key provided) ────────────────────────────────────
let openai = null;
if (process.env.OPENAI_API_KEY) {
  const OpenAI = require("openai");
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function validateText(req, res) {
  const { text } = req.body;
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    res.status(400).json({ error: "text field is required and must be non-empty" });
    return null;
  }
  if (text.length > 4000) {
    res.status(400).json({ error: "text too long (max 4000 characters)" });
    return null;
  }
  return text.trim();
}

async function callAI(systemPrompt, userText, fallbackFn) {
  if (!openai) return fallbackFn(userText);
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userText },
    ],
    max_tokens: 300,
    temperature: 0.7,
  });
  return completion.choices[0].message.content.trim();
}

// ─── Summarize ────────────────────────────────────────────────────────────────
router.post("/summarize", async (req, res) => {
  const text = validateText(req, res);
  if (!text) return;
  try {
    const summary = await callAI(
      "You are a concise assistant. Summarize the following message in 1–2 sentences. Be clear and factual.",
      text,
      (t) => {
        const words = t.split(" ").slice(0, 6).join(" ");
        return `Summary: This message discusses "${words}..." and related topics.`;
      }
    );
    res.json({ summary, source: openai ? "ai" : "mock" });
  } catch (err) {
    console.error("Summarize error:", err.message);
    res.status(500).json({ error: "Failed to generate summary" });
  }
});

// ─── Smart Reply ──────────────────────────────────────────────────────────────
router.post("/reply", async (req, res) => {
  const text = validateText(req, res);
  if (!text) return;
  try {
    const replies = [];
    if (openai) {
      const tones = ["professional", "friendly", "brief"];
      const results = await Promise.all(
        tones.map((tone) =>
          callAI(
            `You are a ${tone} communicator. Generate a single ${tone} reply to the following message. Return only the reply text, no labels.`,
            text,
            () => ""
          )
        )
      );
      tones.forEach((tone, i) => {
        if (results[i]) replies.push({ tone, text: results[i] });
      });
    } else {
      replies.push(
        { tone: "professional", text: "Thank you for your message. I'll review this and respond accordingly." },
        { tone: "friendly", text: "Hey! Got your message — I'll get back to you soon 😊" },
        { tone: "brief", text: "Got it. Will follow up shortly." }
      );
    }
    res.json({ replies, source: openai ? "ai" : "mock" });
  } catch (err) {
    console.error("Reply error:", err.message);
    res.status(500).json({ error: "Failed to generate reply" });
  }
});

// ─── Scam Detection ───────────────────────────────────────────────────────────
const SCAM_PATTERNS = [
  /\botp\b/i, /\bpassword\b/i, /\bbank\s*account\b/i, /\bcredit\s*card\b/i,
  /\bwire\s*transfer\b/i, /\burgent\b.*\bmoney\b/i, /\bprize\b.*\bwon\b/i,
  /\bverif(y|ication)\b.*\b(account|card)\b/i, /\bclick\s*here\b/i,
  /\bsend\s*\$?\d+/i, /\bpin\s*number\b/i, /you've\s*been\s*selected/i,
];

router.post("/detect-scam", async (req, res) => {
  const text = validateText(req, res);
  if (!text) return;

  // Quick keyword scan
  const triggeredPatterns = SCAM_PATTERNS.filter((p) => p.test(text));
  const keywordSuspicious = triggeredPatterns.length >= 1;

  let suspicious = keywordSuspicious;
  let confidence = keywordSuspicious ? Math.min(0.4 + triggeredPatterns.length * 0.15, 0.95) : 0.05;
  let reason = keywordSuspicious
    ? `Contains ${triggeredPatterns.length} suspicious pattern(s)`
    : "No suspicious patterns detected";

  if (openai) {
    try {
      const aiResult = await callAI(
        `You are a scam detection AI. Analyze the following message and respond with ONLY a JSON object like: {"suspicious": true/false, "confidence": 0.0-1.0, "reason": "brief explanation"}. No markdown, no extra text.`,
        text,
        () => JSON.stringify({ suspicious, confidence, reason })
      );
      const parsed = JSON.parse(aiResult);
      suspicious = parsed.suspicious;
      confidence = parsed.confidence;
      reason = parsed.reason;
    } catch {
      // fallback to keyword result
    }
  }

  res.json({
    suspicious,
    confidence: Math.round(confidence * 100),
    reason,
    source: openai ? "ai" : "keyword-scan",
  });
});

// ─── Sentiment Analysis (new) ─────────────────────────────────────────────────
router.post("/sentiment", async (req, res) => {
  const text = validateText(req, res);
  if (!text) return;
  try {
    const result = await callAI(
      `Analyze the sentiment of this message. Respond with ONLY JSON: {"sentiment":"positive"|"neutral"|"negative","score":0.0-1.0,"emoji":"relevant emoji"}. No markdown, no extra text.`,
      text,
      (t) => {
        const lower = t.toLowerCase();
        if (/great|thanks|love|awesome|perfect/.test(lower))
          return JSON.stringify({ sentiment: "positive", score: 0.8, emoji: "😊" });
        if (/bad|angry|hate|terrible|wrong/.test(lower))
          return JSON.stringify({ sentiment: "negative", score: 0.8, emoji: "😟" });
        return JSON.stringify({ sentiment: "neutral", score: 0.5, emoji: "😐" });
      }
    );
    const parsed = JSON.parse(result);
    res.json({ ...parsed, source: openai ? "ai" : "mock" });
  } catch (err) {
    res.status(500).json({ error: "Failed to analyze sentiment" });
  }
});

module.exports = router;
