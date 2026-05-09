import { useState, useRef } from "react";
import Head from "next/head";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// ─── Types ────────────────────────────────────────────────────────────────────
type Tab = "summarize" | "reply" | "scam" | "sentiment";
type LoadingState = { [k in Tab]?: boolean };
type ReplyOption = { tone: string; text: string };

interface Results {
  summary?: string;
  replies?: ReplyOption[];
  scam?: { suspicious: boolean; confidence: number; reason: string; source: string };
  sentiment?: { sentiment: string; score: number; emoji: string };
}

// ─── Feature Config ───────────────────────────────────────────────────────────
const FEATURES = [
  {
    id: "summarize" as Tab,
    icon: "◈",
    title: "AI Summary",
    desc: "Condense any message into a crisp 1–2 sentence summary.",
    color: "from-blue-600/20 to-blue-800/10",
    accent: "#3b82f6",
  },
  {
    id: "reply" as Tab,
    icon: "◎",
    title: "Smart Reply",
    desc: "Generate professional, friendly, or brief replies instantly.",
    color: "from-violet-600/20 to-violet-800/10",
    accent: "#8b5cf6",
  },
  {
    id: "scam" as Tab,
    icon: "⬡",
    title: "Scam Detector",
    desc: "Analyse messages for phishing, fraud, and social engineering.",
    color: "from-red-600/20 to-red-800/10",
    accent: "#ef4444",
  },
  {
    id: "sentiment" as Tab,
    icon: "◉",
    title: "Sentiment",
    desc: "Detect the emotional tone of any message in real-time.",
    color: "from-emerald-600/20 to-emerald-800/10",
    accent: "#10b981",
  },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("summarize");
  const [text, setText] = useState("");
  const [results, setResults] = useState<Results>({});
  const [loading, setLoading] = useState<LoadingState>({});
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeFeature = FEATURES.find((f) => f.id === activeTab)!;

  async function callAPI(tab: Tab) {
    if (!text.trim()) {
      setError("Please enter some text first.");
      return;
    }
    setError("");
    setLoading((l) => ({ ...l, [tab]: true }));

    try {
      const endpoint = tab === "reply" ? "reply" : tab === "scam" ? "detect-scam" : tab;
      const res = await fetch(`${API}/api/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "API error");
      }
      const data = await res.json();
      setResults((r) => ({ ...r, [tab]: data }));
    } catch (e: any) {
      setError(e.message || "Something went wrong. Is the API running?");
    } finally {
      setLoading((l) => ({ ...l, [tab]: false }));
    }
  }

  function clearAll() {
    setText("");
    setResults({});
    setError("");
    textareaRef.current?.focus();
  }

  return (
    <>
      <Head>
        <title>WhisperShield AI — Privacy Dashboard</title>
        <meta name="description" content="AI-powered communication privacy platform" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="relative min-h-screen z-10">
        {/* Background grid */}
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(30,48,88,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(30,48,88,0.3) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Glow orbs */}
        <div className="fixed top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full bg-blue-600/5 blur-[120px] pointer-events-none" />
        <div className="fixed bottom-[-10%] right-[5%] w-[500px] h-[500px] rounded-full bg-violet-600/5 blur-[100px] pointer-events-none" />

        {/* Nav */}
        <nav className="glass border-b border-border sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)" }}
              >
                WS
              </div>
              <span className="font-display text-sm font-bold tracking-wider text-white">
                WHISPERSHIELD
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-accent/20 text-accent-glow font-display">
                v2.0
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-display">
              <span className="w-2 h-2 rounded-full bg-success inline-block animate-pulse" />
              API CONNECTED
            </div>
          </div>
        </nav>

        <main className="max-w-6xl mx-auto px-6 py-12">
          {/* Header */}
          <div className="text-center mb-16 fade-up fade-up-1">
            <p className="font-display text-xs tracking-[0.3em] text-accent mb-4 uppercase">
              AI-Powered Communication Privacy
            </p>
            <h1 className="text-5xl md:text-6xl font-display font-bold text-white mb-5 leading-tight">
              Protect Your{" "}
              <span className="shimmer-text">Conversations</span>
            </h1>
            <p className="text-slate-400 text-lg max-w-xl mx-auto">
              Smart blur, scam detection, AI summaries and instant replies — all
              running locally in your browser.
            </p>
          </div>

          {/* Feature Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10 fade-up fade-up-2">
            {FEATURES.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveTab(f.id)}
                className={`card-hover relative p-4 rounded-2xl border text-left transition-all ${
                  activeTab === f.id
                    ? "border-accent bg-gradient-to-br " + f.color
                    : "border-border bg-card hover:border-border"
                }`}
              >
                {activeTab === f.id && (
                  <div
                    className="absolute inset-0 rounded-2xl opacity-20"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${f.accent}, transparent 70%)`,
                    }}
                  />
                )}
                <div className="relative">
                  <div
                    className="text-2xl mb-2"
                    style={{ color: activeTab === f.id ? f.accent : "#64748b" }}
                  >
                    {f.icon}
                  </div>
                  <div
                    className="font-display text-xs font-bold mb-1 uppercase tracking-wider"
                    style={{ color: activeTab === f.id ? f.accent : "#94a3b8" }}
                  >
                    {f.title}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed hidden md:block">
                    {f.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Main Panel */}
          <div className="grid md:grid-cols-2 gap-6 fade-up fade-up-3">
            {/* Input */}
            <div className="bg-card border border-border rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                    {activeFeature.icon} {activeFeature.title}
                  </h2>
                  <p className="text-slate-500 text-xs mt-0.5">{activeFeature.desc}</p>
                </div>
                {text && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-slate-500 hover:text-slate-300 transition-colors font-display"
                  >
                    CLEAR
                  </button>
                )}
              </div>

              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste a message, conversation snippet, or any text you want to analyse..."
                className="w-full bg-surface border border-border rounded-xl p-4 text-slate-300 text-sm placeholder-slate-600 resize-none focus:outline-none focus:border-accent transition-colors"
                rows={8}
                maxLength={4000}
              />

              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-slate-600 font-display">
                  {text.length}/4000
                </span>
                <button
                  onClick={() => callAPI(activeTab)}
                  disabled={loading[activeTab] || !text.trim()}
                  className="btn-primary text-white text-sm font-display font-bold px-6 py-2.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {loading[activeTab] ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4" strokeLinecap="round" />
                      </svg>
                      PROCESSING
                    </span>
                  ) : (
                    "RUN ANALYSIS →"
                  )}
                </button>
              </div>

              {error && (
                <div className="mt-3 p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs">
                  ⚠ {error}
                </div>
              )}
            </div>

            {/* Results */}
            <div className="bg-card border border-border rounded-3xl p-6 flex flex-col">
              <h2 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">
                ◈ RESULTS
              </h2>

              <div className="flex-1 space-y-4">
                {/* Summary Result */}
                {results.summarize && activeTab === "summarize" && (
                  <ResultCard title="Summary" color="blue">
                    <p className="text-slate-300 text-sm leading-relaxed">
                      {results.summarize.summary}
                    </p>
                    <SourceBadge source={results.summarize.source || ""} />
                  </ResultCard>
                )}

                {/* Reply Result */}
                {results.reply && activeTab === "reply" && (
                  <div className="space-y-3">
                    {results.reply.replies?.map((r, i) => (
                      <ResultCard key={i} title={r.tone.toUpperCase()} color="violet">
                        <p className="text-slate-300 text-sm leading-relaxed">{r.text}</p>
                        <button
                          className="mt-2 text-xs text-accent hover:text-accent-glow transition-colors font-display"
                          onClick={() => navigator.clipboard.writeText(r.text)}
                        >
                          COPY
                        </button>
                      </ResultCard>
                    ))}
                    <SourceBadge source={results.reply.source || ""} />
                  </div>
                )}

                {/* Scam Result */}
                {results.scam && activeTab === "scam" && (
                  <ResultCard
                    title="Scam Analysis"
                    color={results.scam.suspicious ? "red" : "green"}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className={`text-4xl font-display font-bold ${
                          results.scam.suspicious ? "text-danger" : "text-success"
                        }`}
                      >
                        {results.scam.suspicious ? "⚠" : "✓"}
                      </div>
                      <div>
                        <div
                          className={`font-display text-sm font-bold ${
                            results.scam.suspicious ? "text-danger" : "text-success"
                          }`}
                        >
                          {results.scam.suspicious ? "SUSPICIOUS" : "LOOKS SAFE"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {results.scam.confidence}% confidence
                        </div>
                      </div>
                    </div>
                    {/* Confidence bar */}
                    <div className="w-full bg-surface rounded-full h-1.5 mb-3">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-700 ${
                          results.scam.suspicious ? "bg-danger" : "bg-success"
                        }`}
                        style={{ width: `${results.scam.confidence}%` }}
                      />
                    </div>
                    <p className="text-slate-400 text-xs">{results.scam.reason}</p>
                    <SourceBadge source={results.scam.source} />
                  </ResultCard>
                )}

                {/* Sentiment Result */}
                {results.sentiment && activeTab === "sentiment" && (
                  <ResultCard
                    title="Sentiment Analysis"
                    color={
                      results.sentiment.sentiment === "positive"
                        ? "green"
                        : results.sentiment.sentiment === "negative"
                        ? "red"
                        : "blue"
                    }
                  >
                    <div className="flex items-center gap-4 mb-3">
                      <span className="text-5xl">{results.sentiment.emoji}</span>
                      <div>
                        <div className="font-display text-lg font-bold text-white uppercase">
                          {results.sentiment.sentiment}
                        </div>
                        <div className="text-xs text-slate-500">
                          Score: {Math.round(results.sentiment.score * 100)}%
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-surface rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-success transition-all duration-700"
                        style={{ width: `${results.sentiment.score * 100}%` }}
                      />
                    </div>
                    <SourceBadge source={results.sentiment.source || ""} />
                  </ResultCard>
                )}

                {/* Empty state */}
                {!results[activeTab] && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-16 text-slate-600">
                    <div className="text-5xl mb-4 opacity-30">{activeFeature.icon}</div>
                    <p className="font-display text-xs uppercase tracking-widest">
                      Results appear here
                    </p>
                    <p className="text-xs mt-1 text-slate-700">
                      Enter text and run analysis
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Stats Footer */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 fade-up fade-up-4">
            {[
              { label: "Smart Blur", val: "WhatsApp", sub: "Keyword-triggered" },
              { label: "Scam Patterns", val: "12+", sub: "Regex rules" },
              { label: "Reply Tones", val: "3", sub: "Per message" },
              { label: "API Mode", val: "REST", sub: "OpenAI-compatible" },
            ].map((s) => (
              <div
                key={s.label}
                className="bg-card border border-border rounded-2xl p-4 text-center"
              >
                <div className="font-display text-xl font-bold text-white">{s.val}</div>
                <div className="text-xs text-slate-400 font-display uppercase tracking-wider mt-0.5">
                  {s.label}
                </div>
                <div className="text-[10px] text-slate-600 mt-1">{s.sub}</div>
              </div>
            ))}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-border mt-16 py-8 text-center text-xs text-slate-700 font-display tracking-wider">
          WHISPERSHIELD AI — PRIVACY FIRST COMMUNICATION PLATFORM
        </footer>
      </div>
    </>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function ResultCard({
  title,
  color,
  children,
}: {
  title: string;
  color: "blue" | "violet" | "red" | "green";
  children: React.ReactNode;
}) {
  const borders: Record<string, string> = {
    blue: "border-blue-500/30",
    violet: "border-violet-500/30",
    red: "border-red-500/30",
    green: "border-emerald-500/30",
  };
  const labels: Record<string, string> = {
    blue: "text-blue-400",
    violet: "text-violet-400",
    red: "text-red-400",
    green: "text-emerald-400",
  };
  return (
    <div className={`bg-surface border ${borders[color]} rounded-2xl p-4`}>
      <div className={`font-display text-[10px] uppercase tracking-widest mb-2 ${labels[color]}`}>
        {title}
      </div>
      {children}
    </div>
  );
}

function SourceBadge({ source }: { source: string }) {
  if (!source) return null;
  return (
    <div className="mt-2 inline-flex items-center gap-1 text-[10px] text-slate-600 font-display uppercase tracking-wider">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
      {source === "ai" ? "OpenAI" : source === "mock" ? "Mock mode" : source}
    </div>
  );
}
