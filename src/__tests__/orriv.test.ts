import { describe, it, expect } from "vitest";
import { parseLlmResponse } from "@/lib/prompts";
import { findFirstCompileError, synthesizeThemePatchFromPlan, extractThemeFromDesignMd } from "@/lib/compileCheck";
import { UI_KIT_FILES } from "@/lib/uiKit";
import { enforceThemeContrast, getContrastRatio, invertThemeMode } from "@/lib/colorMath";
import { buildDeployFileMap, buildNextJsFileMap } from "@/lib/exportBuilder";
import { DEFAULT_LIGHT_THEME } from "@/lib/palettes";
import { transform } from "sucrase";

describe("Orriv Core Regression Suite", () => {
  it("parseLlmResponse parses <summary>, <theme>, and <file> blocks cleanly", () => {
    const raw = `
<summary>Built Atelier Crumb bakery app.</summary>
<theme>{"mode":"light","name":"Warm Hearth","tokens":{"bg":"#F5F2EB","primary":"#8C4A27"}}</theme>
<file path="/App.tsx">
export default function App() { return <div>Hello</div>; }
</file>
`;
    const res = parseLlmResponse(raw);
    expect(res.summary).toBe("Built Atelier Crumb bakery app.");
    expect(res.themePatch?.mode).toBe("light");
    expect(res.themePatch?.tokens?.primary).toBe("#8C4A27");
    expect(res.files["/App.tsx"]).toContain("export default function App()");
  });

  it("findFirstCompileError detects missing relative module imports (e.g. ./mockData)", () => {
    const err = findFirstCompileError({
      "/App.tsx": `import { ITEMS } from "./mockData";\nexport default function App() { return <div>{ITEMS.length}</div>; }`,
    });
    expect(err).not.toBeNull();
    expect(err?.message).toContain("Cannot find module './mockData'");
  });

  it("findFirstCompileError passes when all relative imports exist", () => {
    const err = findFirstCompileError({
      "/mockData.ts": `export const ITEMS = [1, 2];`,
      "/App.tsx": `import { ITEMS } from "./mockData";\nexport default function App() { return <div>{ITEMS.length}</div>; }`,
    });
    expect(err).toBeNull();
  });

  it("synthesizeThemePatchFromPlan extracts mode and hex tokens from Blueprint", () => {
    const plan = `
1. BRAND & PALETTE
- **Brand Name:** Veloce Motors
- \`bg\`: \`#0A0D12\`
- \`surface\`: \`#141923\`
- \`primary\`: \`#E11D48\`
- \`primaryFg\`: \`#FFFFFF\`
- \`text\`: \`#F8FAFC\`
`;
    const patch = synthesizeThemePatchFromPlan(plan);
    expect(patch).toBeDefined();
    expect(patch?.mode).toBe("dark");
    expect(patch?.name).toBe("Veloce Motors");
    expect(patch?.tokens.primary).toBe("#E11D48");
    expect(patch?.tokens.bg).toBe("#0A0D12");
  });

  it("uiKit guards object-child CTA props with safeNode and uses clipPath in CompareSlider", () => {
    const uiSource = UI_KIT_FILES["/components/ui.tsx"] || "";
    expect(uiSource).toContain("safeNode(primaryCta)");
    expect(uiSource).toContain("safeNode(actions)");
    expect(uiSource).toContain("clipPath");
    expect(uiSource).toContain("InteractiveWorkflowMockup");
    expect(uiSource).toContain("LiveApiPlayground");
    expect(uiSource).toContain("ProductFinishConfigurator");
    expect(uiSource).toContain("ReservationSlotPicker");
  });

  it("enforceThemeContrast auto-fixes low-contrast text and primaryFg tokens to >= 4.5:1", () => {
    const fixed = enforceThemeContrast({
      bg: "#0B0F17",
      text: "#1E293B",
      primary: "#FDE047",
      primaryFg: "#FFFFFF",
    });
    expect(getContrastRatio(fixed.text!, fixed.bg!)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(fixed.primaryFg!, fixed.primary!)).toBeGreaterThanOrEqual(4.5);
  });

  it("buildDeployFileMap produces complete Vite project with SEO meta and SVG favicon", () => {
    const map = buildDeployFileMap(
      "Atelier Crumb",
      {
        "/App.tsx": "export default function App() { return null; }",
        "/DESIGN.md": "# DESIGN.md",
      },
      DEFAULT_LIGHT_THEME,
      { title: "Atelier Crumb", description: "Artisan sourdough bakery" }
    );
    expect(map["package.json"]).toContain('"vite"');
    expect(map["vite.config.ts"]).toContain("@vitejs/plugin-react");
    expect(map["index.html"]).toContain("<meta property=\"og:title\" content=\"Atelier Crumb\"");
    expect(map["index.html"]).toContain("data:image/svg+xml,");
    expect(map["DESIGN.md"]).toBe("# DESIGN.md");
    expect(map["src/App.tsx"]).toContain("export default function App()");
  });

  it("invertThemeMode flips light/dark cleanly while preserving >= 4.5:1 contrast", () => {
    const flipped = invertThemeMode(DEFAULT_LIGHT_THEME);
    expect(flipped.mode).toBe("dark");
    expect(getContrastRatio(flipped.tokens.text, flipped.tokens.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("buildNextJsFileMap generates Next.js App Router + API routes + Supabase submit handler", () => {
    const nextMap = buildNextJsFileMap(
      "Atelier Crumb",
      { "/App.tsx": "export default function App() { return <div>Hi</div>; }" },
      DEFAULT_LIGHT_THEME
    );
    expect(nextMap["package.json"]).toContain('"next"');
    expect(nextMap["src/app/api/health/route.ts"]).toContain("NextResponse.json");
    expect(nextMap["src/app/api/submit/route.ts"]).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(nextMap["src/App.tsx"]).toContain('"use client"');
  });

  it("extractThemeFromDesignMd parses exact palette & mode from DESIGN.md markdown", () => {
    const md = `# DESIGN.md — Linear Precision\n- Canvas (\`--bg\`): \`#08090A\`\n- Surface (\`--surface\`): \`#111214\`\n- Primary (\`--primary\`): \`#5E6AD2\`\n- Text (\`--text\`): \`#F7F8F8\``;
    const theme = extractThemeFromDesignMd(md, "Linear Precision");
    expect(theme).not.toBeNull();
    expect(theme?.mode).toBe("dark");
    expect(theme?.isAuto).toBe(false);
    expect(theme?.tokens.bg).toBe("#08090A");
    expect(theme?.tokens.primary).toBe("#5E6AD2");
  });

  it("UI_KIT_FILES compiles and executes cleanly with sucrase and valid JS", () => {
    const reactMock = new Proxy(
      {
        createElement: () => ({}),
        Fragment: Symbol("Fragment"),
        forwardRef: (fn: unknown) => fn,
        createContext: () => ({ Provider: () => null }),
        useState: (v: unknown) => [v, () => {}],
        useEffect: () => {},
        useRef: (v: unknown) => ({ current: v }),
        useMemo: (fn: () => unknown) => fn(),
        useCallback: (fn: unknown) => fn,
        useContext: () => ({}),
        isValidElement: () => false,
      },
      { get: (t, k) => (k in t ? (t as Record<string | symbol, unknown>)[k] : () => null) }
    );
    const reqMock = (id: string) => {
      if (id === "react") return reactMock;
      if (id === "lucide-react") return new Proxy({}, { get: () => () => null });
      return {};
    };
    for (const [filePath, src] of Object.entries(UI_KIT_FILES)) {
      const compiled = transform(src, {
        transforms: ["typescript", "jsx", "imports"],
        jsxRuntime: "classic",
        filePath,
      });
      const fn = new Function("require", "module", "exports", "React", compiled.code);
      const mod = { exports: {} as Record<string, unknown> };
      expect(() => fn(reqMock, mod, mod.exports, reactMock)).not.toThrow();
      expect(Object.keys(mod.exports).length).toBeGreaterThan(10);
    }
  });
});
