import type { Config } from "tailwindcss";
const config = {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}","./components/**/*.{ts,tsx}","./app/**/*.{ts,tsx}","./src/**/*.{ts,tsx}","./constants/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    extend: {
      colors: {
        primary: "#080b18", secondary: "#0f1221", card: "#141828",
        accent: "#6366f1", accent2: "#8b5cf6", accent3: "#06b6d4",
        border: "#1e2440",
      },
      fontFamily: { inter: "var(--font-inter)", mono: "var(--font-mono)" },
      animation: {
        "shimmer": "shimmer 2s infinite",
        "float": "float 3s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "slide-up": "slide-up 0.4s ease-out",
        "spin-slow": "spin 3s linear infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      keyframes: {
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        float: { "0%,100%": { transform: "translateY(0px)" }, "50%": { transform: "translateY(-8px)" } },
        "pulse-glow": { "0%,100%": { boxShadow: "0 0 0 0 rgba(99,102,241,0.3)" }, "50%": { boxShadow: "0 0 0 8px rgba(99,102,241,0)" } },
        "slide-up": { from: { opacity: "0", transform: "translateY(20px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-card": "linear-gradient(135deg, #141828, #1a1f32)",
        "gradient-accent": "linear-gradient(135deg, #6366f1, #8b5cf6)",
        "gradient-mesh": "radial-gradient(at 40% 20%, hsla(240,100%,74%,0.05) 0px, transparent 50%), radial-gradient(at 80% 0%, hsla(189,100%,56%,0.05) 0px, transparent 50%)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
export default config;
