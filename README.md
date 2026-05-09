# WhisperShield AI — v2.0

AI-powered communication privacy and productivity platform.

## What's Upgraded

| Area | v1.0 | v2.0 |
|------|------|------|
| API routes | Hardcoded mock responses | Real OpenAI integration + smart fallback |
| API security | None | Helmet, rate limiting, CORS config, input validation |
| Scam detection | 2 keywords | 12+ regex patterns + AI analysis |
| Smart reply | 1 hardcoded reply | 3 tones (professional, friendly, brief) |
| New feature | — | Sentiment analysis endpoint |
| Web UI | Basic inline styles | Next.js + TypeScript + Tailwind + animations |
| Extension popup | Unstyled buttons | Polished dark UI with toggle switch |
| Extension panel | Simple div | Slide-in panel with loading states |
| Extension content | setInterval blur | MutationObserver + click-to-reveal |
| Extension API calls | None (hardcoded) | Via background service worker |
| Background SW | Missing | Full service worker with API relay |
| Error handling | None | API errors surfaced to user everywhere |

---

## Stack

- **Frontend**: Next.js 14 · TypeScript · Tailwind CSS
- **Backend**: Node.js · Express 4 · OpenAI SDK
- **Extension**: Chrome MV3 · Background Service Worker
- **AI**: OpenAI GPT-4o-mini (or mock mode without a key)

---

## Setup

### 1. Backend API

```bash
cd api
npm install
cp .env.example .env
# Add your OPENAI_API_KEY to .env (optional — works in mock mode without it)
npm run dev
```

The API runs on **http://localhost:5000**

| Endpoint | Method | Description |
|---|---|---|
| `GET /` | GET | Status check |
| `GET /health` | GET | Detailed health + uptime |
| `POST /api/summarize` | POST | Summarise text |
| `POST /api/reply` | POST | Generate 3-tone replies |
| `POST /api/detect-scam` | POST | Scam/phishing detection |
| `POST /api/sentiment` | POST | Sentiment analysis |

All POST endpoints accept `{ "text": "..." }` and return JSON.

### 2. Web Dashboard

```bash
cd web
npm install
cp .env.local.example .env.local
npm run dev
```

Open **http://localhost:3000**

### 3. Chrome Extension

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `extension/` folder
5. Open **https://web.whatsapp.com** and pin the extension

> **Note**: The extension calls `http://localhost:5000` — make sure the API is running.

---

## Extension Features

- **Smart Blur**: Auto-blurs messages containing OTPs, passwords, bank details, CVVs, account numbers. Click any blurred message to reveal it temporarily.
- **AI Summary**: Reads the last 15 visible messages and returns a 1–2 sentence summary.
- **Smart Reply**: Generates 3 reply options (professional · friendly · brief) with one-click copy.
- **Scam Detector**: Analyses the last 10 messages using keyword patterns + AI. Shows a warning banner if suspicious content is detected (>50% confidence).

---

## Environment Variables

### API (`api/.env`)
```
PORT=5000
OPENAI_API_KEY=sk-...       # Optional. Without it, mock responses are returned.
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000
```

### Web (`web/.env.local`)
```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

## Project Structure

```
WhisperShield/
├── api/
│   ├── server.js           # Express app with middleware
│   ├── routes/
│   │   ├── ai.js           # All AI endpoints
│   │   └── health.js       # Health check
│   ├── package.json
│   └── .env.example
├── web/
│   ├── pages/
│   │   ├── _app.tsx
│   │   └── index.tsx       # Full dashboard
│   ├── styles/
│   │   └── globals.css
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── package.json
└── extension/
    ├── manifest.json       # MV3
    ├── background.js       # Service worker + API relay
    ├── content.js          # DOM manipulation + panel
    ├── popup.html/css/js   # Extension popup UI
    └── styles.css          # Injected panel styles
```
