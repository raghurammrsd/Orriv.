import type { GeneratedFiles } from "./types";

/**
 * Dynamic Image Search Resolver:
 * - Uses UNSPLASH_ACCESS_KEY or PEXELS_API_KEY if configured in env.
 * - Falls back to Openverse (WordPress / Creative Commons official public photo API,
 *   category=photograph, zero API key required) so generated sites get real editorial
 *   photographs instead of diagrams, SVG screenshots, or mismatched stock.
 */

const IMAGE_CACHE = new Map<string, { urls: string[]; ts: number }>();
const IMAGE_CACHE_TTL_MS = 30 * 60 * 1000;

function optimizeImageUrlForWeb(url: string): string {
  // Downsize multi-megabyte Flickr originals (_b/_h/_k/_o) to crisp 800px (_c.jpg)
  if (/live\.staticflickr\.com\//i.test(url)) {
    return url.replace(/_(?:b|h|k|o)\.(jpg|jpeg|png)$/i, "_c.$1");
  }
  if (/images\.unsplash\.com\//i.test(url) && !/[?&]w=\d+/i.test(url)) {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}w=1080&q=75&auto=format&fit=crop`;
  }
  return url;
}

export async function resolveTopicImages(
  prompt: string,
  limit = 4,
  keys?: { unsplashKey?: string; pexelsKey?: string }
): Promise<string[]> {
  const query = prompt
    .replace(
      /\b(build|create|make|website|web|app|page|landing|using|with|for|me|a|an|the|modern|premium|3d|interactive|clone|remix|layout|colors|sections|from)\b/gi,
      " "
    )
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 6)
    .join(" ");

  if (!query || query.length < 2) return [];

  const cacheKey = `${query.toLowerCase()}::${limit}::${keys?.unsplashKey ? "u" : ""}${keys?.pexelsKey ? "p" : ""}`;
  const cached = IMAGE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < IMAGE_CACHE_TTL_MS) {
    return cached.urls;
  }
  const cacheAndReturn = (urls: string[]) => {
    const optimized = urls.map(optimizeImageUrlForWeb);
    if (optimized.length > 0) {
      if (IMAGE_CACHE.size > 500) IMAGE_CACHE.clear();
      IMAGE_CACHE.set(cacheKey, { urls: optimized, ts: Date.now() });
    }
    return optimized;
  };

  const unsplashKey = (keys?.unsplashKey || process.env.UNSPLASH_ACCESS_KEY || "").trim();
  if (unsplashKey) {
    try {
      const r = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${limit}&orientation=landscape`,
        {
          headers: { Authorization: `Client-ID ${unsplashKey}` },
          signal: AbortSignal.timeout(4500),
        }
      );
      if (r.ok) {
        const j = (await r.json()) as { results?: { urls?: { regular?: string } }[] };
        const urls = (j.results || [])
          .map((item) => item.urls?.regular)
          .filter((u): u is string => Boolean(u));
        if (urls.length > 0) return cacheAndReturn(urls);
      }
    } catch {
      // fall through
    }
  }

  const pexelsKey = (keys?.pexelsKey || process.env.PEXELS_API_KEY || "").trim();
  if (pexelsKey) {
    try {
      const r = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${limit}&orientation=landscape`,
        {
          headers: { Authorization: pexelsKey },
          signal: AbortSignal.timeout(4500),
        }
      );
      if (r.ok) {
        const j = (await r.json()) as { photos?: { src?: { large?: string } }[] };
        const urls = (j.photos || [])
          .map((p) => p.src?.large)
          .filter((u): u is string => Boolean(u));
        if (urls.length > 0) return cacheAndReturn(urls);
      }
    } catch {
      // fall through
    }
  }

  // Zero-key fallback: Openverse official public photograph API with subject-preserving relaxation
  const words = query.split(" ").filter(Boolean);
  const candidateQueries: string[] = [];
  const addQ = (q: string) => {
    const clean = q.trim();
    if (clean.length >= 3 && !candidateQueries.includes(clean)) {
      candidateQueries.push(clean);
    }
  };
  addQ(words.slice(0, 4).join(" "));
  if (words.length >= 3) addQ(words.slice(-3).join(" "));
  if (words.length >= 2) addQ(words.slice(-2).join(" "));
  if (words.length >= 2) addQ(words.slice(0, 2).join(" "));
  const genericTailWords = new Set([
    "film",
    "studio",
    "care",
    "service",
    "services",
    "system",
    "systems",
    "platform",
    "design",
    "work",
    "line",
    "dry",
    "soiled",
    "clean",
    "sanitized",
    "after",
    "before",
    "luxury",
    "modern",
    "custom",
    "bespoke",
  ]);
  if (words.length >= 1) {
    const lastWord = words[words.length - 1].toLowerCase();
    if (lastWord.length >= 4 && !genericTailWords.has(lastWord)) {
      addQ(lastWord);
    }
  }

  const attempts = candidateQueries.slice(0, 3).map((q, idx) =>
    idx === 0
      ? `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${Math.max(limit, 12)}&category=photograph&aspect_ratio=wide`
      : `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${Math.max(limit, 12)}&category=photograph`
  );

  const wantsPerson =
    /\b(portrait|person|people|woman|women|man|men|face|headshot|team|chef|founder|doctor|barista|client|driver|model)\b/i.test(
      query
    );
  const archivalNoiseRe =
    /\b(postcard|archive|steamship|engraving|drawing|sketch|diagram|chart|map|second\s*life|secondlife|avatar|virtual\s*world|sims|3d\s*render|doll|mannequin|18\d\d|19[0-5]\d)\b/i;
  const personNoiseRe =
    /\b(portrait\s+of|mrs\.|mr\.|miss\s+|lady\s+|selfie|woman|female|girl)\b/i;

  const meaningfulTerms = words
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 3 && !genericTailWords.has(w));

  for (const endpoint of attempts) {
    try {
      const r = await fetch(endpoint, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(2800),
      });
      if (!r.ok) continue;
      const j = (await r.json()) as {
        results?: {
          url?: string;
          thumbnail?: string;
          width?: number;
          height?: number;
          title?: string;
          source?: string;
          tags?: { name?: string }[];
        }[];
      };
      const scored = (j.results || [])
        .filter((item) => {
          if (item.width && item.width < 500) return false;
          const title = item.title || "";
          const tagStr = (item.tags || []).map((t) => t.name || "").join(" ");
          const meta = `${title} ${tagStr} ${item.url || ""}`;
          if (archivalNoiseRe.test(meta)) return false;
          if (!wantsPerson && personNoiseRe.test(meta)) return false;
          return true;
        })
        .map((item) => {
          const metaLower = `${item.title || ""} ${(item.tags || []).map((t) => t.name || "").join(" ")}`.toLowerCase();
          const hits = meaningfulTerms.reduce(
            (acc, term) => (metaLower.includes(term) ? acc + 1 : acc),
            0
          );
          return {
            url: item.url || item.thumbnail || "",
            hits,
            width: item.width || 0,
          };
        })
        .filter((x) => Boolean(x.url && /^https?:\/\//i.test(x.url)))
        .filter((x) => meaningfulTerms.length === 0 || x.hits > 0)
        .sort((a, b) => b.hits - a.hits || b.width - a.width)
        .map((x) => x.url)
        .slice(0, limit);
      if (scored.length > 0) return cacheAndReturn(scored);
    } catch {
      // try next relaxed query
    }
  }

  return [];
}

/**
 * Scans generated files for IMAGE_SEARCH("...") calls and resolves each unique
 * query in parallel to a real photograph URL.
 */
export async function resolveImageSearchCallsInFiles(
  files: GeneratedFiles,
  fallbackPrompt = "",
  keys?: { unsplashKey?: string; pexelsKey?: string }
): Promise<GeneratedFiles> {
  const scanRe = /IMAGE_SEARCH\(\s*\\?["']([^"'\\]+)\\?["']\s*\)/g;
  const replaceRe = /(["']?)IMAGE_SEARCH\(\s*\\?["']([^"'\\]+)\\?["']\s*\)\1/g;
  const queries = new Set<string>();
  for (const content of Object.values(files)) {
    let m: RegExpExecArray | null;
    while ((m = scanRe.exec(content)) !== null) {
      if (m[1]?.trim()) queries.add(m[1].trim());
    }
  }
  if (queries.size === 0) return files;

  const resolvedMap = new Map<string, string>();
  const queryList = [...queries].slice(0, 24);
  for (let i = 0; i < queryList.length; i += 10) {
    await Promise.all(
      queryList.slice(i, i + 10).map(async (q) => {
        const urls = await resolveTopicImages(q, 1, keys);
        if (urls[0]) resolvedMap.set(q, urls[0]);
      })
    );
  }

  let fallbackPool = Array.from(resolvedMap.values());
  if (fallbackPool.length === 0 && fallbackPrompt.trim()) {
    fallbackPool = await resolveTopicImages(fallbackPrompt, 4, keys);
  }
  let poolIdx = 0;

  const out: GeneratedFiles = {};
  for (const [path, content] of Object.entries(files)) {
    out[path] = content.replace(replaceRe, (_full, _outerQuote: string, q: string) => {
      const direct = resolvedMap.get(q.trim());
      if (direct) return JSON.stringify(direct);
      if (fallbackPool.length > 0) {
        const picked = fallbackPool[poolIdx % fallbackPool.length];
        poolIdx += 1;
        return JSON.stringify(picked);
      }
      return JSON.stringify("");
    });
  }
  return out;
}
