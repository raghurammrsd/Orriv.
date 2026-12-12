/**
 * Stage 0: Automatic Prompt Enrichment Engine
 * Transforms short single-line user prompts (e.g. "build me a flight booking dashboard")
 * into rich, domain-specific architectural specifications backed by UI/UX Pro Max,
 * MotionSites Craft, and Orriv's Cinematic & Tech component catalog.
 */

import { retrieveProMaxDesignKnowledge } from "../knowledge/proMaxSearch";
import { buildMotionSitesCraft } from "../engines/motion/motionSitesCraft";
import { runCinematicMotionPlugin } from "../plugins/cinematicPlugin";

export function enrichShortPromptWithIntelligence(
  rawPrompt: string,
  compactMode = false
): string {
  const trimmed = rawPrompt.trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  // Detailed multi-sentence prompts already specify their own architecture
  if (wordCount >= 40) return "";

  const lower = trimmed.toLowerCase();
  const pm = retrieveProMaxDesignKnowledge(trimmed, true);
  const ms = buildMotionSitesCraft(trimmed, true);
  const cinematic = runCinematicMotionPlugin(trimmed, compactMode);

  const isDashboardOrOps =
    /\b(dashboard|admin|analytics|crm|portal|booking|operations|ops|tracker|monitor|telemetry|console|workspace|panel|inventory|saas)\b/i.test(
      lower
    );
  const isFlightOrTravel =
    /\b(flight|airline|aviation|airport|travel|hotel|resort|booking)\b/i.test(lower);
  const is3DOrHardware =
    /\b(3d|watch|horology|submersible|submarine|car|automotive|drone|aircraft|vtol|rocket|robot|headphone|audio|hardware|product)\b/i.test(
      lower
    );

  let domainBlueprint = "";
  if (isDashboardOrOps) {
    const opsPrimitives = isFlightOrTravel
      ? "TelemetryHUD, FilterableDataTable, MetricSparklineCard, ActivityGauge, DottedMap, AriaTabs, AriaDialogModal, CommandMenu"
      : "TelemetryHUD, FilterableDataTable, MetricSparklineCard, ActivityGauge, SystemArchitectureFlow, AriaTabs, AriaDialogModal, CommandMenu";

    domainBlueprint = `AUTO-ENRICHED DASHBOARD / APP ARCHITECTURE (for short prompt "${trimmed}"):
- Do NOT build a generic marketing landing page with a giant hero headline and 2 CTA buttons! Build an authentic, multi-panel interactive application workspace.
- Top Bar / Shell: Crisp compact app header with brand mark, quick search/CommandMenu trigger, view/environment AriaTabs, and primary action button (no oversized marketing hero!).
- Core Modules to Compose from "./components/ui": ${opsPrimitives}.
- Above the fold: Immediately render a live KPI row (TelemetryHUD + MetricSparklineCard + ActivityGauge), followed by an interactive 12-column operational workspace (${isFlightOrTravel ? "DottedMap live route/hub map + " : ""}FilterableDataTable with real-time search/status filters + interactive detail/booking AriaDialogModal drawer).
- Include realistic mock records (8-10 items in /mockData.ts) and working interactive create/filter/inspect/book state persisted in React state.`;
  } else if (is3DOrHardware) {
    domainBlueprint = `AUTO-ENRICHED 3D / HARDWARE ARCHITECTURE (for short prompt "${trimmed}"):
- Do NOT use a generic pill-badge + 2-button + 3-KPI SaaS hero!
- Hero: Full-width interactive 3D showcase using Choreographed3DStage or ThreeShowcaseCanvas + Product3DStage with Assembled / Exploded / Wireframe controls.
- Storytelling & Specs: HorizontalStoryTrack for engineering milestones, InteractiveSpecComparator + TelemetryHUD for live performance metrics, and ShaderImagePlane / CompareSlider for photography (using generic 2-3 word IMAGE_SEARCH queries without brand names).
- Interactive Configurator: Real-time option selectors updating specs, weight/range, and price + AriaDialogModal reservation drawer.`;
  } else {
    domainBlueprint = `AUTO-ENRICHED FLAGSHIP ARCHITECTURE (for short prompt "${trimmed}"):
- Do NOT use a generic pill-badge + 2-button + 3-KPI SaaS hero!
- Hero Composition: ${ms.compositionAnchor}
- Mandatory Primitives from "./components/ui": Compose at least 4 of [${cinematic.recommendedPrimitives.join(", ")}, Reveal, Lens, CompareSlider, BentoGrid, GlareHover, Marquee, AriaDialogModal, AriaTabs].
- Photography: Use 2-3 word generic subject queries in IMAGE_SEARCH("...") (no fictional brand names).
- Interactivity: Include filterable catalog/gallery, detail modal/drawer, and interactive booking/inquiry form.`;
  }

  if (compactMode) {
    return `\n${domainBlueprint}\n- Style & Color Mood: ${pm.style.name} (${pm.reasoning.colorMood || pm.product.colorFocus} — invent your own original <theme> hex palette), Heading "${pm.typography.heading}" + Body "${pm.typography.body}".\n`;
  }

  return `\n${domainBlueprint}
- Visual Direction: ${pm.style.name} — ${pm.reasoning.colorMood || pm.product.colorFocus} (invent your own original <theme> hex palette with >= 4.5:1 contrast).
- Typography: Heading "${pm.typography.heading}" + Body "${pm.typography.body}" (${ms.typographyArchetype}).\n`;
}
