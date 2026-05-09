// WhisperShield — Background Service Worker
const API_BASE = "http://localhost:5000/api";

chrome.runtime.onInstalled.addListener(() => {
  // Set default settings
  chrome.storage.sync.set({
    blurEnabled: true,
    apiBase: API_BASE,
    scamAlertsEnabled: true,
    autoScan: true,
  });
  console.log("WhisperShield installed ✅");
});

// Relay API calls from content/popup script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "API_CALL") {
    fetch(`${API_BASE}/${msg.endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(msg.payload),
    })
      .then((r) => r.json())
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep channel open for async
  }
});
