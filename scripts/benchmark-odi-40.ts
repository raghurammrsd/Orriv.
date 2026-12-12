import {
  detectAffectedDesignDomains,
  orchestrateDesignSpec,
} from "../src/design-intelligence/core/design-coordinator";
import { compileDesignSpec } from "../src/design-intelligence/compiler/design-compiler";
import { DEFAULT_AUTO_THEME, DEFAULT_LIGHT_THEME } from "../src/lib/palettes";
import type { DeviceTarget } from "../src/lib/blueprints";

const ODI_BENCHMARK_40: {
  id: number;
  domain: string;
  prompt: string;
  device: DeviceTarget;
  lockedTheme?: boolean;
  media?: { key: string; kind: "image" | "video" }[];
}[] = [
  { id: 1, domain: "Luxury architecture", prompt: "Luxury architecture studio monograph with desert pavilion", device: "desktop", lockedTheme: true },
  { id: 2, domain: "Luxury architecture", prompt: "Modernist coastal villa architecture showcase", device: "mobile" },
  { id: 3, domain: "Interior design", prompt: "Warm editorial interior design studio with material library", device: "desktop" },
  { id: 4, domain: "Interior design", prompt: "Minimalist Scandinavian interior architecture portfolio", device: "tablet" },
  { id: 5, domain: "Premium hotel", prompt: "Boutique cliffside hotel and spa reservation experience", device: "desktop", lockedTheme: true },
  { id: 6, domain: "Premium hotel", prompt: "Kyoto ryokan luxury hospitality stays guide", device: "mobile" },
  { id: 7, domain: "Fashion brand", prompt: "Haute couture runway fashion editorial lookbook", device: "desktop", lockedTheme: true },
  { id: 8, domain: "Fashion brand", prompt: "Minimalist tailored menswear atelier shop", device: "tablet" },
  { id: 9, domain: "E-commerce", prompt: "3D futuristic Nike sneaker flagship store with cart drawer", device: "desktop" },
  { id: 10, domain: "E-commerce", prompt: "Quiet beauty ceramic homeware online store", device: "mobile", lockedTheme: true },
  { id: 11, domain: "Creative agency", prompt: "International creative agency and brand strategy studio", device: "desktop" },
  { id: 12, domain: "Creative agency", prompt: "Motion film production studio showcase", device: "tablet" },
  { id: 13, domain: "Personal portfolio", prompt: "3D designer dark interactive portfolio", device: "desktop" },
  { id: 14, domain: "Personal portfolio", prompt: "Editorial brand designer portfolio with cost estimator", device: "mobile" },
  { id: 15, domain: "AI SaaS", prompt: "Autonomous AI agent cloud platform with 3D spatial hero", device: "desktop", lockedTheme: true },
  { id: 16, domain: "AI SaaS", prompt: "CodeSense AI code review & RAG codebase analysis platform", device: "desktop" },
  { id: 17, domain: "Developer platform", prompt: "Glama-style MCP & AI model gateway with latency table", device: "desktop" },
  { id: 18, domain: "Developer platform", prompt: "Lovable-style AI app builder workspace", device: "tablet" },
  { id: 19, domain: "Finance dashboard", prompt: "Neobank & institutional treasury banking with 3D card", device: "desktop", lockedTheme: true },
  { id: 20, domain: "Finance dashboard", prompt: "Private wealth portfolio allocation dashboard", device: "mobile" },
  { id: 21, domain: "Healthcare", prompt: "Modern preventative healthcare clinic & booking portal", device: "desktop" },
  { id: 22, domain: "Healthcare", prompt: "Telehealth patient wellness & therapy mobile app", device: "mobile" },
  { id: 23, domain: "Education", prompt: "University computer science & student innovation hub", device: "desktop" },
  { id: 24, domain: "Education", prompt: "Interactive design cohort bootcamp curriculum", device: "tablet" },
  { id: 25, domain: "Restaurant", prompt: "Artisanal French bakery & patisserie with printed menu", device: "desktop", lockedTheme: true },
  { id: 26, domain: "Restaurant", prompt: "Neighborhood wood-fired bistro & wine bar", device: "mobile" },
  { id: 27, domain: "Real estate", prompt: "Luxury penthouse real estate showcase and tours", device: "desktop" },
  { id: 28, domain: "Real estate", prompt: "Commercial architecture & property development portal", device: "tablet" },
  { id: 29, domain: "Automotive", prompt: "Electric hypercar configurator & telemetry showcase", device: "desktop", media: [{ key: "car-hero.png", kind: "image" }] },
  { id: 30, domain: "Automotive", prompt: "Bespoke motorsport atelier & track day booking", device: "mobile" },
  { id: 31, domain: "Photography studio", prompt: "Editorial fashion & architecture photography monograph", device: "desktop" },
  { id: 32, domain: "Photography studio", prompt: "Fine art portrait studio gallery", device: "tablet" },
  { id: 33, domain: "Consulting", prompt: "Executive strategy & corporate advisory firm", device: "desktop" },
  { id: 34, domain: "Consulting", prompt: "Climate & sustainability consulting agency", device: "mobile" },
  { id: 35, domain: "Travel", prompt: "Curated Mediterranean boutique travel guide & itineraries", device: "desktop" },
  { id: 36, domain: "Travel", prompt: "Alpine adventure lodge & expedition booking", device: "tablet" },
  { id: 37, domain: "Event platform", prompt: "Global AI & design conference summit schedule & tickets", device: "desktop" },
  { id: 38, domain: "Event platform", prompt: "Music festival lineup & live stage pass hub", device: "mobile" },
  { id: 39, domain: "Corporate business", prompt: "Enterprise B2B SaaS revenue analytics command center", device: "desktop" },
  { id: 40, domain: "Corporate business", prompt: "Global logistics & supply chain telemetry platform", device: "tablet" },
];

let failures = 0;
const personalities = new Set<string>();
const motionTypes = new Set<string>();

for (const item of ODI_BENCHMARK_40) {
  const theme = item.lockedTheme ? DEFAULT_LIGHT_THEME : DEFAULT_AUTO_THEME;
  const spec = orchestrateDesignSpec({
    prompt: item.prompt,
    themeConfig: theme,
    deviceTarget: item.device,
    mediaAssets: item.media || [],
    projectId: `bench-${item.id}`,
  });
  const compiled = compileDesignSpec(spec);
  personalities.add(spec.typography.personality);
  motionTypes.add(spec.motion.personality);

  const themePreserved =
    !item.lockedTheme || spec.preferences.explicitThemeLocked === true;
  const mediaRespected =
    !item.media ||
    spec.imagery.assets.some((a) => a.sourceKind === "user-uploaded");

  if (!compiled.valid || !themePreserved || !mediaRespected) {
    failures++;
    console.error("FAIL ODI #" + item.id, { compiled: compiled.valid, themePreserved, mediaRespected });
  }
}

const followUpCheck = [
  detectAffectedDesignDomains("Make the hero more cinematic"),
  detectAffectedDesignDomains("Change the typography to an editorial serif style"),
  detectAffectedDesignDomains("Add subtle parallax to the project gallery"),
  detectAffectedDesignDomains("Change the accent color but preserve the background"),
];

console.log("=== OPENBOLT UNIFIED DESIGN INTELLIGENCE (ODI) 40-PROMPT BENCHMARK ===");
console.log("Total Briefs:", ODI_BENCHMARK_40.length, "| Failures:", failures);
console.log("Typography Personalities:", [...personalities].join(", "));
console.log("Motion Personalities:", [...motionTypes].join(", "));
console.log("Follow-Up Domain Routing Sample:", JSON.stringify(followUpCheck));
if (failures > 0) process.exit(1);
