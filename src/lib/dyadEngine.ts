import type { GeneratedFiles, LlmProvider } from "./types";

/**
 * Ported from dyad-sh/dyad (dyad_tag_parser.ts & search_replace_processor.ts)
 * Adapted for Orriv's in-memory GeneratedFiles + Smart Context + Turbo Edits.
 */

export interface SearchReplaceTag {
  path: string;
  content: string;
}

function normalizePath(p: string): string {
  const clean = p.trim().startsWith("/") ? p.trim() : `/${p.trim()}`;
  return clean.startsWith("/src/") ? clean.slice(4) : clean;
}

function normalizeUnicode(str: string): string {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ");
}

export function getSearchReplaceTags(raw: string): SearchReplaceTag[] {
  const regex =
    /<(?:dyad-)?search-replace\s+[^>]*path=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:dyad-)?search-replace>/gi;
  const tags: SearchReplaceTag[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    let content = m[2].trim();
    const lines = content.split("\n");
    if (lines[0]?.startsWith("```")) lines.shift();
    if (lines[lines.length - 1]?.startsWith("```")) lines.pop();
    content = lines.join("\n");
    tags.push({ path: normalizePath(m[1]), content });
  }
  return tags;
}

export function getDeleteFilePaths(raw: string): string[] {
  const regex = /<(?:dyad-)?delete(?:-file)?\s+[^>]*path=["']([^"']+)["'][^>]*\/?>/gi;
  const paths: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    paths.push(normalizePath(m[1]));
  }
  return paths;
}

interface SearchReplaceBlock {
  search: string;
  replace: string;
}

function parseSearchReplaceBlocks(content: string): SearchReplaceBlock[] {
  const blocks: SearchReplaceBlock[] = [];
  const blockRegex = /<<<<<<< SEARCH\r?\n([\s\S]*?)\r?\n=======\r?\n([\s\S]*?)\r?\n>>>>>>> REPLACE/g;
  let m: RegExpExecArray | null;
  while ((m = blockRegex.exec(content)) !== null) {
    blocks.push({ search: m[1], replace: m[2] });
  }
  return blocks;
}

type LineComparator = (fileLine: string, patternLine: string) => boolean;

const MATCHING_PASSES: LineComparator[] = [
  (a, b) => a === b,
  (a, b) => a.trimEnd() === b.trimEnd(),
  (a, b) => a.trim() === b.trim(),
  (a, b) => normalizeUnicode(a.trim()) === normalizeUnicode(b.trim()),
];

/**
 * Cascading 4-pass fuzzy search-and-replace ported from Dyad's search_replace_processor.ts.
 */
export function applyCascadingSearchReplace(
  original: string,
  patchContent: string
): { applied: boolean; content: string } {
  const blocks = parseSearchReplaceBlocks(patchContent);
  if (blocks.length === 0) return { applied: false, content: original };

  let current = original;
  let anyApplied = false;

  for (const block of blocks) {
    const fileLines = current.split(/\r?\n/);
    const searchLines = block.search.split(/\r?\n/);
    const replaceLines = block.replace.split(/\r?\n/);

    let matchedIdx = -1;
    for (const cmp of MATCHING_PASSES) {
      for (let i = 0; i <= fileLines.length - searchLines.length; i++) {
        let ok = true;
        for (let j = 0; j < searchLines.length; j++) {
          if (!cmp(fileLines[i + j], searchLines[j])) {
            ok = false;
            break;
          }
        }
        if (ok) {
          matchedIdx = i;
          break;
        }
      }
      if (matchedIdx !== -1) break;
    }

    if (matchedIdx !== -1) {
      const updated = [
        ...fileLines.slice(0, matchedIdx),
        ...replaceLines,
        ...fileLines.slice(matchedIdx + searchLines.length),
      ];
      current = updated.join("\n");
      anyApplied = true;
    }
  }

  return { applied: anyApplied, content: current };
}

/**
 * Smart Context Filter (inspired by Dyad's smart_context):
 * Selects only the files relevant to the user's edit prompt (+ core entry files)
 * so Gemini & local Ollama stay fast and focused without token bloat.
 */
export function selectSmartContextFiles(
  currentFiles: GeneratedFiles,
  userPrompt: string,
  kitPaths: Set<string>,
  maxFiles = 6
): { selected: GeneratedFiles; omittedPaths: string[] } {
  const entries = Object.entries(currentFiles).filter(([k]) => !kitPaths.has(k));
  if (entries.length <= maxFiles) {
    return { selected: Object.fromEntries(entries), omittedPaths: [] };
  }

  const tokens = userPrompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const scored = entries.map(([path, content]) => {
    let score = 0;
    const lowerPath = path.toLowerCase();
    const lowerContent = content.toLowerCase();
    if (lowerPath === "/app.tsx" || lowerPath === "/types.ts") score += 100;
    if (
      lowerPath === "/mockdata.ts" &&
      /\b(image|photo|pic|picture|upload|card|car|gallery|product|menu|model)\b/i.test(
        userPrompt
      )
    ) {
      score += 90;
    }
    for (const t of tokens) {
      if (lowerPath.includes(t)) score += 25;
      if (lowerContent.includes(t)) score += 5;
    }
    return { path, content, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const keepCount = Math.min(maxFiles, scored.length);
  const selected: GeneratedFiles = {};
  const omittedPaths: string[] = [];

  scored.forEach((item, idx) => {
    if (idx < keepCount) {
      selected[item.path] = item.content;
    } else {
      omittedPaths.push(item.path);
    }
  });

  return { selected, omittedPaths };
}

/**
 * Applies Dyad-style <search-replace> Turbo Edits and <delete> tags on top of parsed <file> writes.
 */
export function applyDyadTagsToFiles(
  currentFiles: GeneratedFiles | null,
  rawResponse: string | undefined,
  parsedFiles: GeneratedFiles
): GeneratedFiles {
  if (!rawResponse) return parsedFiles;
  const out: GeneratedFiles = { ...parsedFiles };
  const base = currentFiles || {};

  const srTags = getSearchReplaceTags(rawResponse);
  for (const tag of srTags) {
    const source = out[tag.path] ?? base[tag.path];
    if (!source) continue;
    const res = applyCascadingSearchReplace(source, tag.content);
    if (res.applied) {
      out[tag.path] = res.content;
    }
  }

  const deleted = getDeleteFilePaths(rawResponse);
  for (const delPath of deleted) {
    delete out[delPath];
  }

  return out;
}

export type DyadTaskTier =
  | "architect-plan"
  | "initial-build"
  | "exact-replication"
  | "turbo-edit"
  | "auto-fix";

export const PROVIDER_MODEL_TIERS: Record<
  Exclude<LlmProvider, "ollama">,
  { flagship: string[]; fast: string[] }
> = {
  gemini: {
    flagship: [
      "gemini-3.5-flash",
      "gemini-3-flash-preview",
      "gemini-2.5-flash",
      "gemini-3.5-flash-lite",
    ],
    fast: [
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-3-flash-preview",
      "gemini-2.5-flash",
    ],
  },
  openai: {
    flagship: ["gpt-4o", "gpt-4.1", "gpt-4o-mini"],
    fast: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"],
  },
  anthropic: {
    flagship: [
      "claude-sonnet-4-20250514",
      "claude-3-7-sonnet-20250219",
      "claude-3-5-haiku-20241022",
    ],
    fast: [
      "claude-3-5-haiku-20241022",
      "claude-sonnet-4-20250514",
    ],
  },
  groq: {
    // Exclude tiny 6k-TPM models like allam-2-7b; prioritize high-TPM coding/reasoning models
    flagship: [
      "openai/gpt-oss-120b",
      "llama-3.3-70b-versatile",
      "meta-llama/llama-4-scout-17b-16e-instruct",
      "qwen/qwen3-32b",
      "llama-3.1-8b-instant",
    ],
    fast: [
      "openai/gpt-oss-120b",
      "llama-3.1-8b-instant",
      "llama-3.3-70b-versatile",
      "meta-llama/llama-4-scout-17b-16e-instruct",
    ],
  },
  openrouter: {
    flagship: [
      "google/gemini-2.5-flash",
      "anthropic/claude-sonnet-4",
      "openai/gpt-4o",
      "meta-llama/llama-3.3-70b-instruct:free",
    ],
    fast: [
      "google/gemini-2.0-flash-001",
      "openai/gpt-4o-mini",
      "meta-llama/llama-3.3-70b-instruct:free",
    ],
  },
};

export function selectModelsForProviderTask(
  provider: Exclude<LlmProvider, "ollama">,
  tier: DyadTaskTier,
  preferredModel?: string | null
): string[] {
  const cfg = PROVIDER_MODEL_TIERS[provider];
  const base = tier === "turbo-edit" || tier === "auto-fix" ? cfg.fast : cfg.flagship;
  if (!preferredModel) return [...base];
  // Smart Planner Split: when planning architecture and user chose a lite/mini/8b model, try flagship planner first then fall back
  if (
    tier === "architect-plan" &&
    /lite|mini|haiku|8b|instant/i.test(preferredModel) &&
    cfg.flagship[0] &&
    cfg.flagship[0] !== preferredModel
  ) {
    return [cfg.flagship[0], preferredModel, ...base.filter((m) => m !== preferredModel && m !== cfg.flagship[0])];
  }
  return [preferredModel, ...base.filter((m) => m !== preferredModel)];
}

export function selectGeminiModelsForTask(
  tier: DyadTaskTier,
  preferredModel?: string | null
): string[] {
  return selectModelsForProviderTask("gemini", tier, preferredModel);
}

/**
 * Protects Groq free-tier TPM limits and small local models by automatically
 * enabling compact prompt mode when appropriate.
 */
export function shouldUseCompactContext(
  provider: LlmProvider,
  model?: string | null
): boolean {
  if (provider === "groq") return true;
  const m = model || "";
  return Boolean(m.includes("8b") || m.includes("7b") || m.includes(":free"));
}


