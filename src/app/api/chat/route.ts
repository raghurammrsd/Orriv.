import { NextRequest, NextResponse } from "next/server";
import { transform } from "sucrase";
import { KIT_PATHS } from "@/lib/prompts";
import {
  detectProviderFromKey,
  discoverAccessibleModel,
  listAccessibleModels,
  runArchitecturalPlanPass,
  runByokLlm,
  runVisionCritique,
} from "@/lib/llm";
import {
  deriveImageMoodProfile,
  resolveImageSearchCallsInFiles,
  resolveTopicImages,
} from "@/lib/imageResolver";
import {
  extractTargetUrlFromPrompt,
  fetchSiteBlueprintFromUrl,
} from "@/lib/urlCloner";
import type {
  AestheticId,
  ButtonStyleId,
  GeneratedFiles,
  LlmProvider,
  SitePlanBrief,
  ThemeConfig,
} from "@/lib/types";
import type { DeviceTarget } from "@/lib/blueprints";

export const maxDuration = 60;

function countDistinctUiImports(files: GeneratedFiles): number {
  const names = new Set<string>();
  const re = /import\s*\{([^}]+)\}\s*from\s*["'](?:\.\.?\/)+components\/ui["']/g;
  for (const src of Object.values(files)) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(src)) !== null) {
      for (const part of m[1].split(",")) {
        const clean = part.trim().split(/\s+as\s+/)[0]?.trim();
        if (clean) names.add(clean);
      }
    }
  }
  return names.size;
}

const MOTION_UIUX_PRIMITIVES = [
  "TelemetryHUD",
  "TerminalCommandDeck",
  "SystemArchitectureFlow",
  "InteractiveSpecComparator",
  "AriaDialogModal",
  "AriaSelect",
  "AriaTabs",
  "ActivityGauge",
  "MetricSparklineCard",
  "CommandMenu",
  "FilterableDataTable",
  "SmoothScrollShell",
  "KineticTypography",
  "ShaderImagePlane",
  "Choreographed3DStage",
  "HorizontalStoryTrack",
  "SVGPathReveal",
  "CinematicParticleOverlay",
  "ThreeShowcaseCanvas",
  "Product3DStage",
  "CompareSlider",
  "BentoGrid",
  "Marquee",
  "GlareHover",
  "MagicCard",
  "BorderBeam",
  "AnimatedBeams",
  "MacbookScrollStage",
  "Lens",
  "Reveal",
  "anime(",
];

function countMotionUiUxPrimitives(files: GeneratedFiles): number {
  const combined = Object.values(files).join("\n");
  let count = 0;
  for (const token of MOTION_UIUX_PRIMITIVES) {
    if (combined.includes(token)) count += 1;
  }
  return count;
}

async function applyQualityParityPass(params: {
  result: Awaited<ReturnType<typeof runByokLlm>>;
  body: {
    provider?: LlmProvider | "auto";
    model?: string | null;
    aesthetic?: AestheticId;
    buttonStyle?: ButtonStyleId;
    blueprintId?: string | null;
    deviceTarget?: DeviceTarget;
    mediaAssets?: { key: string; kind: "image" | "video" }[];
    themeConfig?: ThemeConfig | null;
    prompt?: string;
    currentFiles?: GeneratedFiles | null;
  };
  apiKey: string | null;
  onStatus?: (msg: string) => void;
}) {
  let { result } = params;
  const { body, apiKey, onStatus } = params;
  const isInitialBuild = !body.currentFiles || Object.keys(body.currentFiles).length === 0;
  if (!isInitialBuild) return result;

  const appCode = result.files["/App.tsx"] || "";
  const appLines = appCode.split("\n").length;
  const uiCount = countDistinctUiImports(result.files);
  const motionUiUxCount = countMotionUiUxPrimitives(result.files);
  const missingTheme = !result.themePatch && body.themeConfig?.isAuto !== false;
  const missingNavbar = !/GlassNavbar|SidebarLayout|<nav\b/i.test(appCode);
  const emptyImageHero = /<ImageHero\b(?![^>]*imageUrl\s*=)/i.test(appCode);
  const usesGenericHeroSplit = /<HeroSplit\b|<HeroCentered\b|<Hero3DParallax\b/i.test(appCode);
  const promptWantsScrollMotion = /\b(scroll|motion|animation|animate|parallax|reveal|cinematic)\b/i.test(
    body.prompt || ""
  );
  const combinedSource = Object.values(result.files).join("\n");
  const missingScrollMotion =
    (promptWantsScrollMotion || appLines >= 65) &&
    !/<Reveal\b|<ScrollProgressBar\b|<ParallaxSection\b|<StaggerGrid\b|<HorizontalStoryTrack\b|anime\(/i.test(
      combinedSource
    );
  const navLinkMatches = appCode.match(/links\s*=\s*\{\[([\s\S]*?)\]\}/);
  const customNavItems =
    appCode.match(/<(?:a|button)\b[^>]*>[^<]{1,24}<\/(?:a|button)>/gi)?.length || 0;
  const hasManyNavLinks =
    (navLinkMatches?.[1]?.match(/label\s*:/g)?.length || 0) >= 3 || customNavItems >= 3;
  const hasConditionalPages =
    (combinedSource.match(/(?:activePage|currentPage|activeView|route|page)\s*===/g)?.length || 0) >= 2 ||
    /switch\s*\(\s*(?:activePage|currentPage|activeView|route|page)\s*\)/i.test(
      combinedSource
    );
  const hasStubPages =
    /\b(coming soon|under construction|page content goes here|placeholder page)\b/i.test(
      combinedSource
    );
  const missingMultiPageRouting = (hasManyNavLinks && !hasConditionalPages) || hasStubPages;
  const pageFileCount = Object.keys(result.files).filter((p) =>
    /^\/?pages\/.+\.tsx$/i.test(p)
  ).length;
  const missingModularPages =
    hasManyNavLinks && pageFileCount === 0 && Object.keys(result.files).length < 4;
  const usesEditorialOrBento =
    /EditorialSplitHero|BentoGrid|InteractiveIndexRows|CaseStudyShowcase|HorizontalStoryTrack|ShaderImagePlane|CompareSlider|Product3DStage/.test(
      combinedSource
    );
  const needsUpgrade =
    !appCode ||
    appLines < 65 ||
    /\bTODO\b|placeholder\s+content/i.test(appCode) ||
    uiCount < 4 ||
    motionUiUxCount < 2 ||
    !usesEditorialOrBento ||
    usesGenericHeroSplit ||
    missingScrollMotion ||
    missingMultiPageRouting ||
    missingModularPages ||
    missingTheme ||
    missingNavbar ||
    emptyImageHero;

  if (!needsUpgrade) return result;

  onStatus?.("Post-Code UI/UX Gate: Auditing routing, motion & accessibility...");
  try {
    const expanded = await runByokLlm({
      provider: result.usedProvider || body.provider || "auto",
      apiKey,
      model: result.usedModel || body.model || null,
      aesthetic: body.aesthetic || "auto",
      buttonStyle: body.buttonStyle || "auto",
      blueprintId: body.blueprintId || null,
      deviceTarget: body.deviceTarget || "desktop",
      mediaAssets: body.mediaAssets || [],
      themeConfig: body.themeConfig || null,
      prompt: `Polish and upgrade this website for "${(body.prompt || "").trim()}" using Orriv's UI/UX Pro Max & Motion Gate:
1. Ensure <theme>{"mode":"light"|"dark","name":"...","tokens":{"bg":"#...","surface":"#...","primary":"#...","primaryFg":"#...","accent":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> is emitted with brand-authentic colors (never default #2563eb SaaS blue unless requested) and all surfaces/buttons use var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--text).
2. Ensure <GlassNavbar logo="<Brand Name>" links={[...]} /> is rendered at the top, every <ImageHero> / <MediaCard> / <ShaderImagePlane> has imageUrl="IMAGE_SEARCH(\\"specific descriptive subject\\")" without fictional brand names, replace any generic equal-width cards with futuristic asymmetric primitives (EditorialSplitHero or ShaderImagePlane hero, asymmetric BentoGrid with MagicCard/BorderBeam, InteractiveIndexRows, CaseStudyShowcase or HorizontalStoryTrack), and use at least 4 distinct "./components/ui" primitives.
3. MANDATORY MOTION & UI/UX PRO MAX UPGRADE: Include <ScrollProgressBar />, wrap sections in <Reveal>, and compose at least 3 category-appropriate interactive/motion primitives from "./components/ui" (e.g., StaggerGrid, NumberTicker, Marquee, InteractiveIndexRows, ParallaxSection, ShaderImagePlane, Choreographed3DStage, HorizontalStoryTrack, CompareSlider, Lens, BentoGrid, MagicCard, BorderBeam, KineticTypography, or animejs timelines) tailored to the brand. Remove any generic pill-badge-above-H1 + 3-KPI stat strip or HeroSplit/HeroCentered if present.
4. MULTI-PAGE ROUTING & MODULAR /pages/*.tsx: If the navbar has 3+ links, sync activePage state with window.location.hash (#/, #/services, #/work, #/about, #/contact) and split each route into dedicated /pages/*.tsx files (e.g. /pages/HomePage.tsx, /pages/CatalogPage.tsx, /pages/AboutPage.tsx, /pages/ContactPage.tsx) imported by /App.tsx, with 100% unique layout/sections/copy per page (zero reused Home blocks or "Coming soon" stubs). Use <button type="button"> for interactive cards and add aria-label on icon-only buttons.`,
      currentFiles: result.files,
    });
    const healedExpanded = healGeneratedFiles(expanded.files);
    const merged = { ...result.files, ...healedExpanded };
    if (!findFirstCompileError(merged)) {
      result = {
        ...result,
        files: merged,
        themePatch: expanded.themePatch || result.themePatch,
        summary: expanded.summary || result.summary,
      };
    }
  } catch {
    // Keep compiled Pass 1 result if Pass 2 fails
  }

  // Two-Pass Page Depth: enrich shallow HomePage (< 95 lines) and secondary /pages/*.tsx (< 80 lines) in parallel
  const shallowPages = Object.entries(result.files)
    .filter(([p, src]) => {
      if (!/^\/pages\/.+\.tsx$/i.test(p)) return false;
      const lines = src.split("\n").length;
      return /HomePage\.tsx$/i.test(p) ? lines < 95 : lines < 80;
    })
    .slice(0, 4);
  if (shallowPages.length > 0) {
    onStatus?.(`Enriching ${shallowPages.length} page(s) to flagship depth...`);
    const enriched = await Promise.all(
      shallowPages.map(async ([pagePath, pageSrc]) => {
        const isHome = /HomePage\.tsx$/i.test(pagePath);
        try {
          const res = await runByokLlm({
            provider: result.usedProvider || body.provider || "auto",
            apiKey,
            model: result.usedModel || body.model || null,
            aesthetic: body.aesthetic || "auto",
            buttonStyle: body.buttonStyle || "auto",
            blueprintId: body.blueprintId || null,
            deviceTarget: body.deviceTarget || "desktop",
            mediaAssets: body.mediaAssets || [],
            themeConfig: body.themeConfig || null,
            prompt: isHome
              ? `Expand ONLY ${pagePath} into a complete flagship Home page (6–7 distinct sections: EditorialSplitHero/ShaderImagePlane + Marquee + NumberTicker Metrics + Asymmetric BentoGrid with MagicCard/BorderBeam + CaseStudyShowcase/HorizontalStoryTrack + InteractiveIndexRows + CTA) with generous py-20 sm:py-28 spacing, p-6/gap-6 cards, and curated IMAGE_SEARCH("2-3 words") photos. Preserve its exact exported name, props, and imports.\n\nCurrent ${pagePath}:\n\`\`\`tsx\n${pageSrc}\n\`\`\`\nReturn ONLY <file path="${pagePath}">...</file>.`
              : `Expand ONLY ${pagePath} into a rich, flagship-depth page (3–5 unique sections with interactive state/filters/cards/forms, py-20 spacing, p-6/gap-6 cards, Reveal/StaggerGrid scroll motion, and domain-authentic IMAGE_SEARCH("2-3 words") photos). Preserve its exact exported component name, props, and imports.\n\nCurrent ${pagePath}:\n\`\`\`tsx\n${pageSrc}\n\`\`\`\nReturn ONLY <file path="${pagePath}">...</file>.`,
            currentFiles: result.files,
          });
          const healedPage = healGeneratedFiles(res.files);
          if (healedPage[pagePath] && !findFirstCompileError({ ...result.files, [pagePath]: healedPage[pagePath] })) {
            return [pagePath, healedPage[pagePath]] as const;
          }
          return null;
        } catch {
          return null;
        }
      })
    );
    for (const item of enriched) {
      if (item) result.files[item[0]] = item[1];
    }
  }

  return result;
}

function healGeneratedFiles(files: GeneratedFiles): GeneratedFiles {
  const healed: GeneratedFiles = {};
  const hooks = ["useState", "useEffect", "useMemo", "useRef", "useCallback"];
  for (const [rawPath, rawSource] of Object.entries(files)) {
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    let source = rawSource
      .replace(/^\s*```[a-zA-Z]*\n?/, "")
      .replace(/\n?```\s*$/, "");

    if (/\.(tsx|jsx)$/.test(path)) {
      const missingHooks = hooks.filter(
        (h) =>
          new RegExp(`\\b${h}\\s*\\(`).test(source) &&
          !new RegExp(`import\\s+[^;]*\\b${h}\\b`).test(source)
      );
      if (missingHooks.length > 0 && !/import\s+.*from\s+["']react["']/.test(source)) {
        source = `import React, { ${missingHooks.join(", ")} } from "react";\n${source}`;
      }
    }
    healed[path] = source;
  }
  return healed;
}

function synthesizeThemePatchFromPlan(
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
  const brandName =
    plan.match(/\*\*Brand Name:\*\*\s*([^\n(]+)/i)?.[1]?.trim() || "AI Brand Palette";
  return { mode, name: brandName, tokens };
}

function findFirstCompileError(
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

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("x-api-key");
    const body = (await req.json()) as {
      provider?: LlmProvider | "auto";
      model?: string;
      aesthetic?: AestheticId;
      buttonStyle?: ButtonStyleId;
      blueprintId?: string | null;
      deviceTarget?: DeviceTarget;
      mediaAssets?: { key: string; kind: "image" | "video" }[];
      themeConfig?: ThemeConfig | null;
      sitePlan?: SitePlanBrief | null;
      prompt?: string;
      currentFiles?: GeneratedFiles | null;
      critiqueMode?: boolean;
      screenshotDataUrl?: string;
      referenceImageDataUrl?: string;
      videoKeyframes?: string[];
      architecturalPlan?: string;
      designMd?: string | null;
      conversationHistory?: { role: "user" | "assistant"; content: string }[];
      stream?: boolean;
      testConnection?: boolean;
    };

    if (body.testConnection) {
      const effectiveKey = apiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || "";
      if (!effectiveKey) {
        return NextResponse.json(
          { ok: false, error: "Please paste an API key or Ollama URL." },
          { status: 400 }
        );
      }
      const prov = detectProviderFromKey(effectiveKey);
      const [discovered, models] = await Promise.all([
        discoverAccessibleModel(prov, effectiveKey, ""),
        listAccessibleModels(prov, effectiveKey),
      ]);
      if (!discovered && prov !== "gemini") {
        return NextResponse.json(
          {
            ok: false,
            error: `Detected ${prov.toUpperCase()}, but could not verify key or list accessible models.`,
          },
          { status: 401 }
        );
      }
      return NextResponse.json({
        ok: true,
        provider: prov,
        model: discovered || "auto",
        models,
        message: `Detected ${prov.toUpperCase()} · Ready with ${discovered || "auto model"}`,
      });
    }

    if (body.critiqueMode && body.screenshotDataUrl) {
      const critique = await runVisionCritique({
        apiKey,
        model: body.model,
        screenshotDataUrl: body.screenshotDataUrl,
        prompt:
          body.prompt?.trim() ||
          "Critique this rendered website screenshot for visual hierarchy, typography, spacing, contrast, alignment, and polish. Give 4 concise, actionable bullet points.",
      });
      return NextResponse.json({ critique });
    }

    if (!body.prompt?.trim()) {
      return NextResponse.json(
        { error: "Prompt cannot be empty." },
        { status: 400 }
      );
    }

    const targetUrl = extractTargetUrlFromPrompt(body.prompt || "");
    const initialMood = deriveImageMoodProfile({
      aesthetic: body.aesthetic || "auto",
      themeMode: body.themeConfig?.mode,
      prompt: body.prompt || "",
    });
    const [dynamicImageUrls, clonedSiteContext] = await Promise.all([
      !body.currentFiles
        ? resolveTopicImages(body.prompt.trim(), 4, { mood: initialMood })
        : Promise.resolve([]),
      targetUrl ? fetchSiteBlueprintFromUrl(targetUrl) : Promise.resolve(null),
    ]);

    if (body.stream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          let closed = false;
          const emit = (payload: unknown) => {
            if (closed) return;
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
            } catch {
              closed = true;
            }
          };
          const heartbeat = setInterval(() => {
            emit({ type: "ping" });
          }, 4000);
          try {
            const isInitialBuild =
              !body.currentFiles || Object.keys(body.currentFiles).length === 0;
            let architecturalPlan = (body.architecturalPlan || "").trim();
            if (!architecturalPlan && isInitialBuild && !body.referenceImageDataUrl) {
              emit({
                type: "status",
                message:
                  "Orriv Architect: Planning brand, pages & motion choreography...",
              });
              architecturalPlan = await runArchitecturalPlanPass({
                provider: body.provider || "auto",
                apiKey,
                model: body.model || null,
                aesthetic: body.aesthetic || "auto",
                buttonStyle: body.buttonStyle || "auto",
                deviceTarget: body.deviceTarget || "desktop",
                mediaAssets: body.mediaAssets || [],
                themeConfig: body.themeConfig || null,
                sitePlan: body.sitePlan || null,
                conversationHistory: body.conversationHistory,
                prompt: (body.prompt || "").trim(),
              });
            }
            if (architecturalPlan) {
              emit({ type: "plan", plan: architecturalPlan });
              emit({
                type: "status",
                message:
                  "Pre-Code UI/UX Gate: Validating routes, contrast & motion...",
              });
            }
            emit({
              type: "status",
              message: architecturalPlan
                ? "Orriv Builder: Executing architectural plan..."
                : "Planning architecture & resolving media...",
            });
            const result = await runByokLlm({
              provider: body.provider || "auto",
              apiKey,
              model: body.model || null,
              aesthetic: body.aesthetic || "auto",
              buttonStyle: body.buttonStyle || "auto",
              blueprintId: body.blueprintId || null,
              deviceTarget: body.deviceTarget || "desktop",
              mediaAssets: body.mediaAssets || [],
              themeConfig: body.themeConfig || null,
              sitePlan: body.sitePlan || null,
              referenceImageDataUrl: body.referenceImageDataUrl || null,
              videoKeyframes: body.videoKeyframes || [],
              dynamicImageUrls,
              clonedSiteContext,
              architecturalPlan,
              designMd: body.designMd || null,
              conversationHistory: body.conversationHistory,
              onChunk: (chunk) => emit({ type: "chunk", chunk }),
              prompt: (body.prompt || "").trim(),
              currentFiles: body.currentFiles || null,
            });
            if (result.isChatOnly) {
              emit({ type: "done", result });
              return;
            }
            emit({ type: "status", message: "Validating TypeScript & live preview..." });
            if (result.isChatOnly) {
      return NextResponse.json(result);
    }

    result.files = healGeneratedFiles(result.files);
    if (!result.themePatch && body.themeConfig?.isAuto !== false && architecturalPlan) {
      const synthesized = synthesizeThemePatchFromPlan(architecturalPlan);
      if (synthesized) result.themePatch = synthesized;
    }
            for (let fixPass = 0; fixPass < 2; fixPass++) {
              const fullProject = { ...(body.currentFiles || {}), ...result.files };
              const compileErr = findFirstCompileError(fullProject);
              if (!compileErr) break;
              emit({ type: "status", message: `Auto-repairing ${compileErr.path}...` });
              try {
                const repair = await runByokLlm({
                  provider: result.usedProvider || body.provider || "auto",
                  apiKey,
                  model: result.usedModel || body.model || null,
                  aesthetic: body.aesthetic || "auto",
                  buttonStyle: body.buttonStyle || "auto",
                  blueprintId: body.blueprintId || null,
                  deviceTarget: body.deviceTarget || "desktop",
                  mediaAssets: body.mediaAssets || [],
                  themeConfig: body.themeConfig || null,
                  prompt: `Fix ONLY this exact TypeScript/JSX compile error without removing any features: ${compileErr.message}\n\nTop of ${compileErr.path}:\n\`\`\`tsx\n${compileErr.snippet}\n\`\`\`\nReturn the complete fixed <file path="${compileErr.path}"> with valid TypeScript/JSX syntax and balanced tags.`,
                  currentFiles: fullProject,
                });
                result.files = healGeneratedFiles({ ...result.files, ...repair.files });
              } catch {
                break;
              }
            }
            const gate1Result = await applyQualityParityPass({
              result,
              body,
              apiKey,
              onStatus: (msg) => emit({ type: "status", message: msg }),
            });
            if (!gate1Result.themePatch && body.themeConfig?.isAuto !== false && architecturalPlan) {
              const synthesized = synthesizeThemePatchFromPlan(architecturalPlan);
              if (synthesized) gate1Result.themePatch = synthesized;
            }
            // Orriv Code Gate: Code Quality & TypeScript Compile Verification
            emit({ type: "status", message: "Orriv Code Gate: Verifying TypeScript & syntax..." });
            gate1Result.files = healGeneratedFiles(gate1Result.files);
            const postGateErr = findFirstCompileError({
              ...(body.currentFiles || {}),
              ...gate1Result.files,
            });
            if (postGateErr) {
              try {
                const repair = await runByokLlm({
                  provider: gate1Result.usedProvider || body.provider || "auto",
                  apiKey,
                  model: gate1Result.usedModel || body.model || null,
                  aesthetic: body.aesthetic || "auto",
                  buttonStyle: body.buttonStyle || "auto",
                  blueprintId: body.blueprintId || null,
                  deviceTarget: body.deviceTarget || "desktop",
                  mediaAssets: body.mediaAssets || [],
                  themeConfig: body.themeConfig || null,
                  prompt: `Fix ONLY this exact TypeScript/JSX compile error: ${postGateErr.message}\n\n${postGateErr.snippet}\nReturn fixed <file path="${postGateErr.path}">.`,
                  currentFiles: { ...(body.currentFiles || {}), ...gate1Result.files },
                });
                const repaired = healGeneratedFiles({ ...gate1Result.files, ...repair.files });
                if (!findFirstCompileError({ ...(body.currentFiles || {}), ...repaired })) {
                  gate1Result.files = repaired;
                }
              } catch {
                // keep validated files
              }
            }
            const finalResult = {
              ...gate1Result,
              architecturalPlan: architecturalPlan || undefined,
            };
            emit({ type: "status", message: "Orriv Media Engine: Resolving photography..." });
            finalResult.files = await resolveImageSearchCallsInFiles(
              finalResult.files,
              body.prompt || "",
              {
                unsplashKey: (body as { unsplashKey?: string }).unsplashKey,
                pexelsKey: (body as { pexelsKey?: string }).pexelsKey,
                aesthetic: body.aesthetic || "auto",
                themeMode: body.themeConfig?.mode,
              }
            );
            emit({ type: "done", result: finalResult });
          } catch (err) {
            const errMsg =
              err instanceof Error
                ? err.message || "Generation failed"
                : typeof err === "string"
                  ? err
                  : "Generation failed";
            emit({
              type: "error",
              error: errMsg,
            });
          } finally {
            clearInterval(heartbeat);
            closed = true;
            try {
              controller.close();
            } catch {
              // already closed
            }
          }
        },
      });
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }

    const isInitialBuildNonStream =
      !body.currentFiles || Object.keys(body.currentFiles).length === 0;
    const architecturalPlan =
      (body.architecturalPlan || "").trim() ||
      (isInitialBuildNonStream && !body.referenceImageDataUrl
        ? await runArchitecturalPlanPass({
            provider: body.provider || "auto",
            apiKey,
            model: body.model || null,
            aesthetic: body.aesthetic || "auto",
            buttonStyle: body.buttonStyle || "auto",
            deviceTarget: body.deviceTarget || "desktop",
            mediaAssets: body.mediaAssets || [],
            themeConfig: body.themeConfig || null,
            sitePlan: body.sitePlan || null,
            designMd: body.designMd || null,
            conversationHistory: body.conversationHistory,
            prompt: body.prompt.trim(),
          })
        : "");

    const result = await runByokLlm({
      provider: body.provider || "auto",
      apiKey,
      model: body.model || null,
      aesthetic: body.aesthetic || "auto",
      buttonStyle: body.buttonStyle || "auto",
      blueprintId: body.blueprintId || null,
      deviceTarget: body.deviceTarget || "desktop",
      mediaAssets: body.mediaAssets || [],
      themeConfig: body.themeConfig || null,
      sitePlan: body.sitePlan || null,
      referenceImageDataUrl: body.referenceImageDataUrl || null,
      videoKeyframes: body.videoKeyframes || [],
      dynamicImageUrls,
      clonedSiteContext,
      architecturalPlan,
      designMd: body.designMd || null,
      conversationHistory: body.conversationHistory,
      prompt: body.prompt.trim(),
      currentFiles: body.currentFiles || null,
    });

    if (result.isChatOnly) {
      return NextResponse.json(result);
    }

    result.files = healGeneratedFiles(result.files);
    if (!result.themePatch && body.themeConfig?.isAuto !== false && architecturalPlan) {
      const synthesized = synthesizeThemePatchFromPlan(architecturalPlan);
      if (synthesized) result.themePatch = synthesized;
    }

    for (let fixPass = 0; fixPass < 2; fixPass++) {
      const fullProject = { ...(body.currentFiles || {}), ...result.files };
      const compileErr = findFirstCompileError(fullProject);
      if (!compileErr) break;
      try {
        const repair = await runByokLlm({
          provider: result.usedProvider || body.provider || "auto",
          apiKey,
          model: result.usedModel || body.model || null,
          aesthetic: body.aesthetic || "auto",
          buttonStyle: body.buttonStyle || "auto",
          blueprintId: body.blueprintId || null,
          deviceTarget: body.deviceTarget || "desktop",
          mediaAssets: body.mediaAssets || [],
          themeConfig: body.themeConfig || null,
          prompt: `Fix ONLY this exact TypeScript/JSX compile error without removing any features: ${compileErr.message}\n\nTop of ${compileErr.path}:\n\`\`\`tsx\n${compileErr.snippet}\n\`\`\`\nReturn the complete fixed <file path="${compileErr.path}"> with valid TypeScript/JSX syntax and balanced tags.`,
          currentFiles: fullProject,
        });
        result.files = healGeneratedFiles({ ...result.files, ...repair.files });
      } catch {
        break;
      }
    }

    // Roll back any non-entry broken file on follow-up edits so a single bad diff never breaks the app
    if (body.currentFiles) {
      const remainingErr = findFirstCompileError({
        ...body.currentFiles,
        ...result.files,
      });
      if (remainingErr && body.currentFiles[remainingErr.path]) {
        delete result.files[remainingErr.path];
      }
    }

    const upgradedResult = await applyQualityParityPass({
      result,
      body,
      apiKey,
    });

    upgradedResult.files = await resolveImageSearchCallsInFiles(
      upgradedResult.files,
      body.prompt || "",
      {
        unsplashKey: (body as { unsplashKey?: string }).unsplashKey,
        pexelsKey: (body as { pexelsKey?: string }).pexelsKey,
        aesthetic: body.aesthetic || "auto",
        themeMode: body.themeConfig?.mode,
      }
    );

    return NextResponse.json({
      ...upgradedResult,
      architecturalPlan: architecturalPlan || undefined,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate app.";
    const status = /Missing API key|supports Google Gemini|cannot be empty/i.test(message)
      ? 400
      : /API_KEY_INVALID|invalid.*key|unauthorized|401|403/i.test(message)
        ? 401
        : /429|RESOURCE_EXHAUSTED|rate.?limit|quota/i.test(message)
          ? 429
          : /TimeoutError|timed out|AbortError/i.test(message)
            ? 504
            : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
