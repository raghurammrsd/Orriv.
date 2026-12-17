import type { SemanticColorRole, ThemeConfig } from "./types";

export type HarmonyType =
  | "complementary"
  | "analogous"
  | "triadic"
  | "split_complementary"
  | "tetradic"
  | "monochromatic";

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HslaColor {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
  a: number; // 0..1
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{8}$/.test(raw)) {
    return `#${raw}`.toLowerCase();
  }
  return null;
}

export function parseColorToRgba(input: string): RgbaColor | null {
  const str = input.trim();
  const hex = normalizeHex(str);
  if (hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const a = hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1;
    return { r, g, b, a };
  }

  const rgbaMatch = str.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([0-9.]+))?\s*\)$/i
  );
  if (rgbaMatch) {
    return {
      r: clamp(Number(rgbaMatch[1]), 0, 255),
      g: clamp(Number(rgbaMatch[2]), 0, 255),
      b: clamp(Number(rgbaMatch[3]), 0, 255),
      a: rgbaMatch[4] !== undefined ? clamp(Number(rgbaMatch[4]), 0, 1) : 1,
    };
  }

  const hslaMatch = str.match(
    /^hsla?\(\s*(\d{1,3})\s*,\s*(\d{1,3})%?\s*,\s*(\d{1,3})%?(?:\s*[,/]\s*([0-9.]+))?\s*\)$/i
  );
  if (hslaMatch) {
    return hslaToRgba({
      h: clamp(Number(hslaMatch[1]), 0, 360),
      s: clamp(Number(hslaMatch[2]), 0, 100),
      l: clamp(Number(hslaMatch[3]), 0, 100),
      a: hslaMatch[4] !== undefined ? clamp(Number(hslaMatch[4]), 0, 1) : 1,
    });
  }

  return null;
}

export function rgbaToHex({ r, g, b, a }: RgbaColor): string {
  const toHex = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  const base = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  if (a < 0.999) {
    return `${base}${toHex(a * 255)}`;
  }
  return base;
}

export function rgbaToCss({ r, g, b, a }: RgbaColor): string {
  if (a < 0.999) {
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number(a.toFixed(2))})`;
  }
  return rgbaToHex({ r, g, b, a });
}

export function rgbaToHsla({ r, g, b, a }: RgbaColor): HslaColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
    a,
  };
}

export function hslaToRgba({ h, s, l, a }: HslaColor): RgbaColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
    a,
  };
}

export function hslaToHex(hsla: HslaColor): string {
  return rgbaToHex(hslaToRgba(hsla));
}

export function getRelativeLuminance({ r, g, b }: RgbaColor): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function getContrastRatio(fgColor: string, bgColor: string): number {
  const fg = parseColorToRgba(fgColor);
  const bg = parseColorToRgba(bgColor);
  if (!fg || !bg) return 1;
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function suggestAccessibleForeground(bgColor: string): string {
  const darkInk = "#09090b";
  const lightInk = "#ffffff";
  return getContrastRatio(darkInk, bgColor) >= getContrastRatio(lightInk, bgColor)
    ? darkInk
    : lightInk;
}

export function generateHarmonyTheme(
  primaryColor: string,
  harmony: HarmonyType,
  mode: "light" | "dark",
  existing?: ThemeConfig
): ThemeConfig {
  const rgba = parseColorToRgba(primaryColor) || { r: 37, g: 99, b: 235, a: 1 };
  const base = rgbaToHsla(rgba);
  const locked = existing?.lockedRoles || {};
  const prev = existing?.tokens;

  const shift = (dh: number, s = base.s, l = base.l) =>
    hslaToHex({
      h: (base.h + dh + 360) % 360,
      s: clamp(s, 8, 95),
      l: clamp(l, 10, 92),
      a: 1,
    });

  let secondaryHex = shift(180);
  let accentHex = shift(30);

  if (harmony === "complementary") {
    secondaryHex = shift(180, base.s * 0.75, mode === "light" ? 94 : 18);
    accentHex = shift(180);
  } else if (harmony === "analogous") {
    secondaryHex = shift(30, base.s * 0.7, mode === "light" ? 93 : 18);
    accentHex = shift(-30);
  } else if (harmony === "triadic") {
    secondaryHex = shift(120, base.s * 0.65, mode === "light" ? 94 : 18);
    accentHex = shift(240);
  } else if (harmony === "split_complementary") {
    secondaryHex = shift(150, base.s * 0.7, mode === "light" ? 93 : 18);
    accentHex = shift(210);
  } else if (harmony === "tetradic") {
    secondaryHex = shift(90, base.s * 0.6, mode === "light" ? 94 : 18);
    accentHex = shift(180);
  } else if (harmony === "monochromatic") {
    secondaryHex = shift(0, base.s * 0.35, mode === "light" ? 94 : 18);
    accentHex = shift(0, clamp(base.s + 10, 20, 95), mode === "light" ? 40 : 62);
  }

  const primaryHex = rgbaToHex({ ...rgba, a: 1 });
  const primaryHoverHex = hslaToHex({
    ...base,
    l: clamp(mode === "light" ? base.l - 8 : base.l + 8, 8, 92),
    a: 1,
  });

  const isLight = mode === "light";
  const generated: Record<SemanticColorRole, string> = {
    primary: primaryHex,
    primaryFg: suggestAccessibleForeground(primaryHex),
    primaryHover: primaryHoverHex,
    secondary: secondaryHex,
    secondaryFg: suggestAccessibleForeground(secondaryHex),
    accent: accentHex,
    accentFg: suggestAccessibleForeground(accentHex),
    bg: isLight ? "#ffffff" : "#0b0f17",
    surface: isLight ? "#f8fafc" : "#131924",
    elevatedSurface: isLight ? "#ffffff" : "#1b2333",
    text: isLight ? "#0f172a" : "#f8fafc",
    muted: isLight ? "#64748b" : "#94a3b8",
    border: isLight ? "rgba(15, 23, 42, 0.12)" : "rgba(248, 250, 252, 0.12)",
    inputBg: isLight ? "#ffffff" : "#0f1520",
    focusRing: primaryHex,
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
    info: "#0ea5e9",
    gradientFrom: primaryHex,
    gradientTo: accentHex,
    shadowColor: isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(0, 0, 0, 0.45)",
    overlayColor: isLight ? "rgba(15, 23, 42, 0.45)" : "rgba(0, 0, 0, 0.72)",
  };

  if (prev) {
    (Object.keys(generated) as SemanticColorRole[]).forEach((role) => {
      if (locked[role] && prev[role]) {
        generated[role] = prev[role];
      }
    });
  }

  return {
    id: `custom-${harmony}-${Date.now()}`,
    name: `${harmony.replace("_", " ")} (${mode})`,
    mode,
    isAuto: false,
    tokens: generated,
    lockedRoles: locked,
    gradientAngle: existing?.gradientAngle ?? 135,
  };
}

export function enforceThemeContrast<T extends Record<string, string | undefined>>(
  tokens: T
): T {
  const out: Record<string, string | undefined> = { ...tokens };
  const bg = out.bg;
  if (bg && out.text && getContrastRatio(out.text, bg) < 4.5) {
    out.text = suggestAccessibleForeground(bg);
  }
  if (bg && out.muted && getContrastRatio(out.muted, bg) < 3.0) {
    const parsedBg = parseColorToRgba(bg);
    const darkBg = parsedBg ? getRelativeLuminance(parsedBg) < 0.45 : false;
    out.muted = darkBg ? "#A1A1AA" : "#52525B";
  }
  if (out.primary) {
    const currentFg = out.primaryFg;
    if (!currentFg || getContrastRatio(currentFg, out.primary) < 4.5) {
      out.primaryFg = suggestAccessibleForeground(out.primary);
    }
  }
  return out as T;
}

export function invertThemeMode(theme: ThemeConfig): ThemeConfig {
  const nextMode: "light" | "dark" = theme.mode === "dark" ? "light" : "dark";
  const isDark = nextMode === "dark";
  const swapped = enforceThemeContrast({
    ...theme.tokens,
    bg: isDark ? "#0B0D12" : "#FAF9F6",
    surface: isDark ? "#131720" : "#F2EFE9",
    elevatedSurface: isDark ? "#1B2130" : "#E8E3DA",
    text: isDark ? "#F8FAFC" : "#141413",
    muted: isDark ? "#94A3B8" : "#64748B",
    border: isDark ? "#262C3D" : "#E2DDD4",
    inputBg: isDark ? "#181D29" : "#FFFFFF",
  });
  return {
    ...theme,
    isAuto: false,
    mode: nextMode,
    tokens: swapped,
  };
}

export function themeToCssVariables(theme: ThemeConfig): string {
  const t = enforceThemeContrast(theme.tokens);
  const angle = theme.gradientAngle ?? 135;
  return `:root {
  --primary: ${t.primary};
  --primary-fg: ${t.primaryFg};
  --primary-hover: ${t.primaryHover};
  --secondary: ${t.secondary};
  --secondary-fg: ${t.secondaryFg};
  --accent: ${t.accent};
  --accent-fg: ${t.accentFg};
  --bg: ${t.bg};
  --surface: ${t.surface};
  --elevated-surface: ${t.elevatedSurface};
  --text: ${t.text};
  --muted: ${t.muted};
  --border: ${t.border};
  --input-bg: ${t.inputBg};
  --focus-ring: ${t.focusRing};
  --success: ${t.success};
  --warning: ${t.warning};
  --danger: ${t.danger};
  --info: ${t.info};
  --gradient-from: ${t.gradientFrom};
  --gradient-to: ${t.gradientTo};
  --gradient-angle: ${angle}deg;
  --shadow-color: ${t.shadowColor};
  --overlay-color: ${t.overlayColor};
}
html, body {
  background-color: var(--bg);
  color: var(--text);
  margin: 0;
}`;
}
