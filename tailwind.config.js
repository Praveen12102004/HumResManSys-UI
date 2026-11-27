/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "#2563EB",
          hover: "#1D4ED8",
          light: "#EFF6FF",
          soft: "#DBEAFE",
        },
        sidebar: {
          DEFAULT: "#111F3A",
          secondary: "#172B4D",
          active: "#1D3C69",
          text: "#F8FAFC",
          muted: "#A8B6CC",
          accent: "#38BDF8",
        },
        surface: {
          app: "#F5F7FB",
          content: "#FFFFFF",
          secondary: "#F8FAFC",
        },
        ink: {
          primary: "#172B4D",
          secondary: "#64748B",
          muted: "#94A3B8",
        },
        line: {
          DEFAULT: "#E2E8F0",
          strong: "#CBD5E1",
        },
        semantic: {
          success: "#16A34A",
          successBg: "#DCFCE7",
          warning: "#D97706",
          warningBg: "#FEF3C7",
          danger: "#DC2626",
          dangerBg: "#FEE2E2",
          info: "#0284C7",
          infoBg: "#E0F2FE",
        },
      },
      borderRadius: {
        control: "6px",
        btn: "8px",
        card: "12px",
        dialog: "14px",
        panel: "16px",
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(17, 31, 58, 0.04)",
        card: "0 1px 3px 0 rgba(17, 31, 58, 0.06), 0 1px 2px -1px rgba(17, 31, 58, 0.04)",
      },
    },
  },
  plugins: [],
};
