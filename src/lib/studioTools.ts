import type { GeneratedFiles, ThemeConfig } from "./types";
import type { LiveDomAudit } from "./quality/quality-types";
import { getContrastRatio, normalizeHex, suggestAccessibleForeground } from "./colorMath";

export interface DiffLine {
  type: "same" | "add" | "del";
  text: string;
}

export function computeSimpleDiff(before: string, after: string): DiffLine[] {
  const aLines = before.split("\n");
  const bLines = after.split("\n");
  const out: DiffLine[] = [];
  const maxLen = Math.max(aLines.length, bLines.length);
  for (let i = 0; i < maxLen && out.length < 180; i++) {
    const a = aLines[i];
    const b = bLines[i];
    if (a === b && a !== undefined) {
      out.push({ type: "same", text: a });
    } else {
      if (a !== undefined) out.push({ type: "del", text: a });
      if (b !== undefined) out.push({ type: "add", text: b });
    }
  }
  return out;
}

export interface DependencyNode {
  id: string;
  label: string;
  imports: string[];
  lines: number;
}

export function buildDependencyGraph(files: GeneratedFiles): DependencyNode[] {
  const paths = Object.keys(files).map((p) => (p.startsWith("/") ? p : `/${p}`));
  const pathSet = new Set(paths);
  return paths.map((p) => {
    const content = files[p] || files[p.replace(/^\//, "")] || "";
    const imports: string[] = [];
    const matches = content.matchAll(/from\s+["']([^"']+)["']/g);
    for (const m of matches) {
      const req = m[1];
      if (req.startsWith(".")) {
        const clean = req.replace(/^\.\//, "/");
        const resolved =
          paths.find(
            (cand) =>
              cand === clean ||
              cand === `${clean}.ts` ||
              cand === `${clean}.tsx`
          ) || req;
        if (!imports.includes(resolved)) imports.push(resolved);
      } else if (!imports.includes(req)) {
        imports.push(req);
      }
    }
    return {
      id: p,
      label: p.replace(/^\//, ""),
      imports: imports.filter((i) => pathSet.has(i) || !i.startsWith("/")),
      lines: content.split("\n").length,
    };
  });
}

export interface SeoConfig {
  title: string;
  description: string;
  siteUrl: string;
  ogImage: string;
}

export interface AuditSummary {
  seoScore: number;
  perfScore: number;
  a11yScore: number;
  seoFindings: string[];
  perfFindings: string[];
  a11yFindings: string[];
}

export function auditSeoPerfA11y(
  files: GeneratedFiles,
  seo: SeoConfig,
  themeConfig: ThemeConfig,
  domAudit: LiveDomAudit | null
): AuditSummary {
  const allCode = Object.values(files).join("\n");
  const seoFindings: string[] = [];
  const perfFindings: string[] = [];
  const a11yFindings: string[] = [];

  let seoScore = 100;
  if (!seo.title.trim() || seo.title.length < 10) {
    seoScore -= 20;
    seoFindings.push("Page <title> is too short (recommend 30-60 chars).");
  }
  if (!seo.description.trim() || seo.description.length < 40) {
    seoScore -= 20;
    seoFindings.push("Meta description should be 50-160 characters.");
  }
  if (!/<h1\b/i.test(allCode)) {
    seoScore -= 20;
    seoFindings.push("No primary <h1> heading detected in JSX.");
  }

  let perfScore = 100;
  const totalBytes = Object.values(files).reduce((a, b) => a + b.length, 0);
  if (totalBytes > 120_000) {
    perfScore -= 15;
    perfFindings.push(`Large generated source bundle (${Math.round(totalBytes / 1024)} KB).`);
  }
  if (/<img\b(?![^>]*loading=)/i.test(allCode)) {
    perfScore -= 10;
    perfFindings.push("Consider adding loading=\"lazy\" to below-the-fold <img> tags.");
  }
  if (domAudit && domAudit.brokenImages > 0) {
    perfScore -= 20;
    perfFindings.push(`${domAudit.brokenImages} image(s) failed to load.`);
  }

  let a11yScore = 100;
  const contrast = getContrastRatio(themeConfig.tokens.text, themeConfig.tokens.bg);
  if (contrast < 4.5) {
    a11yScore -= 20;
    a11yFindings.push(`Text/background contrast is ${contrast.toFixed(2)}:1 (AA target >= 4.5:1).`);
  }
  if (domAudit && domAudit.unlabeledIconButtons > 0) {
    a11yScore -= 15;
    a11yFindings.push(`${domAudit.unlabeledIconButtons} icon button(s) missing aria-label.`);
  }
  if (/<img\b(?![^>]*alt=)/i.test(allCode)) {
    a11yScore -= 15;
    a11yFindings.push("Some <img> elements are missing alt attributes.");
  }

  return {
    seoScore: Math.max(0, seoScore),
    perfScore: Math.max(0, perfScore),
    a11yScore: Math.max(0, a11yScore),
    seoFindings,
    perfFindings,
    a11yFindings,
  };
}

export function buildSitemapXml(seo: SeoConfig): string {
  const base = (seo.siteUrl || "https://example.com").replace(/\/$/, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
}

export function buildStructuredDataJson(seo: SeoConfig): string {
  return JSON.stringify(
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: seo.title,
      description: seo.description,
      url: seo.siteUrl || "https://example.com",
    },
    null,
    2
  );
}

export interface ApiEndpointConfig {
  id: string;
  name: string;
  method: "GET" | "POST";
  url: string;
}

export function generateApiClientCode(endpoints: ApiEndpointConfig[]): string {
  const fns = endpoints
    .map((ep) => {
      const fnName =
        ep.name.replace(/[^a-zA-Z0-9]/g, "") || `fetch${ep.id}`;
      return `export async function ${fnName}(payload?: Record<string, unknown>) {
  const res = await fetch(${JSON.stringify(ep.url)}, {
    method: ${JSON.stringify(ep.method)},
    headers: { "Content-Type": "application/json" },${
      ep.method === "POST"
        ? "\n    body: payload ? JSON.stringify(payload) : undefined,"
        : ""
    }
  });
  if (!res.ok) throw new Error(\`API error: \${res.status}\`);
  return res.json();
}`;
    })
    .join("\n\n");
  return `// Auto-generated by Orriv Live API Integration\n${fns}\n`;
}

export function parseFigmaTokensToTheme(
  rawJson: string,
  baseTheme: ThemeConfig
): { theme: ThemeConfig; summary: string } {
  const parsed = JSON.parse(rawJson) as Record<string, unknown>;
  const findHex = (keys: string[]): string | null => {
    for (const k of keys) {
      const val = parsed[k];
      if (typeof val === "string") {
        const hex = normalizeHex(val);
        if (hex) return hex;
      }
      if (val && typeof val === "object" && "value" in val) {
        const hex = normalizeHex(String((val as { value: unknown }).value));
        if (hex) return hex;
      }
    }
    return null;
  };

  const primary = findHex(["primary", "brand", "colorPrimary", "accent"]) || baseTheme.tokens.primary;
  const bg = findHex(["bg", "background", "canvas"]) || baseTheme.tokens.bg;
  const surface = findHex(["surface", "card", "secondaryBg"]) || baseTheme.tokens.surface;
  const accent = findHex(["accent", "highlight", "secondary"]) || baseTheme.tokens.accent;
  const text = findHex(["text", "foreground", "ink"]) || suggestAccessibleForeground(bg);

  return {
    theme: {
      ...baseTheme,
      id: `figma-${Date.now()}`,
      name: String(parsed.name || "Figma Imported System"),
      isAuto: false,
      tokens: {
        ...baseTheme.tokens,
        primary,
        primaryFg: suggestAccessibleForeground(primary),
        bg,
        surface,
        accent,
        accentFg: suggestAccessibleForeground(accent),
        text,
      },
    },
    summary: `Imported Figma tokens (primary ${primary}, bg ${bg}, surface ${surface}, accent ${accent})`,
  };
}

export async function fetchGithubRepoFiles(
  repo: string,
  branch = "main",
  token?: string
): Promise<GeneratedFiles> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (token?.trim()) headers.Authorization = `Bearer ${token.trim()}`;
  const treeRes = await fetch(
    `https://api.github.com/repos/${repo.trim()}/git/trees/${branch.trim()}?recursive=1`,
    { headers }
  );
  if (!treeRes.ok) {
    throw new Error(`GitHub API returned HTTP ${treeRes.status}`);
  }
  const treeJson = (await treeRes.json()) as {
    tree?: { path: string; type: string }[];
  };
  const targetFiles = (treeJson.tree || [])
    .filter(
      (f) =>
        f.type === "blob" &&
        /\.(tsx?|css)$/.test(f.path) &&
        f.path.startsWith("src/")
    )
    .slice(0, 12);

  const imported: GeneratedFiles = {};
  for (const f of targetFiles) {
    const rawRes = await fetch(
      `https://raw.githubusercontent.com/${repo.trim()}/${branch.trim()}/${f.path}`,
      { headers: token?.trim() ? { Authorization: `Bearer ${token.trim()}` } : undefined }
    );
    if (rawRes.ok) {
      const cleanPath = `/${f.path.replace(/^src\//, "")}`;
      imported[cleanPath] = await rawRes.text();
    }
  }
  if (Object.keys(imported).length === 0) {
    throw new Error("No src/*.ts or src/*.tsx files found in repository.");
  }
  return imported;
}

export async function pushFilesToGithub(params: {
  repo: string;
  branch: string;
  token: string;
  commitMessage: string;
  files: GeneratedFiles;
  extraFiles?: Record<string, string>;
}): Promise<number> {
  const cleanRepo = params.repo
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
  const branch = params.branch.trim() || "main";
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${params.token.trim()}`,
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const ghFetch = async (url: string, init?: RequestInit) => {
    const res = await fetch(url, { ...init, headers: { ...headers, ...(init?.headers || {}) } });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const j = (await res.json()) as { message?: string };
        if (j?.message) detail = `${detail}: ${j.message}`;
      } catch {
        // ignore parse errors
      }
      throw new Error(detail);
    }
    return res.json();
  };

  // Build full file map (src/* + optional root Vite scaffold files)
  const allEntries: [string, string][] = [];
  for (const [rawPath, content] of Object.entries(params.files)) {
    allEntries.push([`src/${rawPath.replace(/^\//, "")}`, content]);
  }
  if (params.extraFiles) {
    for (const [p, content] of Object.entries(params.extraFiles)) {
      allEntries.push([p.replace(/^\//, ""), content]);
    }
  }

  // Ensure branch ref exists (handles empty repos cleanly)
  let headCommitSha: string | null = null;
  const refRes = await fetch(
    `https://api.github.com/repos/${cleanRepo}/git/ref/heads/${encodeURIComponent(branch)}`,
    { headers }
  );
  if (refRes.ok) {
    const refJson = (await refRes.json()) as { object?: { sha?: string } };
    headCommitSha = refJson.object?.sha || null;
  } else if (refRes.status === 404 || refRes.status === 409) {
    const initRes = await fetch(
      `https://api.github.com/repos/${cleanRepo}/contents/README.md`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: "chore: initialize repository from Orriv",
          content: btoa("# Orriv Generated App\n"),
        }),
      }
    );
    if (!initRes.ok) {
      let msg = `HTTP ${initRes.status}`;
      try {
        const j = (await initRes.json()) as { message?: string };
        if (j?.message) msg = `${msg}: ${j.message}`;
      } catch {}
      throw new Error(`Failed initializing ${cleanRepo}: ${msg}`);
    }
    const afterInit = (await ghFetch(
      `https://api.github.com/repos/${cleanRepo}/git/ref/heads/${encodeURIComponent(branch)}`
    ).catch(async () => {
      const repoMeta = (await ghFetch(
        `https://api.github.com/repos/${cleanRepo}`
      )) as { default_branch?: string };
      return ghFetch(
        `https://api.github.com/repos/${cleanRepo}/git/ref/heads/${encodeURIComponent(
          repoMeta.default_branch || "main"
        )}`
      );
    })) as { object?: { sha?: string } };
    headCommitSha = afterInit.object?.sha || null;
  } else {
    let msg = `HTTP ${refRes.status}`;
    try {
      const j = (await refRes.json()) as { message?: string };
      if (j?.message) msg = `${msg}: ${j.message}`;
    } catch {}
    throw new Error(`GitHub auth/repo check failed: ${msg}`);
  }

  if (!headCommitSha) {
    throw new Error(`Could not resolve branch HEAD for ${cleanRepo}@${branch}`);
  }

  const commitObj = (await ghFetch(
    `https://api.github.com/repos/${cleanRepo}/git/commits/${headCommitSha}`
  )) as { tree?: { sha?: string } };
  const baseTreeSha = commitObj.tree?.sha;

  // Create blobs in parallel batches of 5 for fast atomic commit
  const treeItems: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];
  for (let i = 0; i < allEntries.length; i += 5) {
    const batch = allEntries.slice(i, i + 5);
    const created = await Promise.all(
      batch.map(async ([path, content]) => {
        const blob = (await ghFetch(
          `https://api.github.com/repos/${cleanRepo}/git/blobs`,
          {
            method: "POST",
            body: JSON.stringify({ content, encoding: "utf-8" }),
          }
        )) as { sha: string };
        return { path, mode: "100644" as const, type: "blob" as const, sha: blob.sha };
      })
    );
    treeItems.push(...created);
  }

  const newTree = (await ghFetch(
    `https://api.github.com/repos/${cleanRepo}/git/trees`,
    {
      method: "POST",
      body: JSON.stringify({
        ...(baseTreeSha ? { base_tree: baseTreeSha } : {}),
        tree: treeItems,
      }),
    }
  )) as { sha: string };

  const newCommit = (await ghFetch(
    `https://api.github.com/repos/${cleanRepo}/git/commits`,
    {
      method: "POST",
      body: JSON.stringify({
        message: params.commitMessage || "Update from Orriv",
        tree: newTree.sha,
        parents: [headCommitSha],
      }),
    }
  )) as { sha: string };

  await ghFetch(
    `https://api.github.com/repos/${cleanRepo}/git/refs/heads/${encodeURIComponent(branch)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ sha: newCommit.sha, force: false }),
    }
  );

  return allEntries.length;
}
