/**
 * Orriv Cinematic Motion Backend Plugin
 * Pure server-side plugin that inspects prompt intent and selects only the
 * matching original Three.js / React cinematic primitives from ./components/ui.
 */

export interface CinematicPluginPlan {
  category: string;
  intensity: "restrained" | "editorial" | "cinematic-3d";
  recommendedPrimitives: string[];
  directive: string;
}

export function runCinematicMotionPlugin(
  prompt: string,
  compactMode = false
): CinematicPluginPlan {
  const lower = prompt.toLowerCase();

  if (/\b(bakery|patisserie|cake|pastry|chocolate|dessert)\b/i.test(lower)) {
    return {
      category: "bakery-culinary",
      intensity: "editorial",
      recommendedPrimitives: [
        "SmoothScrollShell",
        "Choreographed3DStage",
        "ShaderImagePlane",
        "KineticTypography",
      ],
      directive: compactMode
        ? "Cinematic Plugin (Culinary/Bakery): Use Reveal(variant='blur-in'), ParallaxSection, ShaderImagePlane(effect='wave') for warm food photography, and Choreographed3DStage(shape='cake') only if a 3D cake showcase fits."
        : "Orriv Cinematic Plugin (Culinary/Bakery): Pair Reveal(variant='blur-in'|'clip-reveal') and ParallaxSection with ShaderImagePlane(effect='wave') + Lens for warm food photography, Marquee for menu/ingredients, and Choreographed3DStage(shape='cake') if interactive 3D fits. Avoid heavy tech/SaaS animations.",
    };
  }

  if (/\b(car|automotive|watch|horology|headphone|audio|drone|submersible|hardware|3d)\b/i.test(lower)) {
    return {
      category: "product-hardware-3d",
      intensity: "cinematic-3d",
      recommendedPrimitives: [
        "SmoothScrollShell",
        "Choreographed3DStage",
        "ShaderImagePlane",
        "HorizontalStoryTrack",
        "CinematicParticleOverlay",
      ],
      directive: compactMode
        ? "Cinematic Plugin (MANDATORY Tech/3D): Use SmoothScrollShell, Choreographed3DStage(shape='submersible'|'watch'|'icosahedron') or ThreeShowcaseCanvas + Product3DStage in the hero, HorizontalStoryTrack, and ShaderImagePlane(effect='wipe'). Never write raw <canvas> Three.js boilerplate."
        : "Orriv Cinematic Plugin (MANDATORY Tech/3D/Product): Wrap in SmoothScrollShell; FORCEFULLY compose Choreographed3DStage(shape='submersible'|'watch'|'icosahedron') or ThreeShowcaseCanvas + Product3DStage directly in the hero with exploded/wireframe controls, HorizontalStoryTrack for engineering chapters, and ShaderImagePlane(effect='wipe') for product photography. Do NOT write fragile raw <canvas> Three.js boilerplate.",
    };
  }

  if (/\b(architecture|portfolio|agency|studio|fashion|hospitality|hotel|editorial|consulting|advisory|business|enterprise|strategy)\b/i.test(lower)) {
    return {
      category: "editorial-showcase",
      intensity: "editorial",
      recommendedPrimitives: [
        "ScrollProgressBar",
        "Reveal",
        "StaggerGrid",
        "NumberTicker",
        "Marquee",
        "InteractiveIndexRows",
        "ParallaxSection",
        "KineticTypography",
      ],
      directive: compactMode
        ? "Cinematic Plugin (Editorial/Business): Include <ScrollProgressBar />, wrap sections in <Reveal variant='fade-up'|'clip-reveal'>, use <Marquee> for partner logos, <NumberTicker> for scroll-triggered stats, <InteractiveIndexRows> for service/project lists, and <StaggerGrid> / <ParallaxSection>."
        : "Orriv Cinematic Plugin (Editorial/Business): Include <ScrollProgressBar /> at top, wrap every major section in <Reveal variant='fade-up'|'blur-in'|'clip-reveal'>, use <Marquee> for infinite-scrolling partner strips, <NumberTicker> for scroll-triggered metric count-ups, <InteractiveIndexRows> for editorial service/work lists, <StaggerGrid> for grids, and <ParallaxSection> / <KineticTypography>.",
    };
  }

  return {
    category: "general-saas",
    intensity: "restrained",
    recommendedPrimitives: [
      "BentoGrid",
      "TelemetryHUD",
      "TerminalCommandDeck",
      "SystemArchitectureFlow",
      "InteractiveSpecComparator",
      "MagicCard",
    ],
    directive: compactMode
      ? "Cinematic Plugin (SaaS/Tech): Use TelemetryHUD, SystemArchitectureFlow, TerminalCommandDeck, InteractiveSpecComparator, BentoGrid, or MacbookScrollStage with crisp 0.4s transitions."
      : "Orriv Cinematic Plugin (SaaS/Tech): Compose TelemetryHUD, SystemArchitectureFlow, TerminalCommandDeck, InteractiveSpecComparator, BentoGrid, MagicCard, BorderBeam, AnimatedBeams, and MacbookScrollStage with crisp 0.4s transitions. Do NOT force HorizontalStoryTrack or 3D blobs onto clean SaaS/tech products.",
  };
}
