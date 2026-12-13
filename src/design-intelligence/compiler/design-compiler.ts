import type { DesignSpec } from "../core/design-spec";
import { detectAffectedDesignDomains } from "../core/design-coordinator";

export interface CompiledDesignContext {
  valid: boolean;
  warnings: string[];
  promptBlock: string;
  editConsistencyBlock: string;
}

export function compileDesignSpec(
  spec: DesignSpec,
  followUpPrompt?: string
): CompiledDesignContext {
  const warnings: string[] = [...spec.color.contrastWarnings];
  if (spec.layout.sectionSequence.length === 0) {
    warnings.push("Empty section sequence in LayoutSpec");
  }

  const assetLines = spec.imagery.assets
    .filter((a) => a.resolvedUrl)
    .map(
      (a) =>
        `  * ${a.sectionName} (${a.role}, ${a.aspectRatio}, ${a.objectFit}): ${a.resolvedUrl}`
    )
    .join("\n");

  const promptBlock = `
UNIFIED DESIGN INTELLIGENCE SPECIFICATION (ODI v${spec.schemaVersion}):
1. Brief & Audience: ${spec.brief.industry} (${spec.brief.category}) — ${spec.brief.audience} | Goal: ${spec.brief.conversionGoal}
2. Color Intelligence [${spec.color.provenance}]: ${spec.color.roleGuidance}${
    spec.color.contrastWarnings.length > 0
      ? ` | WCAG Advisory: ${spec.color.contrastWarnings.join("; ")}`
      : ""
  }
3. Layout Intelligence [${spec.layout.provenance}]: ${spec.layout.artDirection} | ${spec.layout.layoutArchitecture} | Hero: ${spec.layout.heroComposition} — ${spec.layout.heroStructure}
   Navigation: ${spec.layout.navigationStructure}
   Spacing: ${spec.layout.spacingSystem} | Width: ${spec.layout.contentWidth}
4. Typography Intelligence [${spec.typography.personality}]: Heading ${spec.typography.headingFont}, Body ${spec.typography.bodyFont}, Mono ${spec.typography.monoFont}, Scale ${spec.typography.scale}, ${spec.typography.lineHeight}, ${spec.typography.letterSpacing}
5. Image & Asset Intelligence [${spec.imagery.provenance}]: Style(${spec.imagery.photographyStyle}) — Enforce strict cross-section mood & color-temperature cohesion across all IMAGE_SEARCH(...) queries and subtle CSS tonal harmony ${spec.color.theme.isAuto ? "matching your invented brand palette" : `matching ${spec.color.theme.name} (${spec.color.theme.mode})`}.
${assetLines || "  * Visual-only UI stages (SVG telemetry, 3D canvases, terminals)"}
   ${spec.imagery.fallbackRule}
6. Motion Intelligence [${spec.motion.personality}]: Entrance(${spec.motion.entrancePattern}) | Scroll(${spec.motion.scrollPattern}) | Hover(${spec.motion.hoverPattern})
   Choreography: ${spec.motion.choreography.join(" -> ")}
7. Responsive Rules (${spec.responsive.targetDevice}): ${spec.layout.responsiveBehavior}
8. Required Section Sequence:
${spec.layout.sectionSequence
  .map(
    (s) =>
      `  ${s.order}. ${s.name} (${s.layoutStructure}) — ${s.purpose} [Interaction: ${s.interactionRequirement}]`
  )
  .join("\n")}`;

  const affected = followUpPrompt
    ? detectAffectedDesignDomains(followUpPrompt)
    : [];
  const editConsistencyBlock = `
FOLLOW-UP DESIGN COORDINATION:
- Affected Design Domains: ${affected.join(", ")}
- Preserve locked Color Studio palette (${spec.color.theme.name}), typography (${spec.typography.headingFont} + ${spec.typography.bodyFont}), navigation, and unaffected sections.`;

  return {
    valid: spec.layout.sectionSequence.length > 0,
    warnings,
    promptBlock,
    editConsistencyBlock,
  };
}
