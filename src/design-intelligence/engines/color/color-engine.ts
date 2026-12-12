import type { ThemeConfig } from "../../../lib/types";
import { getContrastRatio } from "../../../lib/colorMath";
import { DEFAULT_AUTO_THEME } from "../../../lib/palettes";
import type { ColorSpec, DecisionProvenance } from "../../core/design-spec";

export function runColorEngine(
  themeConfig?: ThemeConfig | null,
  isUserInstructed = false
): ColorSpec {
  const theme = themeConfig || DEFAULT_AUTO_THEME;
  const isCustom = !theme.isAuto;
  const provenance: DecisionProvenance = isUserInstructed
    ? "user-instructed"
    : isCustom
      ? "user-selected"
      : "ai-derived";

  const warnings: string[] = [];
  const bgTextRatio = getContrastRatio(theme.tokens.text, theme.tokens.bg);
  const btnRatio = getContrastRatio(theme.tokens.primaryFg, theme.tokens.primary);

  if (isCustom && bgTextRatio < 4.5) {
    warnings.push(
      `Text/Background contrast is ${bgTextRatio.toFixed(2)}:1 (WCAG AA target >= 4.5:1)`
    );
  }
  if (isCustom && btnRatio < 4.5) {
    warnings.push(
      `Primary button contrast is ${btnRatio.toFixed(2)}:1 (WCAG AA target >= 4.5:1)`
    );
  }

  return {
    theme,
    roleGuidance: isCustom
      ? `Strictly apply "${theme.name}" (${theme.mode}): --bg for page canvas, --surface for cards, --primary sparingly for primary CTAs, --accent for subtle highlights, --text/--muted for legible typography.`
      : "Generate a fresh, category-authentic palette matching the industry & mode; apply primary/accent sparingly for hierarchy.",
    contrastChecked: true,
    contrastWarnings: warnings,
    provenance,
  };
}
