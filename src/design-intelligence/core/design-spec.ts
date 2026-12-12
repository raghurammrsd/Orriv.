import type { DesignBlueprint, DesignSectionPlan, ThemeConfig } from "../../lib/types";
import type { DeviceTarget } from "../../lib/blueprints";

export type DecisionProvenance =
  | "user-instructed"
  | "user-locked"
  | "user-selected"
  | "ai-derived"
  | "system-default";

export interface DesignBrief {
  rawPrompt: string;
  industry: string;
  category: string;
  audience: string;
  conversionGoal: string;
  brandPersonality: string;
}

export interface UserDesignPreferences {
  explicitThemeLocked: boolean;
  preferredDevice: DeviceTarget;
  buttonStyle: string;
  uploadedAssetKeys: string[];
}

export interface ColorSpec {
  theme: ThemeConfig;
  roleGuidance: string;
  contrastChecked: boolean;
  contrastWarnings: string[];
  provenance: DecisionProvenance;
}

export interface LayoutSpec {
  artDirection: string;
  layoutArchitecture: string;
  heroComposition: string;
  heroStructure: string;
  navigationStructure: string;
  sectionSequence: DesignSectionPlan[];
  contentWidth: string;
  spacingSystem: string;
  responsiveBehavior: string;
  provenance: DecisionProvenance;
}

export interface TypographySpec {
  personality: "luxury" | "technology" | "editorial" | "corporate" | "creative" | "minimal";
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  fluidHeroScale: string;
  scale: string;
  lineHeight: string;
  letterSpacing: string;
  alignment: string;
  fallbackStack: string;
  provenance: DecisionProvenance;
}

export interface SectionAssetRequirement {
  assetId: string;
  sectionName: string;
  role: "hero" | "gallery" | "product" | "background" | "portrait";
  subject: string;
  aspectRatio: string;
  objectFit: "cover" | "contain";
  focalPoint: string;
  overlayTreatment: string;
  resolvedUrl: string | null;
  sourceKind: "user-uploaded" | "curated-unsplash" | "css-visual";
  mandatory: boolean;
}

export interface ImageSpec {
  photographyStyle: string;
  assets: SectionAssetRequirement[];
  fallbackRule: string;
  provenance: DecisionProvenance;
}

export interface MotionSpec {
  personality:
    | "editorial-cinema"
    | "luxury-restraint"
    | "spatial-tech"
    | "kinetic-creative"
    | "corporate-crisp";
  entrancePattern: string;
  scrollPattern: string;
  hoverPattern: string;
  choreography: string[];
  reducedMotionFallback: string;
  provenance: DecisionProvenance;
}

export interface ResponsiveSpec {
  targetDevice: DeviceTarget;
  desktopRule: string;
  tabletRule: string;
  mobileRule: string;
}

export interface DesignSpec {
  schemaVersion: number;
  projectId: string;
  brief: DesignBrief;
  preferences: UserDesignPreferences;
  color: ColorSpec;
  layout: LayoutSpec;
  typography: TypographySpec;
  imagery: ImageSpec;
  motion: MotionSpec;
  responsive: ResponsiveSpec;
  blueprint: DesignBlueprint;
  metadata: {
    createdAt: string;
    updatedAt: string;
    revision: number;
  };
}
