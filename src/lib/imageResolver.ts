import type { GeneratedFiles } from "./types";

/**
 * Dynamic Image Search Resolver with Palette & Mood Matching:
 * - Derives a photographic mood profile from /theme.css (--bg, --accent), aesthetic, and prompt.
 * - Uses UNSPLASH_ACCESS_KEY or PEXELS_API_KEY if configured in env.
 * - Falls back to Openverse (WordPress / Creative Commons official public photo API,
 *   category=photograph, zero API key required) and Wikimedia Commons, ranking results
 *   by both subject relevance AND photographic mood/lighting cohesion.
 */

export type ImageMoodId =
  | "warm-editorial"
  | "dark-moody"
  | "clean-architectural"
  | "organic-daylight"
  | "vibrant-studio";

export interface ImageMoodProfile {
  id: ImageMoodId;
  querySuffix: string;
  unsplashColor?: string;
  rankingKeywords: string[];
  antiKeywords: string[];
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function deriveImageMoodProfile(opts: {
  themeCss?: string;
  aesthetic?: string;
  themeMode?: "light" | "dark" | "auto";
  photographyStyle?: string;
  prompt?: string;
}): ImageMoodProfile {
  const combined = `${opts.aesthetic || ""} ${opts.photographyStyle || ""} ${opts.prompt || ""}`.toLowerCase();

  let bgHex = "";
  if (opts.themeCss) {
    const m = opts.themeCss.match(/--bg\s*:\s*(#[0-9a-f]{3,6})\b/i);
    if (m?.[1]) bgHex = m[1];
  }
  const bgRgb = bgHex ? parseHexRgb(bgHex) : null;
  const bgLum = bgRgb ? relativeLuminance(bgRgb) : null;
  const isDarkBg =
    bgLum !== null
      ? bgLum < 0.22
      : opts.themeMode === "dark" ||
        /\b(dark|noir|oled|cyber|futuristic|low-key|obsidian|midnight|moody)\b/i.test(combined);
  const isWarmBg =
    bgRgb !== null
      ? bgRgb[0] >= bgRgb[2] + 3 && bgRgb[1] >= bgRgb[2] && (bgLum ?? 1) >= 0.22
      : /\b(warm|cream|ivory|sand|beige|bakery|pastry|coffee|roastery|luxury|editorial|hospitality|gold|brass|artisan)\b/i.test(
          combined
        );
  const isOrganic =
    /\b(organic|botanical|wellness|spa|matcha|tea|skincare|floral|eco|sustainable|nature)\b/i.test(
      combined
    );
  const isVibrant =
    /\b(playful|vibrant|neon|pop|festival|gaming|youth|streetwear|energetic|colorful)\b/i.test(
      combined
    );

  if (isDarkBg) {
    return {
      id: "dark-moody",
      querySuffix: "dark moody",
      rankingKeywords: [
        "dark",
        "moody",
        "shadow",
        "night",
        "studio",
        "dramatic",
        "black",
        "noir",
        "contrast",
        "cinematic",
      ],
      antiKeywords: ["pastel", "bright-white", "cartoon", "clipart", "vector"],
    };
  }

  if (isOrganic) {
    return {
      id: "organic-daylight",
      querySuffix: "natural daylight",
      rankingKeywords: [
        "natural",
        "daylight",
        "soft",
        "organic",
        "sunlight",
        "botanical",
        "minimal",
        "warm",
        "linen",
      ],
      antiKeywords: ["neon", "cyberpunk", "fluorescent", "industrial"],
    };
  }

  if (isWarmBg) {
    return {
      id: "warm-editorial",
      querySuffix: "warm minimalist",
      rankingKeywords: [
        "warm",
        "minimal",
        "minimalist",
        "editorial",
        "beige",
        "cream",
        "neutral",
        "daylight",
        "architecture",
        "soft",
        "sand",
        "wood",
      ],
      antiKeywords: ["neon", "cyberpunk", "fluorescent", "oversaturated", "cartoon"],
    };
  }

  if (isVibrant) {
    return {
      id: "vibrant-studio",
      querySuffix: "studio lighting",
      rankingKeywords: ["studio", "crisp", "color", "vibrant", "modern", "clean"],
      antiKeywords: ["vintage", "sepia", "grainy", "faded"],
    };
  }

  return {
    id: "clean-architectural",
    querySuffix: "minimalist daylight",
    rankingKeywords: [
      "minimal",
      "minimalist",
      "clean",
      "architectural",
      "daylight",
      "modern",
      "neutral",
      "monochrome",
      "crisp",
    ],
    antiKeywords: ["neon", "cluttered", "cartoon", "clipart"],
  };
}

function scoreMoodMeta(metaLower: string, mood?: ImageMoodProfile): number {
  if (!mood) return 0;
  let score = 0;
  for (const kw of mood.rankingKeywords) {
    if (metaLower.includes(kw)) score += 2;
  }
  for (const anti of mood.antiKeywords) {
    if (metaLower.includes(anti)) score -= 2;
  }
  return score;
}

const IMAGE_CACHE = new Map<string, { urls: string[]; ts: number }>();
const IMAGE_CACHE_TTL_MS = 30 * 60 * 1000;

function optimizeImageUrlForWeb(url: string): string {
  if (/images\.unsplash\.com\//i.test(url) && !/[?&]w=\d+/i.test(url)) {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}w=1080&q=75&auto=format&fit=crop`;
  }
  return url;
}

async function searchWikimediaFallback(
  query: string,
  limit: number,
  mood?: ImageMoodProfile
): Promise<string[]> {
  try {
    const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=${Math.max(limit * 3, 8)}&prop=imageinfo&iiprop=url|mime&iiurlwidth=960&format=json&origin=*`;
    const isBrowser = typeof window !== "undefined";
    const r = await fetch(endpoint, {
      ...(isBrowser
        ? {}
        : { headers: { "User-Agent": "OrrivStudio/1.0 (https://orriv.msriraghuram.workers.dev)" } }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return [];
    const j = (await r.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: { thumburl?: string; url?: string; mime?: string }[];
          }
        >;
      };
    };
    const pages = Object.values(j.query?.pages || {});
    return pages
      .filter((p) => {
        const mime = p.imageinfo?.[0]?.mime || "";
        const title = p.title || "";
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mime)) return false;
        if (/\b(diagram|chart|map|logo|icon|flag|coat_of_arms)\b/i.test(title)) return false;
        if (
          !/\b(animal|wildlife|pet|dog|cat|bird|monkey|zoo|safari|nature|fauna)\b/i.test(query) &&
          /\b(monkey|langur|macaque|baboon|gorilla|chimp|orangutan|lemur|wildlife|mammal|bird|duck|owl|eagle|insect|spider|reptile|frog|fish|shark|whale|horse|cow|sheep|goat|deer|bear|wolf|fox|lion|tiger|elephant|zoo|fauna)\b/i.test(
            title
          )
        ) {
          return false;
        }
        return true;
      })
      .map((p) => ({
        url: p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url || "",
        moodScore: scoreMoodMeta((p.title || "").toLowerCase(), mood),
      }))
      .filter((x) => /^https?:\/\//i.test(x.url))
      .sort((a, b) => b.moodScore - a.moodScore)
      .map((x) => x.url)
      .slice(0, limit);
  } catch {
    return [];
  }
}

export async function resolveTopicImages(
  prompt: string,
  limit = 4,
  keys?: { unsplashKey?: string; pexelsKey?: string; mood?: ImageMoodProfile }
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

  const mood = keys?.mood;
  const cacheKey = `${query.toLowerCase()}::${limit}::${mood?.id || "neutral"}::${keys?.unsplashKey ? "u" : ""}${keys?.pexelsKey ? "p" : ""}`;
  const cached = IMAGE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < IMAGE_CACHE_TTL_MS) {
    return cached.urls;
  }
  const cacheAndReturn = (urls: string[]) => {
    const optimized = urls.map(optimizeImageUrlForWeb);
    if (optimized.length > 0) {
      if (IMAGE_CACHE.size >= 120) IMAGE_CACHE.clear();
      IMAGE_CACHE.set(cacheKey, { urls: optimized, ts: Date.now() });
    }
    return optimized;
  };

  const envUnsplash =
    typeof process !== "undefined" ? process.env?.UNSPLASH_ACCESS_KEY || "" : "";
  const unsplashKey = (keys?.unsplashKey || envUnsplash).trim();
  if (unsplashKey) {
    const unsplashQueries = mood?.querySuffix ? [`${query} ${mood.querySuffix}`, query] : [query];
    for (const uq of unsplashQueries) {
      try {
        const colorParam = mood?.unsplashColor ? `&color=${encodeURIComponent(mood.unsplashColor)}` : "";
        const r = await fetch(
          `https://api.unsplash.com/search/photos?query=${encodeURIComponent(uq)}&per_page=${limit}&orientation=landscape${colorParam}`,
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
  }

  const envPexels =
    typeof process !== "undefined" ? process.env?.PEXELS_API_KEY || "" : "";
  const pexelsKey = (keys?.pexelsKey || envPexels).trim();
  if (pexelsKey) {
    const pexelsQueries = mood?.querySuffix ? [`${query} ${mood.querySuffix}`, query] : [query];
    for (const pq of pexelsQueries) {
      try {
        const r = await fetch(
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(pq)}&per_page=${limit}&orientation=landscape`,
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
    "portrait",
    "minimalist",
    "editorial",
    "creative",
    "interior",
    "person",
    "background",
    "hero",
    "banner",
    "showcase",
  ]);
  if (words.length >= 1) {
    const lastWord = words[words.length - 1].toLowerCase();
    if (lastWord.length >= 4 && !genericTailWords.has(lastWord)) {
      addQ(lastWord);
    }
  }

  const attempts = candidateQueries.slice(0, 2).map((q, idx) =>
    idx === 0
      ? `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${Math.max(limit, 10)}&category=photograph&aspect_ratio=wide`
      : `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${Math.max(limit, 10)}&category=photograph`
  );

  const wantsPerson =
    /\b(portrait|person|people|woman|women|man|men|face|headshot|team|chef|founder|doctor|barista|client|driver|model|developer|designer|architect)\b/i.test(
      query
    );
  const wantsAnimal =
    /\b(animal|animals|wildlife|pet|pets|dog|cat|bird|monkey|zoo|safari|fauna)\b/i.test(
      query
    );
  const archivalNoiseRe =
    /\b(postcard|archive|steamship|engraving|drawing|sketch|diagram|chart|map|second\s*life|secondlife|avatar|virtual\s*world|sims|3d\s*render|doll|mannequin|18\d\d|19[0-5]\d)\b/i;
  const personNoiseRe =
    /\b(portrait\s+of|mrs\.|mr\.|miss\s+|lady\s+|selfie|woman|female|girl)\b/i;
  const animalNoiseRe =
    /\b(monkey|langur|macaque|baboon|gorilla|chimp|orangutan|lemur|wildlife|mammal|rodent|squirrel|bird|duck|owl|eagle|insect|beetle|spider|butterfly|reptile|lizard|frog|toad|fish|shark|whale|horse|donkey|cow|bull|sheep|goat|pig|deer|elk|bear|wolf|fox|lion|tiger|leopard|elephant|giraffe|zebra|zoo|fauna)\b/i;

  const meaningfulTerms = words
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 3 && !genericTailWords.has(w));

  const isBrowser = typeof window !== "undefined";
  for (const endpoint of attempts) {
    try {
      const r = await fetch(endpoint, {
        headers: isBrowser
          ? { Accept: "application/json" }
          : { Accept: "application/json", "User-Agent": "OrrivStudio/1.0" },
        signal: AbortSignal.timeout(3500),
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
          if (!wantsAnimal && animalNoiseRe.test(meta)) return false;
          if (!wantsPerson && personNoiseRe.test(meta)) return false;
          return true;
        })
        .map((item) => {
          const metaLower = `${item.title || ""} ${(item.tags || []).map((t) => t.name || "").join(" ")}`.toLowerCase();
          const hits = meaningfulTerms.reduce(
            (acc, term) => (metaLower.includes(term) ? acc + 1 : acc),
            0
          );
          const moodScore = scoreMoodMeta(metaLower, mood);
          const preferredUrl =
            item.thumbnail && /^https:\/\//i.test(item.thumbnail)
              ? item.thumbnail
              : item.url || item.thumbnail || "";
          return {
            url: preferredUrl,
            hits,
            moodScore,
            width: item.width || 0,
          };
        })
        .filter((x) => Boolean(x.url && /^https?:\/\//i.test(x.url)))
        .filter((x) => meaningfulTerms.length === 0 || x.hits > 0)
        .sort(
          (a, b) =>
            b.hits * 10 + b.moodScore - (a.hits * 10 + a.moodScore) ||
            b.width - a.width
        )
        .map((x) => x.url)
        .slice(0, limit);
      if (scored.length > 0) return cacheAndReturn(scored);
    } catch {
      // try next relaxed query
    }
  }

  const wikiUrls = await searchWikimediaFallback(candidateQueries[0] || query, limit, mood);
  if (wikiUrls.length > 0) return cacheAndReturn(wikiUrls);

  return [];
}

/**
 * Scans generated files for IMAGE_SEARCH("...") calls and resolves each unique
 * query in parallel to a real, palette- & mood-matched photograph URL.
 */
export async function resolveImageSearchCallsInFiles(
  files: GeneratedFiles,
  fallbackPrompt = "",
  keys?: {
    unsplashKey?: string;
    pexelsKey?: string;
    aesthetic?: string;
    themeMode?: "light" | "dark" | "auto";
    photographyStyle?: string;
  }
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

  const themeCss = files["/theme.css"] || files["theme.css"] || "";
  const mood = deriveImageMoodProfile({
    themeCss,
    aesthetic: keys?.aesthetic,
    themeMode: keys?.themeMode,
    photographyStyle: keys?.photographyStyle,
    prompt: fallbackPrompt,
  });
  const resolverKeys = {
    unsplashKey: keys?.unsplashKey,
    pexelsKey: keys?.pexelsKey,
    mood,
  };

  const resolvedMap = new Map<string, string>();
  const usedUrls = new Set<string>();
  const queryList = [...queries].slice(0, 10);
  const extraPool: string[] = [];
  for (let i = 0; i < queryList.length; i += 2) {
    const batch = await Promise.all(
      queryList.slice(i, i + 2).map(async (q) => ({
        q,
        urls: await resolveTopicImages(q, 4, resolverKeys),
      }))
    );
    for (const { q, urls } of batch) {
      const unique = urls.find((u) => !usedUrls.has(u)) || urls[0];
      if (unique) {
        resolvedMap.set(q, unique);
        usedUrls.add(unique);
      }
      for (const u of urls) {
        if (u !== unique) extraPool.push(u);
      }
    }
  }

  let fallbackPool = Array.from(new Set([...resolvedMap.values(), ...extraPool]));
  if (fallbackPool.length === 0 && fallbackPrompt.trim()) {
    fallbackPool = await resolveTopicImages(fallbackPrompt, 6, resolverKeys);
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
