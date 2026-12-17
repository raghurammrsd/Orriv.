import { transform } from "sucrase";
import { KIT_PATHS } from "./prompts";
import { enforceThemeContrast } from "./colorMath";
import type { GeneratedFiles } from "./types";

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
