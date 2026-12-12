import type { DesignBlueprint } from "../../../lib/types";
import type { MotionSpec } from "../../core/design-spec";

export function runMotionEngine(blueprint: DesignBlueprint): MotionSpec {
  const dir = blueprint.artDirection.toLowerCase();

  let personality: MotionSpec["personality"] = "spatial-tech";
  let entrancePattern = "Reveal fade-up & blur-in with 60ms stagger";
  let scrollPattern = "ScrollProgressBar + ParallaxSection";
  let hoverPattern = "Crisp 1px border highlight & subtle elevation";

  if (/editorial|minimal/.test(dir)) {
    personality = "editorial-cinema";
    entrancePattern = "Slow editorial clip-reveal & measured fade-up";
    scrollPattern = "Gentle ParallaxSection on architectural/editorial photography";
    hoverPattern = "Subtle 1.03x image scale with smooth cubic-bezier";
  } else if (/luxury/.test(dir)) {
    personality = "luxury-restraint";
    entrancePattern = "Restrained 700ms opacity & subtle y-translate";
    scrollPattern = "Minimal scroll-linked reveal without visual noise";
    hoverPattern = "Delicate hairline underline & soft surface shift";
  } else if (/creative|brutal|experimental/.test(dir)) {
    personality = "kinetic-creative";
    entrancePattern = "Asymmetric slide-left/slide-right Reveal + StaggerGrid";
    scrollPattern = "ScrollProgressBar + multi-speed ParallaxSection";
    hoverPattern = "Tactile card lift & interactive preview reveal";
  } else if (/corporate|swiss/.test(dir)) {
    personality = "corporate-crisp";
    entrancePattern = "Fast 220ms crisp fade-up";
    scrollPattern = "Clean document scroll with subtle section reveal";
    hoverPattern = "Instant border/background feedback";
  }

  return {
    personality,
    entrancePattern,
    scrollPattern,
    hoverPattern,
    choreography: [
      "1. Navigation settles immediately with zero blocking delay",
      "2. Hero primary media/stage & display headline reveal first",
      "3. Supporting copy & primary CTA follow within 120ms",
      "4. Below-the-fold sections reveal via IntersectionObserver on scroll",
    ],
    reducedMotionFallback:
      "@media (prefers-reduced-motion: reduce) disables transitions/animations cleanly.",
    provenance: "ai-derived",
  };
}
