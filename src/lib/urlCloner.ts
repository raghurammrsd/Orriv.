/**
 * Free URL-to-Website Blueprint Extractor (inspired by firecrawl/open-lovable).
 * Safely fetches public HTTP/HTTPS pages and extracts palette, fonts, nav,
 * headings, and key copy without requiring paid Firecrawl or E2B keys.
 */

export interface ClonedSiteContext {
  url: string;
  title: string;
  description: string;
  colors: string[];
  fonts: string[];
  navLinks: string[];
  headings: string[];
  heroCopy: string;
  ogImage?: string;
}

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\])/i;

export function extractTargetUrlFromPrompt(prompt: string): string | null {
  const fullMatch = prompt.match(/https?:\/\/[^\s"'<>)]+/i);
  const rawCandidate = fullMatch
    ? fullMatch[0]
    : (() => {
        const bare = prompt.match(
          /\b(?:clone|copy|replicate|like|from|url|site|website)\s+(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s"'<>)]*)?)/i
        );
        return bare ? `https://${bare[1]}` : null;
      })();
  if (!rawCandidate) return null;
  try {
    const parsed = new URL(rawCandidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (PRIVATE_HOST_RE.test(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchSiteBlueprintFromUrl(
  url: string
): Promise<ClonedSiteContext | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return null;
    }

    const rawHtml = (await res.text()).slice(0, 600000);

    const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? stripTags(titleMatch[1]).slice(0, 120) : url;

    const descMatch =
      rawHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      rawHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i) ||
      rawHtml.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
    const description = descMatch ? descMatch[1].trim().slice(0, 220) : "";

    const ogImgMatch = rawHtml.match(
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
    );
    const ogImage = ogImgMatch?.[1]?.trim();

    // Extract top hex colors from inline styles & theme-color
    const hexMatches = rawHtml.match(/#[0-9a-fA-F]{6}\b/g) || [];
    const hexCounts = new Map<string, number>();
    for (const h of hexMatches) {
      const norm = h.toLowerCase();
      hexCounts.set(norm, (hexCounts.get(norm) || 0) + 1);
    }
    const colors = [...hexCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([c]) => c);

    // Extract font families from CSS and Google Fonts <link>
    const cssFonts = [...rawHtml.matchAll(/font-family:\s*([^;}{"']+)/gi)].map((m) =>
      m[1].split(",")[0].replace(/["']/g, "").trim()
    );
    const gfFonts = [...rawHtml.matchAll(/fonts\.googleapis\.com\/css2?\?[^"']*family=([^:&"']+)/gi)].map(
      (m) => decodeURIComponent(m[1]).replace(/\+/g, " ").trim()
    );
    const fonts = [...new Set([...gfFonts, ...cssFonts].filter((f) => f && f.length < 32))].slice(0, 4);

    // Extract nav links from <nav> or fallback to <header>
    const navSection =
      rawHtml.match(/<nav[\s\S]*?<\/nav>/i)?.[0] ||
      rawHtml.match(/<header[\s\S]*?<\/header>/i)?.[0] ||
      "";
    const navLinks = [...navSection.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t.length >= 2 && t.length <= 24)
      .slice(0, 6);

    // Extract headings
    const headings = [...rawHtml.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t.length >= 3 && t.length <= 120)
      .slice(0, 8);

    // Extract hero/intro copy
    const paragraphs = [...rawHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t.length >= 25 && t.length <= 260)
      .slice(0, 3);

    return {
      url,
      title,
      description,
      colors,
      fonts,
      navLinks,
      headings,
      heroCopy: paragraphs.join(" | ").slice(0, 500),
      ogImage,
    };
  } catch {
    return null;
  }
}
