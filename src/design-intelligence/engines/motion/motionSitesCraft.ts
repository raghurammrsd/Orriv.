/**
 * MotionSites Creative Direction & Motion Craft Engine
 * Adapted from MotionSites Web Builder (MIT License — Copyright (c) 2026 MotionSites)
 */

export interface MotionCraftSpec {
  compositionAnchor: string;
  typographyArchetype: string;
  motionIntensity: "restrained" | "editorial" | "cinematic-3d";
  choreographyRule: string;
  surfaceRule: string;
  avoidDefaults: string;
}

const ANCHORS = [
  "Bottom-anchored full-bleed hero: full-viewport ShaderImagePlane / ImageHero / Choreographed3DStage with KineticTypography headline bottom-left and spec/CTA bottom-right. NO pill badge above H1, NO 3-KPI strip.",
  "Editorial four-corners framing: oversized bold KineticTypography display centerpiece over ShaderImagePlane/SilkShaderBg with 4 corner micro-labels and hairline index rules.",
  "Inset-frame luxury lookbook: 20px outer frame with full-width ShaderImagePlane / Lens media stage, followed by numbered hairline rows (01–04) and HorizontalStoryTrack.",
  "Bento-first interactive stage: BentoGrid + Choreographed3DStage / CompareSlider showcase right above the fold, paired with SmoothScrollShell and HorizontalStoryTrack.",
];

const TYPE_ARCHETYPES = [
  "Editorial serif display (Playfair Display / Cormorant Garamond italic accents) + neutral sans body, H1 5-6x body.",
  "Single grotesk system (Space Grotesk / Plus Jakarta Sans) at weight 400-500, tight -0.03em tracking, scale does the work.",
  "Heavy condensed uppercase display (Oswald / Syne) paired with calm readable sans body and mono micro-labels (01 / 05).",
  "Technical mono/grotesk pairing (JetBrains Mono micro-labels +0.2em tracking + Space Grotesk display).",
];

export function buildMotionSitesCraft(
  prompt: string,
  diversePick = true
): MotionCraftSpec {
  const lower = prompt.toLowerCase();
  const isTechOr3D =
    /\b(3d|automotive|car|watch|horology|robotics|submersible|hardware|drone|headphone|gaming|futuristic|saas|ai)\b/i.test(
      lower
    );
  const isCorporateOrEditorial =
    /\b(law|finance|bank|bakery|restaurant|architecture|hospitality|hotel|clinic|consulting)\b/i.test(
      lower
    );

  const motionIntensity: MotionCraftSpec["motionIntensity"] = isTechOr3D
    ? "cinematic-3d"
    : isCorporateOrEditorial
      ? "restrained"
      : "editorial";

  const pickIdx = (len: number) =>
    diversePick ? Math.floor(Math.random() * len) : 0;

  return {
    compositionAnchor: ANCHORS[pickIdx(ANCHORS.length)],
    typographyArchetype: TYPE_ARCHETYPES[pickIdx(TYPE_ARCHETYPES.length)],
    motionIntensity,
    choreographyRule:
      motionIntensity === "cinematic-3d"
        ? "Staggered entrance (nav -> eyebrow -> H1 -> sub -> CTA, 0.1-0.15s apart, cubic-bezier(0.22,1,0.36,1)), scroll-triggered reveals, interactive 3D/product stage, prefers-reduced-motion fallback."
        : motionIntensity === "restrained"
          ? "Calm editorial choreography: subtle opacity + translateY(16px) reveals (0.6-0.8s ease-out), crisp 150-250ms hover transitions, zero distracting pulsing blobs."
          : "Balanced storytelling motion: masked headline reveal, smooth scroll-triggered section transitions, subtle hover zoom (scale <= 1.04), prefers-reduced-motion safe.",
    surfaceRule:
      "Consistent radius discipline (pills for CTAs, 16-28px for cards), at most 1 accent color on <= 3 element types, opacity hierarchy 100->80->60->40, dark/light scrim over media >= 4.5:1 contrast.",
    avoidDefaults:
      "BANNED by default unless requested: purple-blue SaaS gradients, floating glow blobs, generic 3-equal-card rows, lorem ipsum, emoji icons.",
  };
}
