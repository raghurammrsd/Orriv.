import { transform } from "sucrase";
import { KIT_PATHS } from "./prompts";
import { enforceThemeContrast, getRelativeLuminance, parseColorToRgba } from "./colorMath";
import type { GeneratedFiles, ThemeConfig } from "./types";

export function extractThemeFromDesignMd(
  markdown: string,
  label = "DESIGN.md"
): ThemeConfig | null {
  if (!markdown || !markdown.trim()) return null;
  const pickHexNear = (patterns: RegExp[]): string | undefined => {
    for (const re of patterns) {
      const m = markdown.match(re);
      if (m?.[1] && /^#[0-9a-fA-F]{6}$/.test(m[1])) return m[1];
    }
    return undefined;
  };

  const allHexes = Array.from(new Set(markdown.match(/#[0-9a-fA-F]{6}\b/g) || []));
  if (allHexes.length === 0) return null;

  const bg =
    pickHexNear([
      /(?:canvas|background|--bg|`bg`)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i,
      /\*\*Background\*\*[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i,
    ]) || allHexes[0];

  const parsedBg = parseColorToRgba(bg);
  const isDark = parsedBg ? getRelativeLuminance(parsedBg) < 0.45 : false;

  const surface =
    pickHexNear([/(?:surface|card|--surface)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i]) ||
    (isDark ? "#14161B" : "#F5F5F7");

  const primary =
    pickHexNear([
      /(?:primary\s*(?:accent|color|cta)?|--primary|`primary`)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i,
      /(?:brand|signature|cta)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i,
    ]) ||
    allHexes.find((h) => h.toLowerCase() !== bg.toLowerCase() && h.toLowerCase() !== surface.toLowerCase()) ||
    bg;

  const accent =
    pickHexNear([/(?:secondary\s*accent|accent|--accent|`accent`)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i]) ||
    primary;

  const text =
    pickHexNear([/(?:primary\s*text|foreground|--text|`text`|ink)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i]) ||
    (isDark ? "#F8FAFC" : "#111827");

  const muted =
    pickHexNear([/(?:muted|secondary\s*text|--muted|`muted`)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i]) ||
    (isDark ? "#94A3B8" : "#64748B");

  const border =
    pickHexNear([/(?:border|divider|hairline|--border|`border`)[^\n#]{0,40}(#[0-9a-fA-F]{6})\b/i]) ||
    (isDark ? "#262830" : "#E5E7EB");

  const primaryFg =
    pickHexNear([/(?:primaryFg|primary-fg|foreground\s*`?#|button\s*text)[^\n#]{0,30}(#[0-9a-fA-F]{6})\b/i]) ||
    "#FFFFFF";

  const tokens = enforceThemeContrast({
    primary,
    primaryFg,
    primaryHover: primary,
    secondary: surface,
    secondaryFg: text,
    accent,
    accentFg: primaryFg,
    bg,
    surface,
    elevatedSurface: surface,
    text,
    muted,
    border,
    inputBg: isDark ? "#1B1E26" : "#FFFFFF",
    focusRing: primary,
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
    info: primary,
    gradientFrom: primary,
    gradientTo: accent,
    shadowColor: isDark ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.08)",
    overlayColor: isDark ? "rgba(0,0,0,0.72)" : "rgba(15,23,42,0.45)",
  });

  return {
    id: `designmd-${Date.now()}`,
    name: `${label} (DESIGN.md)`,
    mode: isDark ? "dark" : "light",
    isAuto: false,
    tokens,
  };
}

export function synthesizeThemePatchFromPlan(
  plan: string
): { mode: "light" | "dark"; name: string; tokens: Record<string, string> } | undefined {
  if (!plan) return undefined;
  const pickHex = (key: string): string | undefined => {
    const re = new RegExp(`(?:\`?${key}\`?|\\*\\*${key}\\*\\*)[^#\\n]{0,24}(#[0-9a-fA-F]{6})\\b`, "i");
    return plan.match(re)?.[1];
  };
  const bg = pickHex("bg") || pickHex("background");
  const primary = pickHex("primary");
  if (!bg && !primary) return undefined;
  const surface = pickHex("surface") || bg;
  const text = pickHex("text");
  const muted = pickHex("muted");
  const border = pickHex("border");
  const accent = pickHex("accent") || primary;
  const primaryFg = pickHex("primaryFg") || pickHex("primary-fg");
  const isDarkBg = (hex?: string) => {
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
  };
  const mode: "light" | "dark" = isDarkBg(bg) ? "dark" : "light";
  const tokens: Record<string, string> = {};
  if (bg) tokens.bg = bg;
  if (surface) tokens.surface = surface;
  if (surface) tokens.elevatedSurface = surface;
  if (primary) {
    tokens.primary = primary;
    tokens.primaryHover = primary;
  }
  if (primaryFg) tokens.primaryFg = primaryFg;
  if (accent) tokens.accent = accent;
  if (text) tokens.text = text;
  if (muted) tokens.muted = muted;
  if (border) tokens.border = border;
  const safeTokens = enforceThemeContrast(tokens);
  const brandName =
    plan.match(/\*\*Brand Name:\*\*\s*([^\n(]+)/i)?.[1]?.trim() || "AI Brand Palette";
  return { mode, name: brandName, tokens: safeTokens as Record<string, string> };
}

export function findFirstCompileError(
  files: GeneratedFiles
): { path: string; message: string; snippet: string } | null {
  const keys = Object.keys(files);
  if (keys.length > 0 && !keys.some((k) => /^\/?(?:App|app\/page)\.(?:tsx?|jsx?)$/i.test(k))) {
    return {
      path: "/App.tsx",
      message: "Missing required entry file /App.tsx (export default function App()).",
      snippet: "",
    };
  }
  const knownPaths = new Set<string>([...KIT_PATHS]);
  for (const k of keys) {
    knownPaths.add(k.startsWith("/") ? k : `/${k}`);
  }
  const hasModule = (fromFile: string, specifier: string): boolean => {
    if (!specifier.startsWith(".")) return true;
    const dirParts = fromFile.split("/").slice(0, -1).filter(Boolean);
    for (const seg of specifier.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") dirParts.pop();
      else dirParts.push(seg);
    }
    const base = `/${dirParts.join("/")}`;
    const candidates = [
      base,
      `${base}.ts`,
      `${base}.tsx`,
      `${base}.js`,
      `${base}.jsx`,
      `${base}/index.ts`,
      `${base}/index.tsx`,
    ];
    return candidates.some((c) => knownPaths.has(c));
  };

  for (const [rawPath, source] of Object.entries(files)) {
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    if (KIT_PATHS.has(path) || !/\.(tsx?|jsx?)$/.test(path)) continue;
    try {
      transform(source, {
        transforms: ["typescript", "jsx", "imports"],
        jsxRuntime: "classic",
        filePath: path,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const snippet = source.split("\n").slice(0, 25).join("\n");
      return { path, message: `${path}: ${msg}`, snippet };
    }
    const importRegex = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"](\.[^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = importRegex.exec(source)) !== null) {
      const spec = m[1];
      if (!hasModule(path, spec)) {
        const snippet = source.split("\n").slice(0, 25).join("\n");
        return {
          path,
          message: `${path}: Cannot find module '${spec}'. Either create the missing file or inline/remove the import.`,
          snippet,
        };
      }
    }
  }
  return null;
}
