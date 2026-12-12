export type QualitySeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type QualityStatus =
  | "Idle"
  | "Analyzing"
  | "Issues detected"
  | "Refining"
  | "Revalidating"
  | "Passed"
  | "Needs attention";

export type QualityDimensionKey =
  | "artDirection"
  | "composition"
  | "typography"
  | "spacing"
  | "imagery"
  | "colorConsistency"
  | "responsiveness"
  | "functionality"
  | "accessibility";

export interface QualityDimensionScore {
  key: QualityDimensionKey;
  label: string;
  weight: number;
  score: number;
  notes: string;
}

export interface QualityIssue {
  id: string;
  category:
    | "Compilation"
    | "Runtime"
    | "Responsive"
    | "Interaction"
    | "Imagery"
    | "Typography"
    | "ColorSystem"
    | "Accessibility";
  severity: QualitySeverity;
  confidence: "Confirmed" | "Likely" | "Advisory";
  description: string;
  evidence: string;
  route: string;
  viewport: "desktop" | "tablet" | "mobile" | "all";
  affectedFile: string;
  affectedComponent?: string;
  recommendedFix: string;
  validationMethod: string;
}

export interface LiveDomAudit {
  viewportWidth: number;
  scrollWidth: number;
  hasHorizontalOverflow: boolean;
  brokenImages: number;
  totalImages: number;
  interactiveControls: number;
  unlabeledIconButtons: number;
  headingCount: number;
  textLength: number;
}

export interface QualityReport {
  overallScore: number;
  status: QualityStatus;
  dimensions: QualityDimensionScore[];
  issues: QualityIssue[];
  domAudit: LiveDomAudit | null;
  visionStatus: string;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  evaluatedAt: number;
}

export interface QualityIterationSnapshot {
  iteration: number;
  beforeScore: number;
  afterScore: number;
  issuesBefore: number;
  issuesAfter: number;
  resolvedCount: number;
  regressionDetected: boolean;
  modifiedFiles: string[];
  preVersionIdx: number;
  timestamp: number;
}

export interface QualityLoopConfig {
  maxIterations: number;
  qualityThreshold: number;
  timeoutMs: number;
}

export interface BrowserTestReport {
  viewportWidth: number;
  linksTested: number;
  brokenLinks: string[];
  buttonsClicked: number;
  interactiveChanges: number;
  jsErrors: string[];
  screenshotDataUrl: string | null;
  testedAt: number;
}

export const DEFAULT_QUALITY_CONFIG: QualityLoopConfig = {
  maxIterations: 3,
  qualityThreshold: 85,
  timeoutMs: 45000,
};
