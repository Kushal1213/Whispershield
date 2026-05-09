// ─── WhisperShield Popup ──────────────────────────────────────────────────────
const blurToggle = document.getElementById("blurToggle");
const statusText = document.getElementById("statusText");
const statusPill = document.getElementById("statusPill");

// ─── Load saved blur state ────────────────────────────────────────────────────
chrome.storage.sync.get(["blurEnabled"], (s) => {
  blurToggle.checked = s.blurEnabled !== false;
});

// ─── Blur toggle ──────────────────────────────────────────────────────────────
blurToggle.addEventListener("change", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: "toggleBlur" }, () => {});
  chrome.storage.sync.set({ blurEnabled: blurToggle.checked });
});

// ─── Action buttons ───────────────────────────────────────────────────────────
async function sendAction(btn, action) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.url?.includes("web.whatsapp.com")) {
    showStatus("Open WhatsApp Web first", true);
    return;
  }

  btn.classList.add("loading");
  const originalSub = btn.querySelector(".action-sub").textContent;
  btn.querySelector(".action-sub").textContent = "Working...";

  chrome.tabs.sendMessage(tab.id, { action }, () => {
    btn.classList.remove("loading");
    btn.querySelector(".action-sub").textContent = originalSub;
    window.close(); // Close popup — panel opens in page
  });
}

document.getElementById("summaryBtn").addEventListener("click", function () {
  sendAction(this, "summary");
});

document.getElementById("replyBtn").addEventListener("click", function () {
  sendAction(this, "reply");
});

document.getElementById("scamBtn").addEventListener("click", function () {
  sendAction(this, "detectScam");
});

// ─── Status feedback ──────────────────────────────────────────────────────────
function showStatus(msg, isError = false) {
  statusText.textContent = msg;
  statusPill.style.borderColor = isError ? "rgba(239,68,68,0.3)" : "";
  statusPill.style.background = isError ? "rgba(239,68,68,0.1)" : "";
  statusText.style.color = isError ? "#ef4444" : "#10b981";
  setTimeout(() => {
    statusText.textContent = "ACTIVE";
    statusPill.style.borderColor = "";
    statusPill.style.background = "";
    statusText.style.color = "";
  }, 2500);
}
