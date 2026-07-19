import type { Config } from "tailwindcss";

/**
 * FLUXE Design System — Language 003 v2 (Tailwind bridge)
 *
 * Canonical tokens live in globals.css as --fx-* CSS variables (light "Porcelain"
 * + dark "Void" via data-theme). Components should use the fx-* color names.
 * Never hard-code hex values in components — use the tokens.
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // RGB-triplet form so Tailwind /opacity modifiers work
        // (bg-fx-recessed/50 etc.). Triplets live beside the hex tokens in
        // globals.css and switch with the theme. --fx-line keeps baked alpha.
        fx: {
          ink: "rgb(var(--fx-ink-rgb) / <alpha-value>)",
          slate: "rgb(var(--fx-slate-rgb) / <alpha-value>)",
          muted: "rgb(var(--fx-muted-rgb) / <alpha-value>)",
          surface: "rgb(var(--fx-surface-rgb) / <alpha-value>)",
          raised: "rgb(var(--fx-raised-rgb) / <alpha-value>)",
          recessed: "rgb(var(--fx-recessed-rgb) / <alpha-value>)",
          caesar: "rgb(var(--fx-caesar-rgb) / <alpha-value>)",
          cobalt: "rgb(var(--fx-cobalt-rgb) / <alpha-value>)",
          line: "var(--fx-line)",
          success: "rgb(var(--fx-success-rgb) / <alpha-value>)",
          danger: "rgb(var(--fx-danger-rgb) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["'Space Grotesk'", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: {
        field: "24px",
        card: "20px",
        control: "14px",
      },
      boxShadow: {
        clay: "var(--fx-clay-raised)",
        "clay-sm": "var(--fx-clay-raised-sm)",
        pressed: "var(--fx-clay-pressed)",
      },
      transitionTimingFunction: {
        fluxe: "cubic-bezier(0.22, 1, 0.36, 1)",
        micro: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
      transitionDuration: {
        micro: "180ms",
        panel: "640ms",
        scene: "1200ms",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out both",
        "fade-in-up": "fadeInUp 640ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "glow-pulse": "glowPulse 3s ease-in-out infinite",
        "pulse-ring": "pulseRing 8s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        glowPulse: {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        pulseRing: {
          "0%, 100%": { opacity: "0.3", transform: "translate(-50%,-50%) scale(1)" },
          "50%": { opacity: "0.8", transform: "translate(-50%,-50%) scale(1.1)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
