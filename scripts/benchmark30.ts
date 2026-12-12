import { generateDesignBlueprint } from "../src/lib/designIntelligence";
import { buildSystemPrompt } from "../src/lib/prompts";
import { DEFAULT_LIGHT_THEME, DEFAULT_AUTO_THEME } from "../src/lib/palettes";
import type { DeviceTarget } from "../src/lib/blueprints";

const BENCHMARK_PROMPTS: { id: number; group: string; prompt: string; device: DeviceTarget; explicitTheme?: boolean }[] = [
  // Architecture (3)
  { id: 1, group: "Architecture", prompt: "Create OASIS Architecture & Spatial Design studio website with desert house and coastal villa portfolio", device: "desktop", explicitTheme: true },
  { id: 2, group: "Architecture", prompt: "Minimalist interior architecture monograph for a Tokyo residential studio", device: "tablet" },
  { id: 3, group: "Architecture", prompt: "Sustainable timber building studio showcase and consultation booking", device: "mobile" },
  // SaaS (3)
  { id: 4, group: "SaaS", prompt: "Build a B2B SaaS revenue analytics dashboard with KPIs and customer table", device: "desktop", explicitTheme: true },
  { id: 5, group: "SaaS", prompt: "Linear-style issue and sprint tracker with kanban board and drawer", device: "desktop" },
  { id: 6, group: "SaaS", prompt: "Cloud observability and incident telemetry SaaS workspace", device: "tablet" },
  // AI Products (3)
  { id: 7, group: "AI Products", prompt: "Build an autonomous AI agent orchestration platform with 3D spatial hero", device: "desktop", explicitTheme: true },
  { id: 8, group: "AI Products", prompt: "Voice AI copilot developer API platform with live terminal playground", device: "desktop" },
  { id: 9, group: "AI Products", prompt: "Generative 3D neural rendering engine landing page", device: "mobile" },
  // Fashion (3)
  { id: 10, group: "Fashion", prompt: "Luxury haute couture editorial fashion house lookbook for Paris Fashion Week", device: "desktop", explicitTheme: true },
  { id: 11, group: "Fashion", prompt: "Minimalist cashmere & tailored menswear atelier collection", device: "tablet" },
  { id: 12, group: "Fashion", prompt: "Avant-garde jewelry and sculptural accessories magazine showcase", device: "mobile" },
  // E-commerce (3)
  { id: 13, group: "E-commerce", prompt: "Futuristic 3D sneaker & tech storefront with slide-over cart drawer", device: "desktop", explicitTheme: true },
  { id: 14, group: "E-commerce", prompt: "Direct-to-consumer mechanical keyboard and desk hardware shop", device: "desktop" },
  { id: 15, group: "E-commerce", prompt: "Boutique ceramic homeware online store with category filters", device: "mobile" },
  // Restaurants (3)
  { id: 16, group: "Restaurants", prompt: "Artisanal French bakery and patisserie website with daily menu and pre-order", device: "desktop", explicitTheme: true },
  { id: 17, group: "Restaurants", prompt: "Wood-fired neighborhood bistro and natural wine bar with reservation modal", device: "tablet" },
  { id: 18, group: "Restaurants", prompt: "Specialty third-wave coffee roastery and cafe mobile ordering app", device: "mobile" },
  // Portfolios (3)
  { id: 19, group: "Portfolios", prompt: "Independent product designer & front-end engineer portfolio with case studies", device: "desktop" },
  { id: 20, group: "Portfolios", prompt: "Editorial photographer & filmmaker monograph portfolio", device: "tablet" },
  { id: 21, group: "Portfolios", prompt: "Interactive 3D motion designer personal showcase", device: "mobile" },
  // Finance (3)
  { id: 22, group: "Finance", prompt: "Modern neobank & treasury banking platform with 3D metallic card and rate simulator", device: "desktop", explicitTheme: true },
  { id: 23, group: "Finance", prompt: "Private wealth management and portfolio allocation dashboard", device: "tablet" },
  { id: 24, group: "Finance", prompt: "Crypto custody & institutional trading desk interface", device: "desktop" },
  // Education (3)
  { id: 25, group: "Education", prompt: "University computer science & student innovation lab project showcase", device: "desktop" },
  { id: 26, group: "Education", prompt: "Interactive online design cohort & bootcamp curriculum platform", device: "tablet" },
  { id: 27, group: "Education", prompt: "Student research hackathon hub and submission portal", device: "mobile" },
  // Creative Agencies (3)
  { id: 28, group: "Creative Agencies", prompt: "International creative agency & brand studio with bold typography and case study reel", device: "desktop", explicitTheme: true },
  { id: 29, group: "Creative Agencies", prompt: "Boutique motion & film production agency showcase", device: "tablet" },
  { id: 30, group: "Creative Agencies", prompt: "Digital brand strategy and packaging design studio", device: "mobile" },
];

const artDirections = new Set<string>();
const heroCompositions = new Set<string>();
const fontPairings = new Set<string>();
const industries = new Set<string>();

let failures = 0;

for (const item of BENCHMARK_PROMPTS) {
  const theme = item.explicitTheme ? DEFAULT_LIGHT_THEME : DEFAULT_AUTO_THEME;
  const bp = generateDesignBlueprint(item.prompt, theme, item.device);
  const sysPrompt = buildSystemPrompt(
    null,
    item.prompt,
    false,
    "auto",
    "auto",
    undefined,
    item.device,
    [],
    theme
  );

  industries.add(bp.industry);
  artDirections.add(bp.artDirection);
  heroCompositions.add(bp.heroComposition);
  fontPairings.add(`${bp.typography.headingFont} + ${bp.typography.bodyFont}`);

  const hasBlueprint = sysPrompt.includes("STRUCTURED DESIGN BLUEPRINT");
  const hasThemeRespect = item.explicitTheme
    ? sysPrompt.includes("ACTIVE SEMANTIC COLOR SYSTEM") &&
      sysPrompt.includes(DEFAULT_LIGHT_THEME.tokens.primary)
    : sysPrompt.includes("category-authentic color palette");
  const hasResponsive =
    item.device === "mobile"
      ? bp.responsiveBehavior.includes("390px")
      : item.device === "tablet"
        ? bp.responsiveBehavior.includes("768px")
        : bp.responsiveBehavior.includes("1280px");

  if (!hasBlueprint || !hasThemeRespect || !hasResponsive || bp.sectionSequence.length < 3) {
    failures++;
    console.error(`FAIL #${item.id} (${item.group}):`, { hasBlueprint, hasThemeRespect, hasResponsive, sections: bp.sectionSequence.length });
  }
}

console.log("=== OPENBOLT PHASE 2: 30-PROMPT QUALITY BENCHMARK ===");
console.log(`Total Prompts Tested: ${BENCHMARK_PROMPTS.length}`);
console.log(`Failures: ${failures}`);
console.log(`Unique Industries (${industries.size}):`, [...industries].join(", "));
console.log(`Unique Art Directions (${artDirections.size}):`, [...artDirections].join(", "));
console.log(`Unique Hero Compositions (${heroCompositions.size}):`, [...heroCompositions].join(", "));
console.log(`Unique Font Pairings (${fontPairings.size}):`, [...fontPairings].join(" | "));
if (failures > 0) process.exit(1);
