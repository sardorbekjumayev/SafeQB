import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "#07111f",
        panel: "#0f1a2e",
        panelSoft: "#13213a",
        line: "#203454",
        neon: "#3cf2ff",
        danger: "#ff4d6d",
        warning: "#ffba49",
        success: "#55f991"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(60,242,255,0.18), 0 0 28px rgba(60,242,255,0.12)",
        danger: "0 0 0 1px rgba(255,77,109,0.22), 0 0 28px rgba(255,77,109,0.12)"
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)"
      },
      animation: {
        "soft-pulse": "softPulse 2s ease-in-out infinite",
        floaty: "floaty 7s ease-in-out infinite",
        "fade-up": "fadeUp 0.5s ease-out both"
      },
      keyframes: {
        softPulse: {
          "0%, 100%": { opacity: "0.7", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.02)" }
        },
        floaty: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" }
        },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      }
    }
  },
  plugins: []
};

export default config;
