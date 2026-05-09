/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./pages/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Space Mono'", "monospace"],
        body: ["'DM Sans'", "sans-serif"],
      },
      colors: {
        ink: "#080c14",
        surface: "#0d1526",
        card: "#111d35",
        border: "#1e3058",
        accent: "#3b82f6",
        "accent-glow": "#60a5fa",
        success: "#10b981",
        warning: "#f59e0b",
        danger: "#ef4444",
      },
      boxShadow: {
        glow: "0 0 30px rgba(59,130,246,0.2)",
        "glow-sm": "0 0 12px rgba(59,130,246,0.15)",
      },
    },
  },
  plugins: [],
};
