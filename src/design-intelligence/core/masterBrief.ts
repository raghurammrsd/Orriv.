/**
 * Master Design & Motion Specification Synthesizer
 * Combines UI/UX Pro Max BM25 retrieval + MotionSites Craft into a compact,
 * model-agnostic specification suitable for all BYOK providers (including 8k-TPM Groq).
 */

import { retrieveProMaxDesignKnowledge } from "../knowledge/proMaxSearch";
import { buildMotionSitesCraft } from "../engines/motion/motionSitesCraft";
import { runCinematicMotionPlugin } from "../plugins/cinematicPlugin";
import type { ThemeConfig } from "../../lib/types";

export function buildMasterDesignAndMotionBrief(params: {
  prompt: string;
  themeConfig?: ThemeConfig | null;
  compactMode?: boolean;
  diversePick?: boolean;
}): string {
  const { prompt, themeConfig, compactMode = false, diversePick = true } = params;
  const pm = retrieveProMaxDesignKnowledge(prompt, diversePick);
  const ms = buildMotionSitesCraft(prompt, diversePick);
  const cinematic = runCinematicMotionPlugin(prompt, compactMode);
  const hasLockedTheme = Boolean(themeConfig && !themeConfig.isAuto);

  if (compactMode) {
    return `\nMANDATORY ORRIV DESIGN & MOTION CONTRACT (MUST FOLLOW):
- Category & Style: ${pm.product.product} | ${pm.style.name} (${ms.motionIntensity})
- MANDATORY Hero Architecture (DO NOT use left-text + right-rounded-card + 3 KPI stats!): ${ms.compositionAnchor}
- Typography: ${pm.typography.heading} + ${pm.typography.body} (${ms.typographyArchetype})
${hasLockedTheme ? "- Color System: Strictly use the Active Semantic Color System (Color Studio)." : `- Color Direction (AI-Invented): ${pm.reasoning.colorMood || pm.product.colorFocus} — invent your own original hex palette in <theme> with WCAG AA >= 4.5:1 contrast (no prebuilt palette hexes).`}
- Motion & Components: Choose a bespoke motion signature for "${pm.product.product}" from (${cinematic.recommendedPrimitives.join(", ")}, Reveal, Lens, CompareSlider, BentoGrid, MagicCard, BorderBeam, GlareHover, Marquee, animejs) — vary motion across categories, NEVER repeat the exact same motion stack on every site. ${ms.choreographyRule}
- ${cinematic.directive}
- BANNED: Pill badge above H1, 3-KPI stat row (e.g. 150+ / 12 Yrs / 100%), ${pm.reasoning.antiPatterns || ms.avoidDefaults}\n`;
  }

  return `\nMANDATORY ORRIV MASTER DESIGN & MOTION CONTRACT (MUST FOLLOW):
1. Category & UX Reasoning: ${pm.product.product} (${pm.product.considerations})
2. Visual Direction & Style: ${pm.style.name} (${pm.style.type}) — Effects: ${pm.style.effects}
3. MANDATORY Hero Architecture (DO NOT fall back to left-headline + pill-badge + 3-KPIs + right-rounded-card!): ${ms.compositionAnchor}
4. Typography Pairing: Heading "${pm.typography.heading}" + Body "${pm.typography.body}" | ${ms.typographyArchetype}
${
  hasLockedTheme
    ? "5. Color System: Strictly use the Active Semantic Color System (Color Studio)."
    : `5. Color Intelligence (AI-Invented): ${pm.reasoning.colorMood || pm.product.colorFocus} — invent your own original, brand-authentic hex palette in <theme> (no prebuilt hexes), ensuring >= 4.5:1 text/button contrast — ${ms.surfaceRule}`
}
6. Motion & Repo Components (MUST import & render at least 3 category-matched motion primitives from [${cinematic.recommendedPrimitives.join(", ")}] + Reveal, Lens, CompareSlider, BentoGrid, MagicCard, BorderBeam, GlareHover, Marquee, animejs — vary the motion signature per industry, NEVER repeat the same stack on every site): ${ms.choreographyRule} (Trigger: ${pm.motion.trigger}, ${pm.motion.duration}, ${pm.motion.easing}; avoid: ${pm.motion.dontRule})
7. ${cinematic.directive}
8. Key UX & Accessibility Guardrails:
   ${pm.uxRules.map((u) => `- ${u.issue}: ${u.doRule}`).join("\n   ")}
9. BANNED Anti-Patterns: Pill badge above H1, 3-KPI stat strip (150+ / 12 Yrs / 100%), ${pm.reasoning.antiPatterns || ms.avoidDefaults}\n`;
}
