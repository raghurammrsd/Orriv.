export interface DesignMdPreset {
  id: string;
  name: string;
  category: "Developer & AI" | "Fintech & SaaS" | "Productivity & Studio" | "Editorial & Luxury";
  tagline: string;
  mode: "light" | "dark";
  swatches: string[];
  markdown: string;
}

export const DESIGN_MD_PRESETS: DesignMdPreset[] = [
  {
    id: "linear-precision",
    name: "Linear Precision",
    category: "Developer & AI",
    tagline: "Dark engineering aesthetic, hairline 1px borders, tight tracking",
    mode: "dark",
    swatches: ["#08090A", "#111214", "#5E6AD2", "#F7F8F8"],
    markdown: `# DESIGN.md — Linear Precision

## 1. Visual Atmosphere
- Ultra-clean, low-noise dark engineering interface inspired by precision developer tools.
- Quiet depth achieved through subtle 1px translucent borders rather than heavy drop shadows.

## 2. Color Roles
- Canvas (\`--bg\`): \`#08090A\`
- Surface (\`--surface\`): \`#111214\`
- Elevated Surface (\`--elevated-surface\`): \`#181A1F\`
- Primary (\`--primary\`): \`#5E6AD2\` (Foreground \`#FFFFFF\`)
- Accent (\`--accent\`): \`#8B95F6\`
- Text (\`--text\`): \`#F7F8F8\`, Muted (\`--muted\`): \`#8A8F98\`, Border (\`--border\`): \`#23252A\`

## 3. Typography & Hierarchy
- Display & UI Sans: \`Inter\` or \`Plus Jakarta Sans\` with tight negative tracking (\`-0.03em\`).
- Technical Metadata: \`JetBrains Mono\` at \`11px–12px\`.

## 4. Component & Layout Rules
- Sticky translucent glass header with \`1px\` bottom border; \`rounded-xl\` cards with \`1px\` hairline borders; crisp \`150ms\` hover states.`,
  },
  {
    id: "vercel-monochrome",
    name: "Vercel Monochrome",
    category: "Developer & AI",
    tagline: "High-contrast black & white, architectural grid lines, crisp pills",
    mode: "light",
    swatches: ["#FFFFFF", "#FAFAFA", "#0A0A0A", "#0070F3"],
    markdown: `# DESIGN.md — Vercel Monochrome

## 1. Visual Atmosphere
- Stark, architectural high-contrast monochrome canvas with razor-sharp grid alignment and generous whitespace.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FFFFFF\`, Surface (\`--surface\`): \`#FAFAFA\`, Elevated (\`--elevated-surface\`): \`#F4F4F5\`
- Primary (\`--primary\`): \`#0A0A0A\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#0070F3\`
- Text (\`--text\`): \`#0A0A0A\`, Muted (\`--muted\`): \`#666666\`, Border (\`--border\`): \`#EAEAEA\`

## 3. Typography & Hierarchy
- Display & Body: \`Inter\` / \`Geist\` geometric sans, tight display tracking (\`-0.04em\`), bold \`700\` hero statements.

## 4. Component & Layout Rules
- 12-column architectural grid with visible \`1px\` hairline dividers; sharp \`rounded-md\` or \`rounded-full\` monochrome CTAs; zero heavy blobs.`,
  },
  {
    id: "raycast-command",
    name: "Raycast Command",
    category: "Developer & AI",
    tagline: "Smoked obsidian workspace, coral-red velocity accent, keyboard-first",
    mode: "dark",
    swatches: ["#0B0B0D", "#151518", "#FF6363", "#F4F4F5"],
    markdown: `# DESIGN.md — Raycast Command

## 1. Visual Atmosphere
- Fast, keyboard-centric macOS launcher aesthetic with smoked charcoal surfaces and vibrant coral-red action cues.

## 2. Color Roles
- Canvas (\`--bg\`): \`#0B0B0D\`, Surface (\`--surface\`): \`#151518\`, Elevated (\`--elevated-surface\`): \`#1E1E24\`
- Primary (\`--primary\`): \`#FF6363\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#FF8A65\`
- Text (\`--text\`): \`#F4F4F5\`, Muted (\`--muted\`): \`#9CA3AF\`, Border (\`--border\`): \`#27272E\`

## 3. Typography & Hierarchy
- Crisp \`Inter\` UI sans paired with \`JetBrains Mono\` shortcut kbd badges (\`⌘K\`).

## 4. Component & Layout Rules
- Command-palette search bars, keyboard shortcut pills, and high-density bento extension cards.`,
  },
  {
    id: "supabase-emerald",
    name: "Supabase Emerald",
    category: "Developer & AI",
    tagline: "Deep slate-black canvas with electric emerald green accents",
    mode: "dark",
    swatches: ["#121212", "#1C1C1C", "#3ECF8E", "#EDEDED"],
    markdown: `# DESIGN.md — Supabase Emerald

## 1. Visual Atmosphere
- Developer database & backend aesthetic built on dark graphite cards and crisp emerald-green highlights.

## 2. Color Roles
- Canvas (\`--bg\`): \`#121212\`, Surface (\`--surface\`): \`#1C1C1C\`, Elevated (\`--elevated-surface\`): \`#242424\`
- Primary (\`--primary\`): \`#3ECF8E\` (Foreground \`#0B1F16\`), Accent (\`--accent\`): \`#24B47E\`
- Text (\`--text\`): \`#EDEDED\`, Muted (\`--muted\`): \`#A0A0A0\`, Border (\`--border\`): \`#2E2E2E\`

## 3. Typography & Hierarchy
- Clean \`Inter\` headings + \`JetBrains Mono\` SQL/API snippets and schema tables.

## 4. Component & Layout Rules
- Interactive code tabs, live metric cards, and clean dark borders with subtle emerald focus rings.`,
  },
  {
    id: "anthropic-warm",
    name: "Anthropic Warm Research",
    category: "Developer & AI",
    tagline: "Warm parchment ivory, deep espresso charcoal, terracotta accent",
    mode: "light",
    swatches: ["#FAF9F5", "#F0EEE6", "#D97757", "#141413"],
    markdown: `# DESIGN.md — Anthropic Warm Research

## 1. Visual Atmosphere
- Thoughtful, human-centered AI research aesthetic combining warm cream paper tones with calm terracotta accents.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FAF9F5\`, Surface (\`--surface\`): \`#F0EEE6\`, Elevated (\`--elevated-surface\`): \`#E6E3D8\`
- Primary (\`--primary\`): \`#141413\` (Foreground \`#FAF9F5\`), Accent (\`--accent\`): \`#D97757\`
- Text (\`--text\`): \`#141413\`, Muted (\`--muted\`): \`#6B6962\`, Border (\`--border\`): \`#DFDDD4\`

## 3. Typography & Hierarchy
- Editorial serif (\`Newsreader\` / \`Instrument Serif\`) for research titles paired with clean \`Inter\` / \`DM Sans\` body text.

## 4. Component & Layout Rules
- Generous reading margins, calm pill/rectangle CTAs, and clean research card grids.`,
  },
  {
    id: "openai-research",
    name: "OpenAI Clean Studio",
    category: "Developer & AI",
    tagline: "Pure gallery white, razor-sharp black ink, ultra-minimal framing",
    mode: "light",
    swatches: ["#FFFFFF", "#F7F7F8", "#101010", "#10A37F"],
    markdown: `# DESIGN.md — OpenAI Clean Studio

## 1. Visual Atmosphere
- Museum-clean white gallery layout prioritizing clarity, large media frames, and unhurried typographic hierarchy.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FFFFFF\`, Surface (\`--surface\`): \`#F7F7F8\`, Elevated (\`--elevated-surface\`): \`#EFEFF1\`
- Primary (\`--primary\`): \`#101010\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#10A37F\`
- Text (\`--text\`): \`#101010\`, Muted (\`--muted\`): \`#6E6E80\`, Border (\`--border\`): \`#E5E5EA\`

## 3. Typography & Hierarchy
- Clean geometric sans (\`Inter\` / \`Sohne\`-style), crisp \`-0.025em\` headline tracking, calm paragraph spacing.

## 4. Component & Layout Rules
- Large rounded-2xl media showcases, clean prompt/demo cards, and minimal monochrome buttons.`,
  },
  {
    id: "cursor-ide",
    name: "Cursor Dark IDE",
    category: "Developer & AI",
    tagline: "Deep midnight slate, subtle violet-blue glow, code-native polish",
    mode: "dark",
    swatches: ["#0A0A0C", "#131317", "#7C3AED", "#F5F5F7"],
    markdown: `# DESIGN.md — Cursor Dark IDE

## 1. Visual Atmosphere
- Sleek dark-mode AI editor flagship featuring code-first interactive previews and restrained violet highlights.

## 2. Color Roles
- Canvas (\`--bg\`): \`#0A0A0C\`, Surface (\`--surface\`): \`#131317\`, Elevated (\`--elevated-surface\`): \`#1B1B22\`
- Primary (\`--primary\`): \`#F5F5F7\` (Foreground \`#0A0A0C\`), Accent (\`--accent\`): \`#7C3AED\`
- Text (\`--text\`): \`#F5F5F7\`, Muted (\`--muted\`): \`#9898A6\`, Border (\`--border\`): \`#262630\`

## 3. Typography & Hierarchy
- \`Inter\` UI typography + \`JetBrains Mono\` diff/code blocks.

## 4. Component & Layout Rules
- Interactive editor windows, tab switchers, and crisp \`1px\` bordered feature bento cards.`,
  },
  {
    id: "resend-mail",
    name: "Resend Developer",
    category: "Developer & AI",
    tagline: "Pitch-black obsidian, silver chrome gradients, crisp monospace",
    mode: "dark",
    swatches: ["#000000", "#0F0F11", "#FFFFFF", "#38BDF8"],
    markdown: `# DESIGN.md — Resend Developer

## 1. Visual Atmosphere
- Refined dark developer API brand combining deep black backgrounds with silver typographic contrast and crisp API previews.

## 2. Color Roles
- Canvas (\`--bg\`): \`#000000\`, Surface (\`--surface\`): \`#0F0F11\`, Elevated (\`--elevated-surface\`): \`#17171A\`
- Primary (\`--primary\`): \`#FFFFFF\` (Foreground \`#000000\`), Accent (\`--accent\`): \`#38BDF8\`
- Text (\`--text\`): \`#FAFAFA\`, Muted (\`--muted\`): \`#A1A1AA\`, Border (\`--border\`): \`#27272A\`

## 3. Typography & Hierarchy
- Tight geometric headlines with \`JetBrains Mono\` SDK tabs and webhook logs.

## 4. Component & Layout Rules
- Centered hero with interactive code/SDK switcher, subtle border beams, and high-contrast monochrome CTAs.`,
  },
  {
    id: "stripe-fintech",
    name: "Stripe Crisp Fintech",
    category: "Fintech & SaaS",
    tagline: "Cool alabaster canvas, deep slate ink, tabular numerals & clarity",
    mode: "light",
    swatches: ["#F6F9FC", "#FFFFFF", "#635BFF", "#0A2540"],
    markdown: `# DESIGN.md — Stripe Crisp Fintech

## 1. Visual Atmosphere
- High-trust financial & SaaS aesthetic balancing clean white cards over a cool alabaster canvas.

## 2. Color Roles
- Canvas (\`--bg\`): \`#F6F9FC\`, Surface (\`--surface\`): \`#FFFFFF\`, Elevated (\`--elevated-surface\`): \`#EEF2F6\`
- Primary (\`--primary\`): \`#635BFF\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#00D4B6\`
- Text (\`--text\`): \`#0A2540\`, Muted (\`--muted\`): \`#425466\`, Border (\`--border\`): \`#E3E8EE\`

## 3. Typography & Hierarchy
- Headings: \`Plus Jakarta Sans\` / \`Inter\`, semibold \`600–700\`, tabular numerals (\`tabular-nums\`).

## 4. Component & Layout Rules
- Layered white cards, interactive pricing/revenue calculators, and responsive \`overflow-x-auto\` tables.`,
  },
  {
    id: "shopify-commerce",
    name: "Shopify Commerce",
    category: "Fintech & SaaS",
    tagline: "Fresh off-white & deep forest ink with vibrant emerald CTAs",
    mode: "light",
    swatches: ["#FFFFFF", "#F4F6F4", "#008060", "#111827"],
    markdown: `# DESIGN.md — Shopify Commerce

## 1. Visual Atmosphere
- Energetic modern commerce platform pairing crisp light surfaces with confident emerald CTAs and bold storefront photography.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FFFFFF\`, Surface (\`--surface\`): \`#F4F6F4\`, Elevated (\`--elevated-surface\`): \`#EAEFEA\`
- Primary (\`--primary\`): \`#008060\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#95BF47\`
- Text (\`--text\`): \`#111827\`, Muted (\`--muted\`): \`#4B5563\`, Border (\`--border\`): \`#E5E7EB\`

## 3. Typography & Hierarchy
- Bold \`Plus Jakarta Sans\` display headlines + clean scannable merchant metrics.

## 4. Component & Layout Rules
- Full-bleed merchant photography, interactive storefront theme switcher, and clear conversion-focused CTAs.`,
  },
  {
    id: "coinbase-trust",
    name: "Coinbase Trust Blue",
    category: "Fintech & SaaS",
    tagline: "Pure white canvas, bold royal cobalt blue, institutional clarity",
    mode: "light",
    swatches: ["#FFFFFF", "#F5F8FF", "#0052FF", "#0A0B0D"],
    markdown: `# DESIGN.md — Coinbase Trust Blue

## 1. Visual Atmosphere
- Crisp institutional fintech interface anchored by pure white backgrounds and high-clarity cobalt blue accents.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FFFFFF\`, Surface (\`--surface\`): \`#F5F8FF\`, Elevated (\`--elevated-surface\`): \`#EBF1FF\`
- Primary (\`--primary\`): \`#0052FF\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#1652F0\`
- Text (\`--text\`): \`#0A0B0D\`, Muted (\`--muted\`): \`#5B616E\`, Border (\`--border\`): \`#E2E6EE\`

## 3. Typography & Hierarchy
- Clean \`Inter\` geometric sans with \`tabular-nums\` for live prices and portfolio telemetry.

## 4. Component & Layout Rules
- Rounded pill CTAs, crisp asset tables, and high-contrast security/trust callouts.`,
  },
  {
    id: "notion-editorial",
    name: "Notion Warm Editorial",
    category: "Productivity & Studio",
    tagline: "Warm paper canvas, tactile charcoal ink, approachable clarity",
    mode: "light",
    swatches: ["#FBFBFA", "#F4F3EF", "#191919", "#D9730D"],
    markdown: `# DESIGN.md — Notion Warm Editorial

## 1. Visual Atmosphere
- Warm, distraction-free paper workspace balancing friendly editorial clarity with crisp productivity.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FBFBFA\`, Surface (\`--surface\`): \`#F4F3EF\`, Elevated (\`--elevated-surface\`): \`#ECEAE4\`
- Primary (\`--primary\`): \`#191919\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#D9730D\`
- Text (\`--text\`): \`#191919\`, Muted (\`--muted\`): \`#6B6A65\`, Border (\`--border\`): \`#E4E2DC\`

## 3. Typography & Hierarchy
- Editorial serif (\`Newsreader\` / \`Instrument Serif\`) + \`Inter\` UI text.

## 4. Component & Layout Rules
- Document-inspired cards, interactive toggles/accordions, and clean uncluttered navigation.`,
  },
  {
    id: "framer-studio",
    name: "Framer Kinetic Studio",
    category: "Productivity & Studio",
    tagline: "Bold creative showcase, expressive display type & scroll motion",
    mode: "dark",
    swatches: ["#0D0D0F", "#16161A", "#0099FF", "#FFFFFF"],
    markdown: `# DESIGN.md — Framer Kinetic Studio

## 1. Visual Atmosphere
- High-energy creative design studio built around bold display typography, full-bleed showcase media, and smooth scroll choreography.

## 2. Color Roles
- Canvas (\`--bg\`): \`#0D0D0F\`, Surface (\`--surface\`): \`#16161A\`, Elevated (\`--elevated-surface\`): \`#1F1F25\`
- Primary (\`--primary\`): \`#0099FF\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#A855F7\`
- Text (\`--text\`): \`#FFFFFF\`, Muted (\`--muted\`): \`#9CA3AF\`, Border (\`--border\`): \`#27272E\`

## 3. Typography & Hierarchy
- Display: \`Syne\` or \`Space Grotesk\`, oversized hero headlines with tight tracking + \`DM Sans\` body.

## 4. Component & Layout Rules
- Asymmetric showcase grids, hover-scale media cards, marquees, and sticky storytelling sections.`,
  },
  {
    id: "figma-canvas",
    name: "Figma Collaborative",
    category: "Productivity & Studio",
    tagline: "Crisp studio white, playful multi-tone accents, tactile cards",
    mode: "light",
    swatches: ["#FFFFFF", "#F5F5F5", "#0D99FF", "#1E1E1E"],
    markdown: `# DESIGN.md — Figma Collaborative

## 1. Visual Atmosphere
- Crisp, creative collaborative canvas combining bright neutral surfaces with sharp geometric borders and energetic accent highlights.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FFFFFF\`, Surface (\`--surface\`): \`#F5F5F5\`, Elevated (\`--elevated-surface\`): \`#EBEBEB\`
- Primary (\`--primary\`): \`#0D99FF\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#A259FF\`
- Text (\`--text\`): \`#1E1E1E\`, Muted (\`--muted\`): \`#6B6B6B\`, Border (\`--border\`): \`#E0E0E0\`

## 3. Typography & Hierarchy
- Geometric \`Inter\` / \`Plus Jakarta Sans\` headlines with bold playful confidence.

## 4. Component & Layout Rules
- Interactive canvas previews, multiplayer cursor/comment motifs, and clean rounded-xl bento grids.`,
  },
  {
    id: "apple-hardware",
    name: "Apple Hardware Minimal",
    category: "Editorial & Luxury",
    tagline: "Studio silver-white, crisp SF-style display type, product focus",
    mode: "light",
    swatches: ["#FBFBFD", "#F5F5F7", "#0071E3", "#1D1D1F"],
    markdown: `# DESIGN.md — Apple Hardware Minimal

## 1. Visual Atmosphere
- Iconic industrial-design showcase prioritizing full-bleed product photography, generous whitespace, and ultra-clean typographic pacing.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FBFBFD\`, Surface (\`--surface\`): \`#F5F5F7\`, Elevated (\`--elevated-surface\`): \`#E8E8ED\`
- Primary (\`--primary\`): \`#0071E3\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#1D1D1F\`
- Text (\`--text\`): \`#1D1D1F\`, Muted (\`--muted\`): \`#6E6E73\`, Border (\`--border\`): \`#D2D2D7\`

## 3. Typography & Hierarchy
- Clean \`Inter\` / \`DM Sans\` with tight \`-0.03em\` display headlines and crisp centered product callouts.

## 4. Component & Layout Rules
- Sticky product sub-nav, full-width bento hardware tiles, pill CTAs, and smooth scroll-triggered reveals.`,
  },
  {
    id: "atelier-luxury",
    name: "Atelier Architectural Luxury",
    category: "Editorial & Luxury",
    tagline: "Warm travertine ivory, smoked walnut charcoal, editorial serif",
    mode: "light",
    swatches: ["#F5F2EB", "#EAE5DA", "#24231F", "#75563C"],
    markdown: `# DESIGN.md — Atelier Architectural Luxury

## 1. Visual Atmosphere
- Quiet European architectural flagship inspired by Milanese furniture houses and editorial print publications.

## 2. Color Roles
- Canvas (\`--bg\`): \`#F5F2EB\`, Surface (\`--surface\`): \`#EAE5DA\`, Elevated (\`--elevated-surface\`): \`#E2DDD1\`
- Primary (\`--primary\`): \`#24231F\` (Foreground \`#F5F2EB\`), Accent (\`--accent\`): \`#75563C\`
- Text (\`--text\`): \`#24231F\`, Muted (\`--muted\`): \`#77736A\`, Border (\`--border\`): \`#D8D2C5\`

## 3. Typography & Hierarchy
- Headlines: \`Cormorant Garamond\` or \`Instrument Serif\` (mixed roman + italic emphasis); UI labels in tracked uppercase sans.

## 4. Component & Layout Rules
- Sharp architectural rectangles (\`rounded-none\` or \`rounded-sm\`), \`1px\` hairline borders, zero generic SaaS pills or neon glows.`,
  },
  {
    id: "airbnb-hospitality",
    name: "Airbnb Warm Hospitality",
    category: "Editorial & Luxury",
    tagline: "Bright warm white, coral-rose signature accent, tactile photo cards",
    mode: "light",
    swatches: ["#FFFFFF", "#F7F7F7", "#FF385C", "#222222"],
    markdown: `# DESIGN.md — Airbnb Warm Hospitality

## 1. Visual Atmosphere
- Welcoming, photography-first hospitality marketplace with crisp white surfaces, warm coral-rose highlights, and tactile card interactions.

## 2. Color Roles
- Canvas (\`--bg\`): \`#FFFFFF\`, Surface (\`--surface\`): \`#F7F7F7\`, Elevated (\`--elevated-surface\`): \`#EFEFEF\`
- Primary (\`--primary\`): \`#FF385C\` (Foreground \`#FFFFFF\`), Accent (\`--accent\`): \`#E00B41\`
- Text (\`--text\`): \`#222222\`, Muted (\`--muted\`): \`#717171\`, Border (\`--border\`): \`#DDDDDD\`

## 3. Typography & Hierarchy
- Friendly geometric \`Plus Jakarta Sans\` / \`DM Sans\` with clear price/rating hierarchy.

## 4. Component & Layout Rules
- Horizontal category filter bar, rounded-2xl photo cards with crisp aspect ratios, and interactive booking drawers.`,
  },
];
