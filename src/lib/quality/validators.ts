import { transform } from "sucrase";
import type {
  DesignBlueprint,
  GeneratedFiles,
  LlmProvider,
  ThemeConfig,
} from "../types";
import { UI_KIT_FILES } from "../uiKit";
import type {
  LiveDomAudit,
  QualityDimensionScore,
  QualityIssue,
  QualityReport,
  QualitySeverity,
  QualityStatus,
} from "./quality-types";

const SEVERITY_ORDER: Record<QualitySeverity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function supportsVisionModel(
  provider: LlmProvider,
  model: string
): { supported: boolean; reason: string } {
  const m = model.toLowerCase();
  if (provider === "gemini") {
    return {
      supported: true,
      reason: `Vision-capable (${model}); deterministic + live DOM telemetry active`,
    };
  }
  if (provider === "ollama" && /llava|vision|qwen2\.5vl|minicpm-v/i.test(m)) {
    return {
      supported: true,
      reason: `Vision-capable (${model}); deterministic + live DOM telemetry active`,
    };
  }
  return {
    supported: false,
    reason: `Vision unavailable for ${provider}/${model}; evaluated via deterministic code + live DOM telemetry`,
  };
}

function resolveLocalImport(
  fromPath: string,
  req: string,
  allPaths: Set<string>
): boolean {
  if (!req.startsWith(".")) return true;
  if (req.endsWith(".css")) return true;
  const fromParts = fromPath.split("/").slice(0, -1);
  for (const part of req.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") fromParts.pop();
    else fromParts.push(part);
  }
  const base = "/" + fromParts.filter(Boolean).join("/");
  return [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.jsx`,
    `${base}.js`,
    `${base}/index.tsx`,
    `${base}/index.ts`,
  ].some((c) => allPaths.has(c));
}

export function runQualityEvaluation(params: {
  files: GeneratedFiles;
  themeConfig?: ThemeConfig | null;
  designBlueprint?: DesignBlueprint;
  sandboxError?: string | null;
  domAudit?: LiveDomAudit | null;
  provider: LlmProvider;
  model: string;
}): QualityReport {
  const {
    files,
    themeConfig,
    designBlueprint,
    sandboxError,
    domAudit,
    provider,
    model,
  } = params;

  const rawIssues: QualityIssue[] = [];
  const allPaths = new Set<string>([
    ...Object.keys(UI_KIT_FILES),
    "/assets.ts",
    "/theme.css",
    ...Object.keys(files).map((p) => (p.startsWith("/") ? p : `/${p}`)),
  ]);

  if (sandboxError) {
    rawIssues.push({
      id: "runtime-sandbox-error",
      category: "Runtime",
      severity: "CRITICAL",
      confidence: "Confirmed",
      description: `Preview reported runtime/build error: ${sandboxError}`,
      evidence: sandboxError,
      route: "/",
      viewport: "all",
      affectedFile: "/App.tsx",
      recommendedFix:
        "Fix the reported runtime or compilation error while preserving existing features and design.",
      validationMethod: "Live iframe ErrorBoundary & Sucrase compilation",
    });
  }

  const normalizedEntries = Object.entries(files).map(([p, c]) => [
    p.startsWith("/") ? p : `/${p}`,
    c,
  ]) as [string, string][];

  const hasAppTsx = normalizedEntries.some(([p]) => p === "/App.tsx");
  if (!hasAppTsx) {
    rawIssues.push({
      id: "missing-app-tsx",
      category: "Compilation",
      severity: "CRITICAL",
      confidence: "Confirmed",
      description: "Missing required entry component /App.tsx",
      evidence: "File /App.tsx not found in generated project",
      route: "/",
      viewport: "all",
      affectedFile: "/App.tsx",
      recommendedFix: "Create /App.tsx exporting default function App().",
      validationMethod: "Structural file check",
    });
  }

  let compileErrors = 0;
  let responsiveIssues = 0;
  let interactionIssues = 0;
  let imageryIssues = 0;
  let colorIssues = 0;
  let typographyIssues = 0;
  let a11yIssues = 0;

  for (const [path, code] of normalizedEntries) {
    if (!/\.(tsx?|jsx?)$/.test(path)) continue;

    // 1. Compilation & JSX syntax check
    try {
      transform(code, {
        transforms: ["typescript", "jsx", "imports"],
        jsxRuntime: "classic",
        filePath: path,
      });
    } catch (err) {
      compileErrors++;
      const msg = err instanceof Error ? err.message : String(err);
      rawIssues.push({
        id: `compile-${path}`,
        category: "Compilation",
        severity: "CRITICAL",
        confidence: "Confirmed",
        description: `TypeScript/JSX syntax error in ${path}: ${msg}`,
        evidence: msg,
        route: "/",
        viewport: "all",
        affectedFile: path,
        recommendedFix: `Fix syntax error (${msg}) cleanly without removing components.`,
        validationMethod: "Sucrase AST/TSX transform",
      });
    }

    // 2. Local import resolution
    const importMatches = code.matchAll(/from\s+["']([^"']+)["']/g);
    for (const m of importMatches) {
      const req = m[1];
      const rewritten = req.replace(
        /^((?:\.\.?\/)+components\/)ui-(?:core|3d|blocks|data)$/,
        "$1ui"
      );
      if (!resolveLocalImport(path, rewritten, allPaths)) {
        compileErrors++;
        rawIssues.push({
          id: `missing-import-${path}-${req}`,
          category: "Compilation",
          severity: "CRITICAL",
          confidence: "Confirmed",
          description: `Unresolved local import "${req}" in ${path}`,
          evidence: `import ... from "${req}"`,
          route: "/",
          viewport: "all",
          affectedFile: path,
          recommendedFix: `Fix or create the missing module "${req}" or import from "./components/ui".`,
          validationMethod: "Static import resolver",
        });
      }
    }

    // 3. Mutable array method hazard
    if (/(?<!\.\.\.[a-zA-Z0-9_$\]]+\]?)\b[a-zA-Z0-9_$]+\.(?:sort|reverse|splice)\(/.test(code)) {
      const hasUncopiedSort = /\b(?:items|data|list|products|projects|rows)\.(?:sort|reverse|splice)\(/.test(code);
      if (hasUncopiedSort) {
        rawIssues.push({
          id: `mutation-${path}`,
          category: "Runtime",
          severity: "HIGH",
          confidence: "Likely",
          description: `Potential in-place array mutation (.sort/.reverse/.splice) in ${path}`,
          evidence: "Direct mutation of state/imported array can throw readonly property errors",
          route: "/",
          viewport: "all",
          affectedFile: path,
          recommendedFix: "Copy arrays with [...arr].sort(...) before mutating.",
          validationMethod: "Static immutability audit",
        });
      }
    }

    // 4. Responsive checks
    if (/(?:^|\s|")text-(?:7xl|8xl|9xl)(?:\s|")/.test(code) && !/text-(?:2xl|3xl|4xl|5xl)\s+sm:text-(?:6xl|7xl|8xl)/.test(code)) {
      responsiveIssues++;
      rawIssues.push({
        id: `mobile-type-${path}`,
        category: "Responsive",
        severity: "HIGH",
        confidence: "Confirmed",
        description: `Unscaled giant display heading (text-7xl/8xl/9xl) in ${path} may overflow 390px mobile screens`,
        evidence: "Large text-* class without mobile base size (e.g. text-4xl sm:text-7xl)",
        route: "/",
        viewport: "mobile",
        affectedFile: path,
        recommendedFix: "Use responsive scale like text-4xl sm:text-6xl lg:text-7xl.",
        validationMethod: "Responsive typography audit",
      });
    }

    if (/\bgrid-cols-(?:3|4|5|6)\b/.test(code) && !/grid-cols-1\b/.test(code)) {
      responsiveIssues++;
      rawIssues.push({
        id: `mobile-grid-${path}`,
        category: "Responsive",
        severity: "HIGH",
        confidence: "Likely",
        description: `Multi-column grid without grid-cols-1 mobile fallback in ${path}`,
        evidence: "grid-cols-3/4 without grid-cols-1 sm:/md: breakpoint",
        route: "/",
        viewport: "mobile",
        affectedFile: path,
        recommendedFix: "Prefix multi-column grids with grid-cols-1 md:grid-cols-...",
        validationMethod: "Responsive grid audit",
      });
    }

    if (/<table\b/.test(code) && !/overflow-x-auto/.test(code)) {
      responsiveIssues++;
      rawIssues.push({
        id: `table-overflow-${path}`,
        category: "Responsive",
        severity: "MEDIUM",
        confidence: "Confirmed",
        description: `<table> in ${path} lacks overflow-x-auto wrapper for mobile`,
        evidence: "<table> without overflow-x-auto container",
        route: "/",
        viewport: "mobile",
        affectedFile: path,
        recommendedFix: "Wrap <table> in <div className=\"overflow-x-auto\">.",
        validationMethod: "Responsive table audit",
      });
    }

    // 5. Interaction checks
    if (/onClick=\{\s*\(\)\s*=>\s*\{\s*\}\s*\}/.test(code)) {
      interactionIssues++;
      rawIssues.push({
        id: `empty-onclick-${path}`,
        category: "Interaction",
        severity: "MEDIUM",
        confidence: "Confirmed",
        description: `Empty no-op onClick={() => {}} handler detected in ${path}`,
        evidence: "onClick={() => {}}",
        route: "/",
        viewport: "all",
        affectedFile: path,
        recommendedFix: "Wire the button to real React state, drawer, modal, or scroll action.",
        validationMethod: "Interaction handler audit",
      });
    }

    if (/<form\b/.test(code) && !/onSubmit=/.test(code)) {
      interactionIssues++;
      rawIssues.push({
        id: `form-nosubmit-${path}`,
        category: "Interaction",
        severity: "HIGH",
        confidence: "Confirmed",
        description: `<form> in ${path} has no onSubmit handler`,
        evidence: "<form> missing onSubmit validation",
        route: "/",
        viewport: "all",
        affectedFile: path,
        recommendedFix: "Add onSubmit handler with e.preventDefault(), validation, and confirmation state.",
        validationMethod: "Form interaction audit",
      });
    }

    // 6. Imagery & Accessibility checks
    const imgTags = code.match(/<img\b[^>]*>/g) || [];
    for (const tag of imgTags) {
      if (!/alt=/.test(tag)) {
        a11yIssues++;
        rawIssues.push({
          id: `img-alt-${path}`,
          category: "Accessibility",
          severity: "LOW",
          confidence: "Confirmed",
          description: `<img> element in ${path} is missing an alt attribute`,
          evidence: tag.slice(0, 80),
          route: "/",
          viewport: "all",
          affectedFile: path,
          recommendedFix: "Add descriptive alt text to all <img> tags.",
          validationMethod: "Accessibility attribute audit",
        });
      }
      if (!/onError=/.test(tag)) {
        imageryIssues++;
      }
    }

    // 7. Color Studio adherence
    if (themeConfig && !themeConfig.isAuto && path === "/App.tsx") {
      const usesCssVars = /var\(--(?:bg|surface|primary|text|accent)\)/.test(code);
      if (!usesCssVars) {
        colorIssues++;
        rawIssues.push({
          id: `color-vars-${path}`,
          category: "ColorSystem",
          severity: "MEDIUM",
          confidence: "Likely",
          description: `${path} does not directly reference Color Studio CSS variables (--bg, --primary, --text)`,
          evidence: `Active palette "${themeConfig.name}" relies on CSS variables for full fidelity`,
          route: "/",
          viewport: "all",
          affectedFile: path,
          recommendedFix: "Use bg-[var(--bg)], bg-[var(--surface)], text-[var(--text)], and bg-[var(--primary)].",
          validationMethod: "Color Studio token audit",
        });
      }
    }
  }

  // 8. Live DOM geometry checks (from rendered iframe)
  if (domAudit) {
    if (domAudit.hasHorizontalOverflow) {
      responsiveIssues += 2;
      rawIssues.push({
        id: "dom-horizontal-overflow",
        category: "Responsive",
        severity: "HIGH",
        confidence: "Confirmed",
        description: `Rendered page overflows horizontally (${domAudit.scrollWidth}px > ${domAudit.viewportWidth}px)`,
        evidence: `scrollWidth=${domAudit.scrollWidth}px, clientWidth=${domAudit.viewportWidth}px`,
        route: "/",
        viewport:
          domAudit.viewportWidth <= 420
            ? "mobile"
            : domAudit.viewportWidth <= 820
              ? "tablet"
              : "desktop",
        affectedFile: "/App.tsx",
        recommendedFix: "Remove wide fixed widths, wrap wide tables/grids, and add overflow-x-hidden.",
        validationMethod: "Live DOM geometry measurement",
      });
    }
    if (domAudit.brokenImages > 0) {
      imageryIssues += 2;
      rawIssues.push({
        id: "dom-broken-images",
        category: "Imagery",
        severity: "HIGH",
        confidence: "Confirmed",
        description: `${domAudit.brokenImages} rendered image(s) failed to load (naturalWidth === 0)`,
        evidence: `${domAudit.brokenImages}/${domAudit.totalImages} broken <img> elements`,
        route: "/",
        viewport: "all",
        affectedFile: "/App.tsx",
        recommendedFix: "Use verified curated URLs or user ASSETS and add onError fallbacks.",
        validationMethod: "Live DOM image naturalWidth check",
      });
    }
    if (domAudit.unlabeledIconButtons > 0) {
      a11yIssues++;
      rawIssues.push({
        id: "dom-unlabeled-buttons",
        category: "Accessibility",
        severity: "LOW",
        confidence: "Confirmed",
        description: `${domAudit.unlabeledIconButtons} icon-only button(s) lack accessible aria-label`,
        evidence: `${domAudit.unlabeledIconButtons} button(s) without text or aria-label`,
        route: "/",
        viewport: "all",
        affectedFile: "/App.tsx",
        recommendedFix: "Add aria-label to icon-only buttons.",
        validationMethod: "Live DOM accessibility scan",
      });
    }
  }

  // Deduplicate by id and sort by severity
  const dedupedMap = new Map<string, QualityIssue>();
  for (const issue of rawIssues) {
    if (!dedupedMap.has(issue.id)) dedupedMap.set(issue.id, issue);
  }
  const issues = Array.from(dedupedMap.values()).sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );

  const criticalCount = issues.filter((i) => i.severity === "CRITICAL").length;
  const highCount = issues.filter((i) => i.severity === "HIGH").length;
  const mediumCount = issues.filter((i) => i.severity === "MEDIUM").length;
  const lowCount = issues.filter((i) => i.severity === "LOW").length;

  const hasCustomFonts = normalizedEntries.some(([, c]) =>
    /fontFamily|Playfair|Space Grotesk|Plus Jakarta|Cormorant|Oswald|Syne|JetBrains/.test(c)
  );
  if (!hasCustomFonts) typographyIssues++;

  const dimensions: QualityDimensionScore[] = [
    {
      key: "artDirection",
      label: "Art direction & relevance",
      weight: 15,
      score: Math.max(0, 15 - (criticalCount > 0 ? 7 : 0) - (designBlueprint ? 0 : 2)),
      notes: designBlueprint
        ? `${designBlueprint.artDirection} (${designBlueprint.industry})`
        : "Standard direction",
    },
    {
      key: "composition",
      label: "Visual composition & hierarchy",
      weight: 15,
      score: Math.max(0, 15 - compileErrors * 5 - (domAudit && domAudit.headingCount === 0 ? 5 : 0)),
      notes: domAudit ? `${domAudit.headingCount} rendered headings` : "Static structure checked",
    },
    {
      key: "typography",
      label: "Typography",
      weight: 10,
      score: Math.max(0, 10 - typographyIssues * 3),
      notes: hasCustomFonts ? "Intentional font pairing detected" : "Default font stack",
    },
    {
      key: "spacing",
      label: "Spacing & alignment",
      weight: 10,
      score: Math.max(0, 10 - (domAudit?.hasHorizontalOverflow ? 4 : 0)),
      notes: domAudit?.hasHorizontalOverflow ? "Overflow impacts alignment" : "Aligned spacing",
    },
    {
      key: "imagery",
      label: "Image quality & composition",
      weight: 10,
      score: Math.max(0, 10 - Math.min(8, imageryIssues * 2)),
      notes:
        domAudit && domAudit.totalImages > 0
          ? `${domAudit.totalImages - domAudit.brokenImages}/${domAudit.totalImages} images loaded`
          : "No broken images detected",
    },
    {
      key: "colorConsistency",
      label: "Color consistency",
      weight: 10,
      score: Math.max(0, 10 - colorIssues * 3),
      notes: themeConfig?.isAuto ? "Auto category-matched palette" : `Color Studio: ${themeConfig?.name}`,
    },
    {
      key: "responsiveness",
      label: "Responsive quality",
      weight: 15,
      score: Math.max(0, 15 - Math.min(12, responsiveIssues * 3)),
      notes: domAudit?.hasHorizontalOverflow
        ? `Overflow at ${domAudit.viewportWidth}px`
        : "Fits active viewport cleanly",
    },
    {
      key: "functionality",
      label: "Functional completeness",
      weight: 10,
      score: Math.max(0, 10 - Math.min(8, interactionIssues * 3)),
      notes: domAudit
        ? `${domAudit.interactiveControls} interactive controls rendered`
        : "Handlers audited",
    },
    {
      key: "accessibility",
      label: "Accessibility",
      weight: 5,
      score: Math.max(0, 5 - Math.min(4, a11yIssues)),
      notes: a11yIssues === 0 ? "Alt/ARIA checks passed" : `${a11yIssues} minor a11y item(s)`,
    },
  ];

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      dimensions.reduce((acc, d) => acc + d.score, 0)
    )
  );

  let status: QualityStatus = "Passed";
  if (criticalCount > 0 || highCount > 0) status = "Issues detected";
  else if (overallScore < 80) status = "Needs attention";

  const vision = supportsVisionModel(provider, model);

  return {
    overallScore,
    status,
    dimensions,
    issues,
    domAudit: domAudit || null,
    visionStatus: vision.reason,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    evaluatedAt: Date.now(),
  };
}

export function buildTargetedRepairPrompt(
  issues: QualityIssue[],
  themeConfig?: ThemeConfig | null,
  designBlueprint?: DesignBlueprint
): string {
  const topIssues = issues.slice(0, 5);
  const preserveTheme =
    themeConfig && !themeConfig.isAuto
      ? `Preserve the active Color Studio palette "${themeConfig.name}" (${themeConfig.mode}) and CSS variables.`
      : "Preserve the existing color palette and visual direction.";
  const preserveBp = designBlueprint
    ? `Preserve the ${designBlueprint.artDirection} (${designBlueprint.layoutArchitecture}) architecture.`
    : "Preserve the existing layout architecture and features.";

  return `TARGETED QUALITY REPAIR (Return ONLY modified files, making the smallest safe fix for each confirmed issue):
${preserveTheme}
${preserveBp}

Issues to fix in priority order:
${topIssues
  .map(
    (iss, idx) =>
      `${idx + 1}. [${iss.severity}] (${iss.affectedFile} · ${iss.viewport}): ${iss.description}\n   Fix: ${iss.recommendedFix}`
  )
  .join("\n")}`;
}

export function detectQualityRegression(
  before: QualityReport,
  after: QualityReport
): { hasRegression: boolean; reason?: string } {
  if (after.criticalCount > before.criticalCount) {
    return {
      hasRegression: true,
      reason: `Introduced ${after.criticalCount - before.criticalCount} new CRITICAL issue(s).`,
    };
  }
  if (after.highCount > before.highCount && after.overallScore < before.overallScore) {
    return {
      hasRegression: true,
      reason: `Quality score dropped (${before.overallScore} -> ${after.overallScore}) with new HIGH issues.`,
    };
  }
  return { hasRegression: false };
}
