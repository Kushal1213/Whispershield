const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    name: "WhisperShield AI API",
    version: "2.0.0",
    status: "running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    ai: process.env.OPENAI_API_KEY ? "connected" : "mock",
  });
});

module.exports = router;
