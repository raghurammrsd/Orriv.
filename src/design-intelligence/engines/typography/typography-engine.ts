import type { DesignBlueprint } from "../../../lib/types";
import type { TypographySpec } from "../../core/design-spec";

export function runTypographyEngine(
  blueprint: DesignBlueprint,
  prompt: string
): TypographySpec {
  const heading = blueprint.typography.headingFont;
  const lower = `${blueprint.artDirection} ${prompt}`.toLowerCase();

  let personality: TypographySpec["personality"] = "technology";
  if (/luxury|couture|atelier|gold|fashion/.test(lower)) personality = "luxury";
  else if (/editorial|architect|magazine|bakery|hospitality/.test(lower))
    personality = "editorial";
  else if (/corporate|finance|bank|ledger|wealth/.test(lower))
    personality = "corporate";
  else if (/creative|agency|portfolio|music|brutal/.test(lower))
    personality = "creative";
  else if (/minimal|swiss/.test(lower)) personality = "minimal";

  return {
    personality,
    headingFont: heading,
    bodyFont: blueprint.typography.bodyFont,
    monoFont: "'JetBrains Mono', monospace",
    fluidHeroScale: "clamp(2.25rem, 6vw, 4.75rem)",
    scale: blueprint.typography.scale,
    lineHeight: blueprint.typography.lineHeight,
    letterSpacing: blueprint.typography.letterSpacing,
    alignment: blueprint.typography.alignment,
    fallbackStack: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    provenance: "ai-derived",
  };
}
