import { generateDesignBlueprint } from "../../lib/designIntelligence";
import type { DeviceTarget } from "../../lib/blueprints";
import type { ThemeConfig } from "../../lib/types";
import type { DesignSpec } from "./design-spec";
import { runColorEngine } from "../engines/color/color-engine";
import { runLayoutEngine } from "../engines/layout/layout-engine";
import { runTypographyEngine } from "../engines/typography/typography-engine";
import { runImageEngine } from "../engines/image/image-engine";
import { runMotionEngine } from "../engines/motion/motion-engine";

export type AffectedDesignDomain =
  | "color"
  | "layout"
  | "typography"
  | "imagery"
  | "motion";

export function detectAffectedDesignDomains(
  prompt: string
): AffectedDesignDomain[] {
  const lower = prompt.toLowerCase();
  const domains: AffectedDesignDomain[] = [];
  if (/\b(color|palette|theme|dark|light|emerald|gold|ivory|blue|contrast|gradient)\b/.test(lower)) {
    domains.push("color");
  }
  if (/\b(layout|hero|section|grid|bento|sidebar|split|mobile|responsive|spacing|cinematic|minimal)\b/.test(lower)) {
    domains.push("layout");
  }
  if (/\b(font|typography|serif|sans|mono|heading|headline|tracking|readability)\b/.test(lower)) {
    domains.push("typography");
  }
  if (/\b(image|photo|photograph|media|gallery|video|crop|aspect)\b/.test(lower)) {
    domains.push("imagery");
  }
  if (/\b(motion|animation|animate|parallax|scroll|hover|transition|3d)\b/.test(lower)) {
    domains.push("motion");
  }
  return domains.length > 0 ? domains : ["layout"];
}

export function orchestrateDesignSpec(params: {
  prompt: string;
  themeConfig?: ThemeConfig | null;
  deviceTarget?: DeviceTarget;
  buttonStyle?: string;
  mediaAssets?: { key: string; kind: "image" | "video" }[];
  projectId?: string;
  revision?: number;
}): DesignSpec {
  const deviceTarget = params.deviceTarget || "desktop";
  const mediaAssets = params.mediaAssets || [];
  const blueprint = generateDesignBlueprint(
    params.prompt,
    params.themeConfig,
    deviceTarget
  );

  // Run all 5 specialized engines
  const color = runColorEngine(params.themeConfig, false);
  const { layout, responsive } = runLayoutEngine(blueprint, deviceTarget);
  const typography = runTypographyEngine(blueprint, params.prompt);
  const imagery = runImageEngine(blueprint, mediaAssets);
  const motion = runMotionEngine(blueprint);

  // Cross-engine dependency coordination (Part 8):
  // If hero is photographic/full-bleed, ensure hero asset is marked mandatory & has scrim contrast guidance
  if (/full-screen|full-bleed|photographic/i.test(layout.heroComposition)) {
    if (imagery.assets[0]) {
      imagery.assets[0].mandatory = true;
      imagery.assets[0].overlayTreatment =
        "Dark/theme-tinted gradient scrim ensuring >= 4.5:1 hero headline contrast";
    }
  }

  // If mobile target, simplify motion complexity for 60fps performance
  if (deviceTarget === "mobile") {
    motion.scrollPattern =
      "Lightweight fade-up reveals (heavy parallax disabled on mobile)";
  }

  const now = new Date().toISOString();

  return {
    schemaVersion: 1,
    projectId: params.projectId || "openbolt-active",
    brief: {
      rawPrompt: params.prompt,
      industry: blueprint.industry,
      category: blueprint.category,
      audience: blueprint.audience,
      conversionGoal: blueprint.conversionGoal,
      brandPersonality: blueprint.brandPersonality,
    },
    preferences: {
      explicitThemeLocked: Boolean(params.themeConfig && !params.themeConfig.isAuto),
      preferredDevice: deviceTarget,
      buttonStyle: params.buttonStyle || "auto",
      uploadedAssetKeys: mediaAssets.map((m) => m.key),
    },
    color,
    layout,
    typography,
    imagery,
    motion,
    responsive,
    blueprint,
    metadata: {
      createdAt: now,
      updatedAt: now,
      revision: params.revision || 1,
    },
  };
}
