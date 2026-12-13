import { NextRequest, NextResponse } from "next/server";
import { DESIGN_MD_PRESETS } from "@/design-intelligence/knowledge/designMdPresets";

const GITHUB_CONTENTS_URL =
  "https://api.github.com/repos/VoltAgent/awesome-design-md/contents/design-md";
const CACHE_TTL_MS = 60 * 60 * 1000;

let catalogCache: {
  expiresAt: number;
  brands: { slug: string; name: string }[];
} | null = null;
const markdownCache = new Map<string, { expiresAt: number; markdown: string }>();

function formatSlugLabel(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug")?.trim().toLowerCase() || "";

  if (slug) {
    if (!/^[a-z0-9._-]+$/.test(slug)) {
      return NextResponse.json({ error: "Invalid brand slug" }, { status: 400 });
    }
    const cachedMd = markdownCache.get(slug);
    if (cachedMd && Date.now() < cachedMd.expiresAt) {
      return NextResponse.json(
        { slug, name: formatSlugLabel(slug), markdown: cachedMd.markdown },
        {
          headers: {
            "Cache-Control": "public, max-age=3600, s-maxage=3600",
          },
        }
      );
    }
    const rawUrl = `https://raw.githubusercontent.com/VoltAgent/awesome-design-md/main/design-md/${slug}/DESIGN.md`;
    try {
      const res = await fetch(rawUrl, {
        headers: { "User-Agent": "Orriv-Studio" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Could not load DESIGN.md for ${slug}` },
          { status: 404 }
        );
      }
      const markdown = await res.text();
      markdownCache.set(slug, { expiresAt: Date.now() + CACHE_TTL_MS, markdown });
      return NextResponse.json(
        { slug, name: formatSlugLabel(slug), markdown },
        {
          headers: {
            "Cache-Control": "public, max-age=3600, s-maxage=3600",
          },
        }
      );
    } catch {
      return NextResponse.json(
        { error: "Failed to fetch DESIGN.md from GitHub" },
        { status: 504 }
      );
    }
  }

  if (catalogCache && Date.now() < catalogCache.expiresAt) {
    return NextResponse.json(
      { source: "cache", count: catalogCache.brands.length, brands: catalogCache.brands },
      {
        headers: {
          "Cache-Control": "public, max-age=3600, s-maxage=3600",
        },
      }
    );
  }

  try {
    const res = await fetch(GITHUB_CONTENTS_URL, {
      headers: {
        "User-Agent": "Orriv-Studio",
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const items = (await res.json()) as { name?: string; type?: string }[];
      if (Array.isArray(items)) {
        const brands = items
          .filter((item) => item.type === "dir" && item.name)
          .map((item) => ({
            slug: item.name!,
            name: formatSlugLabel(item.name!),
          }));
        catalogCache = { expiresAt: Date.now() + CACHE_TTL_MS, brands };
        return NextResponse.json(
          { source: "github", count: brands.length, brands },
          {
            headers: {
              "Cache-Control": "public, max-age=3600, s-maxage=3600",
            },
          }
        );
      }
    }
  } catch {
    // fallback to bundled presets below
  }

  const fallback = DESIGN_MD_PRESETS.map((p) => ({
    slug: p.id,
    name: p.name,
  }));
  return NextResponse.json({
    source: "fallback",
    count: fallback.length,
    brands: fallback,
  });
}
