/**
 * OPTION 4 — PREMIUM SAAS DESIGN SYSTEM TOKENS
 * Centralized colors, typography, spacing, radii & chart palette.
 * Do not hardcode ad-hoc hex values in business modules.
 */
export const DESIGN_TOKENS = {
  colors: {
    primary: "#2563EB",
    primaryHover: "#1D4ED8",
    primaryLight: "#EFF6FF",
    primarySoft: "#DBEAFE",
    sidebarBg: "#111F3A",
    sidebarSecondary: "#172B4D",
    sidebarActive: "#1D3C69",
    sidebarText: "#F8FAFC",
    sidebarMuted: "#A8B6CC",
    sidebarAccent: "#38BDF8",
    appBg: "#F5F7FB",
    contentBg: "#FFFFFF",
    secondaryBg: "#F8FAFC",
    textPrimary: "#172B4D",
    textSecondary: "#64748B",
    textMuted: "#94A3B8",
    borderDefault: "#E2E8F0",
    borderStrong: "#CBD5E1",
    success: "#16A34A",
    successBg: "#DCFCE7",
    warning: "#D97706",
    warningBg: "#FEF3C7",
    danger: "#DC2626",
    dangerBg: "#FEE2E2",
    info: "#0284C7",
    infoBg: "#E0F2FE",
  },
  charts: ["#2563EB", "#06B6D4", "#10B981", "#8B5CF6", "#F59E0B"],
  spacing: [4, 8, 12, 16, 20, 24, 32, 40, 48] as const,
  radii: {
    control: "6px",
    button: "8px",
    card: "12px",
    dialog: "14px",
    panel: "16px",
  },
} as const;
