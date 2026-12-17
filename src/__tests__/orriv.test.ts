import { describe, it, expect } from "vitest";
import { parseLlmResponse } from "@/lib/prompts";
import { findFirstCompileError, synthesizeThemePatchFromPlan } from "@/lib/compileCheck";
import { UI_KIT_FILES } from "@/lib/uiKit";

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
  });
});
