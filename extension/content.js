// ─── WhisperShield Content Script ────────────────────────────────────────────
let blurEnabled = true;
let scamAlertsEnabled = true;
let isInitialized = false;

// Sensitive content patterns
const BLUR_PATTERNS = [
  /\botp\b/i, /\bpassword\b/i, /\bbank\b/i, /\bpin\b/i,
  /\bcredit\s*card\b/i, /\bcvv\b/i, /\bifs?c\b/i, /\baccount\s*number\b/i,
  /\bpasscode\b/i, /\bsecret\b/i,
];

// ─── Init ─────────────────────────────────────────────────────────────────────
function init() {
  if (isInitialized) return;
  isInitialized = true;

  // Load saved settings
  chrome.storage.sync.get(["blurEnabled", "scamAlertsEnabled"], (s) => {
    blurEnabled = s.blurEnabled !== false;
    scamAlertsEnabled = s.scamAlertsEnabled !== false;
  });

  // Start blur loop
  setInterval(blurMessages, 1500);

  // Observe DOM for new messages
  const observer = new MutationObserver(() => blurMessages());
  observer.observe(document.body, { childList: true, subtree: true });

  injectPanel();
}

// ─── Blur Engine ──────────────────────────────────────────────────────────────
function blurMessages() {
  if (!blurEnabled) return;

  // Try multiple selectors for WhatsApp Web
  const selectors = [
    "span.selectable-text.copyable-text",
    "[data-pre-plain-text] span",
    ".message-in span.selectable-text",
    ".message-out span.selectable-text",
  ];

  selectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      const text = el.textContent || "";
      const isSensitive = BLUR_PATTERNS.some((p) => p.test(text));

      if (isSensitive) {
        el.style.filter = "blur(8px)";
        el.style.transition = "filter 0.3s ease";
        el.style.cursor = "pointer";
        el.title = "Sensitive content — click to reveal";

        // Click to reveal temporarily
        el.addEventListener("click", () => {
          const isBlurred = el.style.filter === "blur(8px)";
          el.style.filter = isBlurred ? "none" : "blur(8px)";
        }, { once: false });
      } else {
        el.style.filter = blurEnabled ? "" : "none";
      }
    });
  });
}

// ─── API Helper ───────────────────────────────────────────────────────────────
function callAPI(endpoint, payload) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: "API_CALL", endpoint, payload },
      (response) => {
        if (chrome.runtime.lastError) return reject(chrome.runtime.lastError);
        if (response?.ok) resolve(response.data);
        else reject(new Error(response?.error || "API error"));
      }
    );
  });
}

// ─── Extract visible conversation text ───────────────────────────────────────
function getConversationText(limit = 10) {
  const selectors = [
    "span.selectable-text.copyable-text",
    "[data-pre-plain-text] span",
  ];
  const texts = [];
  for (const sel of selectors) {
    document.querySelectorAll(sel).forEach((el) => {
      const t = el.textContent?.trim();
      if (t && t.length > 2) texts.push(t);
    });
    if (texts.length) break;
  }
  return texts.slice(-limit).join("\n");
}

// ─── Panel ────────────────────────────────────────────────────────────────────
function injectPanel() {
  if (document.getElementById("ws-panel")) return;

  const panel = document.createElement("div");
  panel.id = "ws-panel";
  panel.innerHTML = `
    <div id="ws-header">
      <span id="ws-title">◈ WhisperShield</span>
      <button id="ws-close">✕</button>
    </div>
    <div id="ws-body">
      <div id="ws-content">
        <div class="ws-empty">Run a command from the extension popup.</div>
      </div>
      <div id="ws-loading" class="hidden">
        <div class="ws-spinner"></div>
        <span>Analysing...</span>
      </div>
    </div>
  `;
  document.body.appendChild(panel);

  document.getElementById("ws-close").addEventListener("click", () => {
    panel.classList.remove("ws-visible");
  });
}

function showPanel(title, contentHTML) {
  const panel = document.getElementById("ws-panel");
  if (!panel) return;
  document.getElementById("ws-title").textContent = `◈ ${title}`;
  document.getElementById("ws-content").innerHTML = contentHTML;
  document.getElementById("ws-loading").classList.add("hidden");
  document.getElementById("ws-content").classList.remove("hidden");
  panel.classList.add("ws-visible");
}

function showLoading(title) {
  const panel = document.getElementById("ws-panel");
  if (!panel) return;
  document.getElementById("ws-title").textContent = `◈ ${title}`;
  document.getElementById("ws-content").classList.add("hidden");
  document.getElementById("ws-loading").classList.remove("hidden");
  panel.classList.add("ws-visible");
}

// ─── Scam Alert Overlay ───────────────────────────────────────────────────────
function showScamAlert(confidence) {
  const existing = document.getElementById("ws-scam-alert");
  if (existing) existing.remove();

  const alert = document.createElement("div");
  alert.id = "ws-scam-alert";
  alert.innerHTML = `
    <div id="ws-scam-icon">⚠</div>
    <div>
      <strong>Possible Scam Detected</strong>
      <div style="font-size:12px;opacity:0.8;margin-top:2px">
        ${confidence}% confidence — stay cautious
      </div>
    </div>
    <button id="ws-scam-dismiss">✕</button>
  `;
  document.body.appendChild(alert);
  document.getElementById("ws-scam-dismiss").addEventListener("click", () => alert.remove());

  // Auto-remove after 8s
  setTimeout(() => alert?.remove(), 8000);
}

// ─── Message Listener ─────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.action === "toggleBlur") {
    blurEnabled = !blurEnabled;
    chrome.storage.sync.set({ blurEnabled });

    if (!blurEnabled) {
      document.querySelectorAll("span[style*='blur']").forEach((el) => {
        el.style.filter = "none";
      });
    } else {
      blurMessages();
    }
    sendResponse({ blurEnabled });
    return;
  }

  if (req.action === "summary") {
    const text = getConversationText(15);
    if (!text) {
      showPanel("AI Summary", '<div class="ws-empty">No messages found in this chat.</div>');
      return;
    }
    showLoading("AI Summary");
    callAPI("summarize", { text })
      .then((data) => {
        showPanel(
          "AI Summary",
          `<div class="ws-result-tag">SUMMARY</div>
           <p class="ws-result-text">${data.summary}</p>
           <div class="ws-badge">${data.source === "ai" ? "OpenAI" : "Mock"}</div>`
        );
      })
      .catch((err) => {
        showPanel("AI Summary", `<div class="ws-error">⚠ ${err.message}<br><small>Is the API running on port 5000?</small></div>`);
      });
    return;
  }

  if (req.action === "reply") {
    const text = getConversationText(5);
    if (!text) {
      showPanel("Smart Reply", '<div class="ws-empty">No messages to reply to.</div>');
      return;
    }
    showLoading("Smart Reply");
    callAPI("reply", { text })
      .then((data) => {
        const repliesHTML = data.replies
          .map(
            (r) =>
              `<div class="ws-reply-card">
                <div class="ws-reply-tone">${r.tone.toUpperCase()}</div>
                <p class="ws-result-text">${r.text}</p>
                <button class="ws-copy-btn" data-text="${encodeURIComponent(r.text)}">COPY</button>
              </div>`
          )
          .join("");
        showPanel("Smart Reply", repliesHTML + `<div class="ws-badge">${data.source === "ai" ? "OpenAI" : "Mock"}</div>`);

        // Attach copy handlers
        document.querySelectorAll(".ws-copy-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            navigator.clipboard.writeText(decodeURIComponent(btn.dataset.text));
            btn.textContent = "COPIED ✓";
            setTimeout(() => (btn.textContent = "COPY"), 2000);
          });
        });
      })
      .catch((err) => {
        showPanel("Smart Reply", `<div class="ws-error">⚠ ${err.message}</div>`);
      });
    return;
  }

  if (req.action === "detectScam") {
    const text = getConversationText(10);
    if (!text) {
      showPanel("Scam Detector", '<div class="ws-empty">No messages found.</div>');
      return;
    }
    showLoading("Scam Detector");
    callAPI("detect-scam", { text })
      .then((data) => {
        const icon = data.suspicious ? "⚠" : "✓";
        const label = data.suspicious ? "SUSPICIOUS" : "LOOKS SAFE";
        const cls = data.suspicious ? "ws-danger" : "ws-safe";
        showPanel(
          "Scam Detector",
          `<div class="ws-scam-result ${cls}">
            <div class="ws-scam-icon">${icon}</div>
            <div>
              <div class="ws-result-tag">${label}</div>
              <div style="font-size:11px;margin-top:2px">${data.confidence}% confidence</div>
            </div>
          </div>
          <p class="ws-result-text" style="margin-top:8px">${data.reason}</p>
          <div class="ws-badge">${data.source}</div>`
        );
        if (data.suspicious && data.confidence > 50) {
          showScamAlert(data.confidence);
        }
      })
      .catch((err) => {
        showPanel("Scam Detector", `<div class="ws-error">⚠ ${err.message}</div>`);
      });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
