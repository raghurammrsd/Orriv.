import type { GeneratedFiles, ThemeConfig } from "./types";
import { themeToCssVariables } from "./colorMath";
import { UI_KIT_FILES } from "./uiKit";

export function buildDeployFileMap(
  projectName: string,
  files: GeneratedFiles,
  themeConfig: ThemeConfig,
  seoMeta?: { title?: string; description?: string; ogImage?: string }
): Record<string, string> {
  const safeName =
    (projectName || "orriv-site")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "") || "orriv-site";
  const pageTitle = (seoMeta?.title || projectName || "Orriv Web App").replace(/"/g, "&quot;");
  const pageDesc = (
    seoMeta?.description || `${projectName || "Modern"} web application built with Orriv Studio.`
  ).replace(/"/g, "&quot;");
  const primaryHex = themeConfig.tokens.primary || "#111827";
  const primaryFg = themeConfig.tokens.primaryFg || "#FFFFFF";
  const initialLetter = (projectName || "O").trim().charAt(0).toUpperCase() || "O";
  const svgFavicon = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${primaryHex}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${primaryFg}" font-family="system-ui,sans-serif" font-weight="700" font-size="32">${initialLetter}</text></svg>`
  );

  const out: Record<string, string> = {
    "package.json": JSON.stringify(
      {
        name: safeName,
        private: true,
        version: "0.1.0",
        type: "module",
        scripts: { dev: "vite", build: "vite build", preview: "vite preview" },
        dependencies: {
          react: "^19.0.0",
          "react-dom": "^19.0.0",
          "lucide-react": "^0.475.0",
          three: "^0.170.0",
          animejs: "^4.0.0",
          "react-aria-components": "^1.5.0",
        },
        devDependencies: {
          "@vitejs/plugin-react": "^4.3.4",
          vite: "^6.0.0",
        },
      },
      null,
      2
    ),
    "vite.config.ts": `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({ plugins: [react()] });
`,
    "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <meta name="description" content="${pageDesc}" />
  <meta property="og:title" content="${pageTitle}" />
  <meta property="og:description" content="${pageDesc}" />
  ${seoMeta?.ogImage ? `<meta property="og:image" content="${seoMeta.ogImage}" />` : ""}
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${svgFavicon}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=DM+Sans:wght@400;500;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Manrope:wght@400;500;600;700&family=Newsreader:ital,wght@0,400;0,600;1,400&family=Oswald:wght@500;700&family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;600;700&family=Space+Grotesk:wght@500;700&family=Syne:wght@600;800&display=swap" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
</html>`,
    "src/main.tsx": `import React from "react";
import ReactDOM from "react-dom/client";
import "./theme.css";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>
);`,
    "src/theme.css": themeToCssVariables(themeConfig),
  };

  for (const [kitPath, kitSrc] of Object.entries(UI_KIT_FILES)) {
    const clean = kitPath.startsWith("/") ? kitPath.slice(1) : kitPath;
    out[`src/${clean}`] = kitSrc;
  }

  for (const [rawPath, src] of Object.entries(files)) {
    const clean = rawPath.startsWith("/") ? rawPath.slice(1) : rawPath;
    if (clean === "DESIGN.md" || clean.startsWith("supabase/")) {
      out[clean] = src;
    } else {
      out[`src/${clean}`] = src.replace(/<theme>[\s\S]*?<\/theme>/gi, "");
    }
  }

  return out;
}

export function buildNextJsFileMap(
  projectName: string,
  files: GeneratedFiles,
  themeConfig: ThemeConfig,
  seoMeta?: { title?: string; description?: string }
): Record<string, string> {
  const safeName =
    (projectName || "orriv-next-app")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "") || "orriv-next-app";
  const pageTitle = (seoMeta?.title || projectName || "Orriv Full-Stack App").replace(/"/g, "&quot;");
  const pageDesc = (
    seoMeta?.description || `${projectName || "Modern"} Next.js full-stack app built with Orriv.`
  ).replace(/"/g, "&quot;");

  const out: Record<string, string> = {
    "package.json": JSON.stringify(
      {
        name: safeName,
        private: true,
        version: "0.1.0",
        scripts: { dev: "next dev", build: "next build", start: "next start" },
        dependencies: {
          next: "^15.2.0",
          react: "^19.0.0",
          "react-dom": "^19.0.0",
          "lucide-react": "^0.475.0",
          three: "^0.170.0",
          animejs: "^4.0.0",
          "react-aria-components": "^1.5.0",
        },
        devDependencies: {
          "@tailwindcss/postcss": "^4.0.0",
          "@types/node": "^22.0.0",
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
          tailwindcss: "^4.0.0",
          typescript: "^5.7.0",
        },
      },
      null,
      2
    ),
    "next.config.ts": `import type { NextConfig } from "next";\nconst nextConfig: NextConfig = { images: { unoptimized: true } };\nexport default nextConfig;\n`,
    "src/app/globals.css": `@import "tailwindcss";\n${themeToCssVariables(themeConfig)}`,
    "src/app/layout.tsx": `import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: ${JSON.stringify(pageTitle)},
  description: ${JSON.stringify(pageDesc)},
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=DM+Sans:wght@400;500;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600;700&family=Space+Grotesk:wght@500;700&family=Syne:wght@600;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
`,
    "src/app/page.tsx": `"use client";\nimport App from "../App";\nexport default function Home() {\n  return <App />;\n}\n`,
    "src/app/api/health/route.ts": `import { NextResponse } from "next/server";\nexport async function GET() {\n  return NextResponse.json({ ok: true, service: ${JSON.stringify(safeName)} });\n}\n`,
    "src/app/api/submit/route.ts": `import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { table?: string; payload?: Record<string, unknown> };
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseKey && body.table && body.payload) {
      const r = await fetch(\`\${supabaseUrl.replace(/\\/$/, "")}/rest/v1/\${encodeURIComponent(body.table)}\`, {
        method: "POST",
        headers: {
          apikey: supabaseKey,
          Authorization: \`Bearer \${supabaseKey}\`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(body.payload),
      });
      const data = await r.json().catch(() => ({}));
      return NextResponse.json({ ok: r.ok, data }, { status: r.status });
    }
    return NextResponse.json({ ok: true, stored: "demo", received: body });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Submit error" }, { status: 400 });
  }
}
`,
  };

  for (const [kitPath, kitSrc] of Object.entries(UI_KIT_FILES)) {
    const clean = kitPath.startsWith("/") ? kitPath.slice(1) : kitPath;
    out[`src/${clean}`] = `"use client";\n${kitSrc}`;
  }

  for (const [rawPath, src] of Object.entries(files)) {
    const clean = rawPath.startsWith("/") ? rawPath.slice(1) : rawPath;
    if (clean === "DESIGN.md" || clean.startsWith("supabase/")) {
      out[clean] = src;
    } else {
      const cleaned = src.replace(/<theme>[\s\S]*?<\/theme>/gi, "");
      out[`src/${clean}`] = clean.endsWith(".tsx") && !/^["']use client["']/.test(cleaned.trim())
        ? `"use client";\n${cleaned}`
        : cleaned;
    }
  }

  return out;
}
