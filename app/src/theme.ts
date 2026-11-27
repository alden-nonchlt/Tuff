/**
 * Karpagam Campus Turf — design tokens.
 * Colors taken from Stitch mockups (karpagam-turf design system).
 * Visual reference only — no payments/prices/fake content copied.
 */

export const colors = {
  // Primary greens (from Stitch design tokens)
  primary: "#14532D",      // deep brand green — buttons, active states
  onPrimary: "#FFFFFF",    // text on primary
  primaryHover: "#166534", // pressed state
  primaryAccent: "#15803D",
  primaryBright: "#16A34A", // active indicator dots

  // Surfaces
  surface: "#FFFFFF",       // card backgrounds
  surfaceTint: "#F0FDF4",   // page background (very light green)
  surfaceContainerLow: "#F5FFF3",
  surfaceContainer: "#DCFCE7", // status badge bg
  surfaceContainerHigh: "#EAF3E8",

  // Text
  onSurface: "#00210D",      // primary text
  onSurfaceVariant: "#166534",
  onSurfaceMuted: "#2E6A41", // secondary text

  // Borders / dividers
  outline: "#619E71",
  outlineVariant: "#DCE5DA",

  // Status badges
  badgeBg: "#DCFCE7",
  onBadge: "#14532D",

  // Status
  error: "#D84343",
  warn: "#B7791F",

  // Shadows
  shadow: "rgba(20,83,45,0.10)",
  shadowSm: "rgba(20,83,45,0.06)",
  shadowMd: "rgba(20,83,45,0.08)",
  shadowLg: "rgba(20,83,45,0.16)",
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 20,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  page: 16,
} as const;

export const typography = {
  display: { fontSize: 28, fontWeight: "700" as const },
  headlineLg: { fontSize: 24, fontWeight: "600" as const },
  headlineMd: { fontSize: 20, fontWeight: "600" as const },
  titleLg: { fontSize: 18, fontWeight: "600" as const },
  titleMd: { fontSize: 16, fontWeight: "600" as const },
  bodyLg: { fontSize: 16, lineHeight: 24 },
  bodyMd: { fontSize: 14, lineHeight: 20 },
  bodySm: { fontSize: 12, lineHeight: 18 },
  labelLg: { fontSize: 14, fontWeight: "600" as const },
  labelMd: { fontSize: 12, fontWeight: "600" as const },
  labelSm: { fontSize: 12, fontWeight: "500" as const },
  fine: { fontSize: 12 },
} as const;

export const shadows = {
  sm: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 4,
  },
  lg: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },
} as const;