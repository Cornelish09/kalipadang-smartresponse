/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sage: {
          300: "#86efac",
          400: "#4ade80",
        },
        cream: {
          100: "#f5f0e8",
          200: "#ede4d0",
          300: "#e0d4b8",
          400: "#cfc09a",
        },
        forest: {
          500: "#3a6640",
          600: "#2a4a2d",
          800: "#162616",
          900: "#0f1f0f",
          950: "#0a130a",
        },
        slate: {
          750: "#1f2d40",
          800: "#1a2537",
          850: "#111827",
          900: "#0C1220",
          950: "#060B12",
        },
      },
      fontFamily: {
        serif: ["Playfair Display", "Georgia", "serif"],
        sans: ["Geist", "Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-2xl": ["clamp(3rem,8vw,7rem)", { lineHeight: "1.05" }],
        "display-xl":  ["clamp(2.5rem,6vw,5rem)", { lineHeight: "1.1" }],
        "display-lg":  ["clamp(2rem,4vw,3.5rem)", { lineHeight: "1.15" }],
        "display-md":  ["clamp(1.5rem,3vw,2.5rem)", { lineHeight: "1.2" }],
      },
      keyframes: {
        "fade-up": {
          "0%":   { opacity: "0", transform: "translateY(30px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "float": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":      { transform: "translateY(-8px)" },
        },
        "ticker": {
          "0%":   { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "pulse-sage": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(134,239,172,0.3)" },
          "50%":      { boxShadow: "0 0 0 8px rgba(134,239,172,0)" },
        },
      },
      animation: {
        "fade-up":    "fade-up 0.7s cubic-bezier(0.16,1,0.3,1) forwards",
        "float":      "float 4s ease-in-out infinite",
        "ticker":     "ticker 30s linear infinite",
        "pulse-sage": "pulse-sage 2s infinite",
      },
    },
  },
  plugins: [],
};