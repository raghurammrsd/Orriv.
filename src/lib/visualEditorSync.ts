import { transform } from "sucrase";
import type { GeneratedFiles } from "./types";

export interface VisualElementInfo {
  obId: string;
  tagName: string;
  text: string;
  originalText: string;
  fontSize: string;
  fontWeight: string;
  color: string;
  backgroundColor: string;
  borderRadius: string;
  padding: string;
  textAlign: string;
  translateX: number;
  translateY: number;
  src?: string;
}

export interface PageSectionInfo {
  obId: string;
  tagName: string;
  label: string;
  hidden: boolean;
}

export interface VisualEditPatch {
  obId: string;
  tagName: string;
  originalText: string;
  text?: string;
  fontSize?: string;
  fontWeight?: string;
  color?: string;
  backgroundColor?: string;
  borderRadius?: string;
  padding?: string;
  textAlign?: string;
  translateX?: number;
  translateY?: number;
  src?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function rgbToHex(rgb: string): string {
  if (!rgb || rgb.startsWith("#")) return rgb || "";
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return "";
  const toHex = (n: string) => Number(n).toString(16).padStart(2, "0");
  return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`;
}

export function normalizeComputedColor(color: string): string {
  if (!color || color === "rgba(0, 0, 0, 0)" || color === "transparent") {
    return "";
  }
  return rgbToHex(color);
}

const TAG_ALIAS_MAP: Record<string, string[]> = {
  button: ["button", "Button", "ShimmerButton"],
  a: ["a", "Button"],
  span: ["span", "Badge"],
  h1: ["h1"],
  h2: ["h2"],
  h3: ["h3"],
  p: ["p"],
  div: ["div"],
};

export function applyVisualPatchesToFiles(
  files: GeneratedFiles,
  patches: Record<string, VisualEditPatch>
): {
  updatedFiles: GeneratedFiles;
  modifiedPaths: string[];
  appliedCount: number;
  unappliedPatches: VisualEditPatch[];
} {
  const updatedFiles: GeneratedFiles = { ...files };
  const modifiedPaths: string[] = [];
  let appliedCount = 0;
  const resolvedIds = new Set<string>();

  const patchList = Object.values(patches);

  for (const [filePath, rawContent] of Object.entries(updatedFiles)) {
    if (!/\.(tsx|jsx)$/.test(filePath)) continue;
    let content = rawContent;
    let changed = false;

    for (const p of patchList) {
      let patchApplied = false;
      const orig = p.originalText?.trim();

      if (orig && p.text !== undefined && p.text !== orig) {
        const textRegex = new RegExp(`(>\\s*)${escapeRegExp(orig)}(\\s*<)`);
        if (textRegex.test(content)) {
          content = content.replace(textRegex, `$1${p.text}$2`);
          changed = true;
          patchApplied = true;
        } else if (content.includes(`"${orig}"`)) {
          content = content.replace(`"${orig}"`, JSON.stringify(p.text));
          changed = true;
          patchApplied = true;
        }
      }

      const stylePairs: string[] = [];
      if (p.color) stylePairs.push(`color: ${JSON.stringify(p.color)}`);
      if (p.backgroundColor)
        stylePairs.push(`backgroundColor: ${JSON.stringify(p.backgroundColor)}`);
      if (p.fontSize) stylePairs.push(`fontSize: ${JSON.stringify(p.fontSize)}`);
      if (p.fontWeight)
        stylePairs.push(`fontWeight: ${JSON.stringify(p.fontWeight)}`);
      if (p.borderRadius)
        stylePairs.push(`borderRadius: ${JSON.stringify(p.borderRadius)}`);
      if (p.padding) stylePairs.push(`padding: ${JSON.stringify(p.padding)}`);
      if (p.textAlign)
        stylePairs.push(`textAlign: ${JSON.stringify(p.textAlign)}`);
      if (
        (p.translateX !== undefined && p.translateX !== 0) ||
        (p.translateY !== undefined && p.translateY !== 0)
      ) {
        stylePairs.push(`position: "relative"`);
        stylePairs.push(
          `transform: "translate(${p.translateX || 0}px, ${p.translateY || 0}px)"`
        );
      }

      const anchorText = (p.text ?? orig)?.trim();
      if (stylePairs.length > 0 && anchorText) {
        const candidates = TAG_ALIAS_MAP[p.tagName.toLowerCase()] || [p.tagName];
        const tagGroup = candidates.map(escapeRegExp).join("|");
        const tagPattern = new RegExp(
          `(<(?:${tagGroup})\\b[^>]*)(>[\\s\\S]{0,160}?${escapeRegExp(anchorText)}[\\s\\S]{0,80}?<\\/(?:${tagGroup})>)`
        );
        const match = content.match(tagPattern);
        if (match) {
          const openTag = match[1];
          const styleStr = stylePairs.join(", ");
          const updatedOpen = /style=\{\{/.test(openTag)
            ? openTag.replace(/style=\{\{/, `style={{ ${styleStr}, `)
            : `${openTag} style={{ ${styleStr} }}`;
          content = content.replace(match[0], `${updatedOpen}${match[2]}`);
          changed = true;
          patchApplied = true;
        }
      }

      if (patchApplied) {
        appliedCount++;
        resolvedIds.add(p.obId);
      }
    }

    if (changed) {
      try {
        transform(content, {
          transforms: ["typescript", "jsx", "imports"],
          jsxRuntime: "classic",
          filePath,
        });
        updatedFiles[filePath] = content;
        modifiedPaths.push(filePath);
      } catch {
        // Keep original file if transform fails
      }
    }
  }

  const unappliedPatches = patchList.filter((p) => !resolvedIds.has(p.obId));
  return { updatedFiles, modifiedPaths, appliedCount, unappliedPatches };
}
