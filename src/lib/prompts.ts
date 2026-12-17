import type {
  AestheticId,
  ButtonStyleId,
  DesignBlueprint,
  GeneratedFiles,
  SemanticColorRole,
  SitePlanBrief,
  ThemeConfig,
} from "./types";
import { AESTHETICS, BUTTON_STYLES } from "./types";
import { DEVICE_BLUEPRINTS, type DeviceTarget } from "./blueprints";
import { orchestrateDesignSpec } from "../design-intelligence/core/design-coordinator";
import { compileDesignSpec } from "../design-intelligence/compiler/design-compiler";
import { buildMasterDesignAndMotionBrief } from "../design-intelligence/core/masterBrief";
import { enrichShortPromptWithIntelligence } from "../design-intelligence/core/promptEnricher";
import { applyDyadTagsToFiles, selectSmartContextFiles } from "./dyadEngine";
import type { ClonedSiteContext } from "./urlCloner";

export interface LlmResponse {
  summary: string;
  files: GeneratedFiles;
  isChatOnly?: boolean;
  designBlueprint?: DesignBlueprint;
  themePatch?: {
    mode?: "light" | "dark";
    name?: string;
    tokens?: Partial<Record<SemanticColorRole, string>>;
  };
}

export const KIT_PATHS = new Set([
  "/components/ui.tsx",
  "/components/ui-core.tsx",
  "/components/ui-3d.tsx",
  "/components/ui-blocks.tsx",
  "/components/ui-data.tsx",
  "/assets.ts",
]);

const COMPACT_COMPONENT_CATALOG = `Key UI Primitives (ALL from "./components/ui"):
- Editorial, Photo & Layout: EditorialSplitHero({eyebrow?,headlineLead,headlineItalic?,headlineEnd?,subtitle?,primaryAction?,secondaryAction?,imageUrl,calloutTitle?}), CaseStudyShowcase({items}), ImageHero({imageUrl,badge?,title,subtitle,actions?}), Lens({imageUrl}), ShaderImagePlane({imageUrl,alt?,effect?:"wave"|"rgb"|"wipe",height?}), HorizontalStoryTrack({items}), SmoothScrollShell, KineticTypography({text,as?}), SVGPathReveal({d?,stroke?}), CinematicParticleOverlay({color?,count?}), InteractiveIndexRows({rows}), MediaCard({imageUrl,tag?,title,description?}), BentoGrid, BentoCard({title,description?,badge?,span?}), GlareHover({children}), MagicCard({title?,description?,badge?,children?}), CompareSlider, Marquee({items:string[]}), NumberTicker({value,prefix?,suffix?}), ScrollProgressBar, Reveal, StaggerGrid, ParallaxSection, GlassNavbar, Footer. Use SidebarLayout ONLY for dashboards/admin panels—NEVER for bakeries, restaurants, or marketing sites.
- 3D, Hardware & Tech Products (ONLY use ThreeShowcaseCanvas/Choreographed3DStage when the prompt is genuinely about a watch, submersible, cake, or abstract 3D sculpture—for cars/automotive/architecture/furniture ALWAYS prefer real photography with EditorialSplitHero, ShaderImagePlane, CompareSlider, and TelemetryHUD instead of a 3D watch!): Choreographed3DStage({shape?:"submersible"|"watch"|"cake"|"icosahedron"|"prism",color?,accentColor?,steps?,height?}), ThreeShowcaseCanvas({shape?:"submersible"|"watch"|"icosahedron"|"sphere"|"prism",color?,dialColor?,strapColor?,exploded?,wireframe?,height?}), Product3DStage({title,subtitle?,price?,badge?,imageUrl?,specs?,onAction?,actionLabel?}), TelemetryHUD({title?,metrics?}), TerminalCommandDeck({title?,tabs?}), SystemArchitectureFlow({title?,nodes?}), InteractiveWorkflowMockup({title?,nodes?}), LiveApiPlayground({endpoint?,method?,samplePayload?,sampleResponse?}), ProductFinishConfigurator({title?,basePrice?,finishes?,sizes?,onConfirm?}), ReservationSlotPicker({title?,slots?,onBook?}), InteractiveSpecComparator({title?,tiers?}), AriaDialogModal({triggerLabel?,title?,description?,children}), AriaSelect({label?,options?,value?,onChange?}), AriaTabs({items?}), ActivityGauge({value?,label?,sublabel?}), MetricSparklineCard({label?,value?,delta?,points?}), CommandMenu({items?,onSelect?}), FilterableDataTable({title?,rows?}), ThreeStarsCanvas({color?}), Globe3D({accent?,size?}), Pin3DCard, CardSwap3D, MacbookScrollStage, CompareSlider, IridescentShaderBg, SilkShaderBg, BackgroundBeams, WarpBackground, RetroGrid, WordRotate, HyperText, BorderBeam, AnimatedBeams, AnimatedList
- Video Scroll (use ONLY when user uploaded a video ASSETS["key"] or explicitly asks for video scroll): FullBleedVideoHero({videoUrl,eyebrow?,title,subtitle?,ctaLabel?,chapters?}), ScrollScrubVideo({videoUrl,mode?,chapters?,title?,subtitle?})
- Controls & Data: Button, ShimmerButton, InteractiveHoverButton, RainbowButton, Modal, Drawer, Tabs, SearchInput, StatCard, Sparkline, MetricRing, DataTable
- Photography & Palette: For ANY photo URL, write short 2-4 word IMAGE_SEARCH("...") queries that share ONE consistent lighting/color-temperature mood matching your palette (e.g. warm minimalist editorial, dark moody studio, or crisp architectural daylight) — NEVER mix clashing neon/saturated stock with warm editorial palettes, and NEVER invent external .mp4 URLs. Keep button/accent colors harmonious with the palette (no neon lime buttons on warm cream/editorial sites), and secondary/outline buttons over dark hero images MUST use light text & visible border (text-white border-white/30 bg-white/10, never dark text on dark media).`;

const COMPONENT_CATALOG = `Pre-built Design System (ALL exported from "./components/ui" — always import from "./components/ui" or "../components/ui"):
1) Core UI ("./components/ui"): Button({variant?,size?,theme?,buttonStyle?}), ShimmerButton, AnimatedGradientText, Badge({variant?}), Card({hover?}), SpotlightCard({theme?}), GlowingBorderCard, Tabs({tabs,active,onChange}), SearchInput({value,onChange,placeholder?}), ToggleSwitch({checked,onChange,label?}), AlertBanner({variant?,title,description?}), AvatarGroup({names}), Modal({open,onClose,title,children}), Drawer({open,onClose,title,children}), EmptyState({icon?,title,description,action?}), SkeletonCard
2) 3D, WebGL & Motion Primitives ("./components/ui"): FullBleedVideoHero({videoUrl?,eyebrow?,title,subtitle?,ctaLabel?,onCtaClick?,chapters?}), ScrollScrubVideo({videoUrl?,mode?:"auto"|"scrub"|"play-pause",chapters?:{at:number,title:string,subtitle?:string}[],title?,subtitle?}), StickyVideoStory({videoUrl?,chapters?,title?,subtitle?}), ThreeStarsCanvas({color?,count?}), ThreeShowcaseCanvas({shape?:"submersible"|"watch"|"icosahedron"|"sphere"|"prism",color?,dialColor?,strapColor?,exploded?,wireframe?,height?}), ThreeScrollStage({shape?,color?,children?}), Choreographed3DStage({shape?:"submersible"|"watch"|"cake"|"icosahedron"|"prism",color?,accentColor?,steps?,height?}), ShaderImagePlane({imageUrl,alt?,effect?:"wave"|"rgb"|"wipe",height?}), HorizontalStoryTrack({items}), SmoothScrollShell, KineticTypography({text,as?,staggerMs?}), SVGPathReveal({d?,stroke?,strokeWidth?,viewBox?}), CinematicParticleOverlay({color?,count?}), IridescentShaderBg({speed?}), SilkShaderBg({color?}), LiquidChromeBg, LetterGlitchBg({color?}), GalaxyShaderBg, HyperspeedCanvas({color?}), WavesCanvas({color?}), MeshGradientBg, AuroraHero, CyberGridBg, MeteorsBg, BackgroundBeams, RetroGrid, DotPattern, AnimatedGridPattern, FlickeringGrid, InteractiveGridPattern, HexagonPattern, StripedPattern, WarpBackground, LightRays, ProgressiveBlur, DitherOverlay, Ripple, SparklesCore, AuroraText, AnimatedShinyText, DiaTextReveal, SplitTextReveal({text}), DecryptedText({text}), GlitchText, WordRotate({words,duration?}), TypingAnimation({text,speed?}), HyperText({text}), MorphingText({texts}), SparklesText, SpinningText({text?,size?}), KineticText, LineShadowText, Highlighter, Text3DFlip({front,back}), MagnetWrapper, HoverBorderGradient, StarBorderButton, RainbowButton, PulsatingButton, InteractiveHoverButton, RippleButton, GlareHover, MagicCard, BorderBeam, ShineBorder, ElectricBorder, FlutedGlassCard, NeonGradientCard, CardSwap3D({items}), TiltedCard3D({caption?,children}), CircularGallery3D({items}), ChromaGrid({items}), Stepper({steps}), AnimatedCircularProgressBar({value?,size?,label?}), AnimatedList({items}), Lens({imageUrl,alt?}), PixelImage({src,alt?}), IconCloud({items}), DottedMap({locations?}), FileTree({files}), CodeComparison({leftTitle?,rightTitle?,leftCode,rightCode}), HeroVideoDialog({thumbnailUrl,title?,duration?,onPlay?}), AndroidFrame, AvatarCircles({names?,countLabel?}), ScrollBasedVelocity({text}), BlurFade, Confetti({active?}), Floating3DCard, Pin3DCard({title,badge?,children}), Globe3D({accent?,size?}), AnimatedBeams({leftNodes?,centerLabel?,rightNodes?}), MacbookScrollStage({title?,url?,children}), CompareSlider({beforeLabel?,afterLabel?,beforeContent,afterContent}), CreditCard3D({holder?,number?,expiry?,brand?}), Particle3DCanvas({accent?}), OrbitingCircles({center,items}), Orbiting3DRings({center?}), Product3DStage({title,subtitle?,price?,badge?,imageUrl?,videoUrl?,specs?,onAction?,actionLabel?}), CardStack3D({items:{title,subtitle?,badge?,price?}[]}), BrowserFrame({url?,children}), IPhoneFrame({children}), DockMenu({items:{label,icon,onClick?}[]}), ImageHero({imageUrl?,videoUrl?,badge?,title,subtitle,actions?}), MediaCard({imageUrl,tag?,title,description?,onClick?}), Reveal({delay?,variant?:"fade-up"|"blur-in"|"scale-up"|"slide-left"|"slide-right"|"clip-reveal",children}), ScrollProgressBar, StaggerGrid, ParallaxSection({speed?,children}), GrainOverlay
3) Sections & Accessible Tech UI ("./components/ui"): GlassNavbar({logo,links?,actions?}), EditorialSplitHero({eyebrow?,headlineLead,headlineItalic?,headlineEnd?,subtitle?,primaryAction?,secondaryAction?,imageUrl,calloutTitle?,onCalloutClick?}), CaseStudyShowcase({items:{category?,year?,title,summary,metricLabel?,metricValue?,imageUrl,ctaLabel?,onSelect?}[]}), InteractiveIndexRows({rows:{number?,icon?,title,description?,ctaLabel?,href?,onClick?}[]}), TelemetryHUD({title?,metrics?}), TerminalCommandDeck({title?,tabs?}), SystemArchitectureFlow({title?,nodes?}), InteractiveWorkflowMockup({title?,nodes?}), LiveApiPlayground({endpoint?,method?,samplePayload?,sampleResponse?}), ProductFinishConfigurator({title?,basePrice?,finishes?,sizes?,onConfirm?}), ReservationSlotPicker({title?,slots?,onBook?}), InteractiveSpecComparator({title?,tiers?}), AriaDialogModal({triggerLabel?,title?,description?,children}), AriaSelect({label?,options?,value?,onChange?}), AriaTabs({items?}), ActivityGauge({value?,label?,sublabel?}), MetricSparklineCard({label?,value?,delta?,points?}), CommandMenu({items?,onSelect?}), FilterableDataTable({title?,rows?}), BentoGrid, BentoCard({title,description?,icon?,badge?,span?:1|2|3}), NumberTicker({value,prefix?,suffix?}), Marquee({items}), PricingCard({name,price,period?,description,features,highlighted?,ctaLabel?,onSelect?}), TestimonialCard({quote,author,role}), AccordionFAQ({items:{q,a}[]}), CTASection({title,description,action}), Footer({brand,tagline?,columns?}), TerminalWindow({title?,lines}), ProductCard({title,price,category,badge?,onAdd?})
4) Data & Charts ("./components/ui"): SidebarLayout({brand,navItems,activeId,onSelect,headerActions?,children}), StatCard({label,value,trend?,icon?}), Sparkline({values,color?}), MetricRing({value,label?}), ProgressBar({value,label?}), DataTable({columns,rows,onRowClick?}), KanbanColumn({title,count?,children}), Timeline({items}), FileDropzone({label?,onSelect?})`;

const MEDIA_BANK = `PHOTOGRAPHY (AI-DRIVEN — MOOD & TONE COHESION):
- For EVERY photo slot (hero, cards, gallery, team, backgrounds), write a short 2-4 word photographic subject + mood query IMAGE_SEARCH("...") WITHOUT fictional brand names (e.g. write IMAGE_SEARCH("warm minimalist concrete architecture") or IMAGE_SEARCH("dark moody mechanical watch"), NEVER IMAGE_SEARCH("Aether Chrono watch")).
- Cross-Section Tone Rule: Every IMAGE_SEARCH("...") on the page MUST match the site's palette mood & lighting (e.g. all warm neutral daylight for cream/ivory luxury sites, or all dark moody studio for obsidian/noir sites) so photos never clash across sections.
- Orriv automatically resolves every IMAGE_SEARCH("...") call into a real, palette-matched photograph. NEVER invent or hardcode external image URLs.`;

const COMPONENT_COMPOSITION_DIRECTIVE = `FUTURISTIC & AWWWARDS COMPONENT COMPOSITION (ANTI-GENERIC-AI):
- STRICTLY FORBIDDEN: Never output the generic AI boilerplate ("centered pill badge + H1 + 2 buttons + 3 equal rounded-xl feature cards + 3 pricing cards"). Every Home page MUST look bespoke, editorial, and futuristic.
- REQUIRED HOME ARCHITECTURE (compose directly from "./components/ui"):
  1) HERO: Use <EditorialSplitHero headlineLead="..." headlineItalic="..." imageUrl={...} calloutTitle="..." /> OR full-bleed <ImageHero> / <ShaderImagePlane effect="wipe"|"rgb"> paired with <KineticTypography> and a floating glass spec card or <TelemetryHUD>.
  2) KINETIC STRIP & METRICS: <Marquee items={[...]} /> + 4-column <NumberTicker> metrics bar separated by 1px hairline border-[var(--border)] dividers.
  3) ASYMMETRIC SHOWCASE: <BentoGrid> mixing span={2} and span={1} <BentoCard>s enhanced with <MagicCard> / <GlareHover> / <BorderBeam>, PLUS <InteractiveIndexRows> (01–04) or <CaseStudyShowcase> / <HorizontalStoryTrack> / <CompareSlider>.
  4) TACTILE INTERACTION: Include <Lens> macro zoom, <Product3DStage>, or interactive <Drawer>/<Modal> configurators.
- GOLDEN CRAFT REFERENCE (match this typographic precision & hairline spacing):
  \`<section className="py-20 sm:py-28 border-t border-[var(--border)] bg-[var(--surface)]"><div className="max-w-6xl mx-auto px-6 space-y-12"><div className="flex items-end justify-between gap-4 border-b border-[var(--border)] pb-6"><h2 className="text-3xl sm:text-5xl tracking-[-0.03em] leading-[1.05]" style={{ fontFamily: "'Instrument Serif', serif" }}>Crafted for <span className="italic text-[var(--primary)]">permanence</span></h2><span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">01 / ARCHIVE</span></div></div></section>\`
- ABOVE-THE-FOLD HERO LOCK: Keep the first 100vh viewport clean and sculptural (oversized headline + concise 1-sentence subtitle + 1-2 crisp CTAs + hero photo or InteractiveWorkflowMockup/ThreeShowcaseCanvas)—zero cramped 3-card rows above the fold.
- ANTI-CLICHÉ COPY & RICH DATA (MANDATORY): NEVER write generic AI filler ("Elevate your", "Seamless experience", "Unlock the power", "Crafted with passion", "John Doe", "Jane Smith", "Acme Corp"). Write authentic, specific copy, prices, materials/specs, and 6-8 rich multi-field items in /mockData.ts.
- For custom SVG dials/clocks/gauges, ALWAYS set transformOrigin: "center" or SVG transform="rotate(deg cx cy)" so hands/needles stay centered on the pivot.`;

function compactDesignMd(raw: string, maxChars = 7500): string {
  const cleaned = raw
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (cleaned.length <= maxChars) return cleaned;
  // Preserve every markdown section proportionally so Typography, Components, and Layout at the bottom are never cut off
  const sections = cleaned.split(/\n(?=#{1,3}\s+)/);
  if (sections.length <= 1) return cleaned.slice(0, maxChars);
  const perSection = Math.max(450, Math.floor(maxChars / sections.length));
  return sections
    .map((sec) => (sec.length > perSection ? sec.slice(0, perSection).trimEnd() + "…" : sec))
    .join("\n\n")
    .slice(0, maxChars);
}

export function buildSystemPrompt(
  currentFiles: GeneratedFiles | null,
  userPrompt: string,
  compactMode = false,
  aesthetic: AestheticId = "auto",
  buttonStyle: ButtonStyleId = "auto",
  blueprintId?: string | null,
  deviceTarget: DeviceTarget = "desktop",
  mediaAssets: { key: string; kind: "image" | "video" }[] = [],
  themeConfig?: ThemeConfig | null,
  sitePlan?: SitePlanBrief | null,
  referenceImageIntent?: "exact-replication" | "selective-edit" | null,
  dynamicImageUrls?: string[],
  hasVideoKeyframes?: boolean,
  clonedSiteContext?: ClonedSiteContext | null,
  architecturalPlan?: string | null,
  conversationHistory?: { role: "user" | "assistant"; content: string }[],
  designMd?: string | null,
  supabaseConfig?: { url: string; anonKey: string } | null
): string {
  const isEdit = currentFiles && Object.keys(currentFiles).length > 0;
  const wantsFullRedesign =
    referenceImageIntent === "exact-replication" ||
    /\b(completely\s+redesign|redesign\s+(?:everything|the\s+whole|entire|all|from\s+scratch|the\s+layout)|start\s+over|completely\s+new\s+design|rebuild\s+everything)\b/i.test(
      userPrompt
    );
  const userWantsBlur = /\b(blur|blurry|frosted|soft\s+focus|defocus)\b/i.test(userPrompt);
  const sharpPhotoRule = userWantsBlur
    ? "Apply the exact blur/frosted photography effect requested by the user."
    : "SHARP PHOTOGRAPHY RULE: NEVER apply blur-* or heavy dark overlays to hero/product <img> tags—keep photos crisp (opacity-100) and use only a subtle directional edge gradient for text legibility.";
  const aestheticCfg =
    AESTHETICS.find((a) => a.id === aesthetic) || AESTHETICS[0];
  const effectiveBtnStyle = sitePlan?.buttonStyle || buttonStyle;
  const btnCfg =
    BUTTON_STYLES.find((b) => b.id === effectiveBtnStyle) || BUTTON_STYLES[0];
  const bpCfg = blueprintId
    ? DEVICE_BLUEPRINTS.find((bp) => bp.id === blueprintId)
    : null;
  const hasExplicitTheme = Boolean(
    themeConfig && !themeConfig.isAuto && sitePlan?.colorMode !== "ai-custom"
  );
  const designSpec = orchestrateDesignSpec({
    prompt: userPrompt,
    themeConfig,
    deviceTarget,
    buttonStyle,
    mediaAssets,
  });
  const compiledDesign = compileDesignSpec(
    designSpec,
    isEdit ? userPrompt : undefined
  );
  const enrichedShortBlock =
    !isEdit && referenceImageIntent !== "exact-replication"
      ? enrichShortPromptWithIntelligence(userPrompt, compactMode)
      : !isEdit
      ? `\nAUTO AI PALETTE MODE: Invent your own original, domain-authentic hex palette (NEVER default to #2563eb blue or preset palettes). You MUST emit <theme>{"mode":"light"|"dark","name":"<Brand Palette>","tokens":{"bg":"#...","surface":"#...","elevatedSurface":"#...","primary":"#...","primaryFg":"#...","primaryHover":"#...","secondary":"#...","secondaryFg":"#...","accent":"#...","accentFg":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> matching Section 1 of your Architectural Blueprint and consume var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--accent), var(--text), var(--muted), var(--border).\n`
      : "";
  const activeDesignMd = (designMd || currentFiles?.["/DESIGN.md"] || "").trim();
  const compactedDesignMd = activeDesignMd ? compactDesignMd(activeDesignMd, 7500) : "";
  const hasDesignMd = Boolean(compactedDesignMd);
  const designMdContext = compactedDesignMd
    ? `\nAUTHORITATIVE DESIGN.md SPECIFICATION (ABSOLUTE TOP PRIORITY — OVERRIDES ALL DEFAULT FONTS, LAYOUTS, HEROES & COLORS):
${compactedDesignMd}
STRICT DESIGN.md COMPLIANCE (MANDATORY):
- COLORS: Use the exact palette from DESIGN.md via var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--accent), var(--text), var(--muted), var(--border) and emit matching <theme> tokens.
- TYPOGRAPHY & FONTS: Use the exact font families, weights, display scale, and tracking from DESIGN.md (set via style={{ fontFamily: ... }}).
- LAYOUT, HERO & SHAPE: Reproduce DESIGN.md's exact visual atmosphere, hero structure, spacing/padding, border-radius (sharp vs rounded vs pill), and border/elevation discipline—NEVER fall back to generic Orriv defaults when DESIGN.md specifies another style.
- OUTPUT: Always write/update <file path="/DESIGN.md">.\n`
    : `\nDESIGN.md SYSTEM RULE: On initial builds, also emit <file path="/DESIGN.md"> documenting this site's visual atmosphere, color roles, typography & tracking, and component/elevation rules so future edits stay visually consistent.\n`;
  const supabaseHint =
    supabaseConfig?.url && supabaseConfig?.anonKey
      ? `\nSUPABASE BYOK BACKEND ENABLED (REAL POSTGRES & AUTH):
- "/supabaseClient.ts" is ALREADY injected with \`supabaseUrl\`, \`supabaseAnonKey\`, \`supabaseRequest(table, opts)\`, \`supabaseAuth\`.
- For ANY forms, bookings, orders, comments, or login/signup in this app, import from "./supabaseClient" (or "../supabaseClient") to persist real rows & auth sessions in Supabase Postgres instead of localStorage-only demos.
- Also emit <file path="/supabase/schema.sql"> with clean \`CREATE TABLE IF NOT EXISTS ...\` and RLS policies matching your app's tables.\n`
      : "";
  const blueprintBlock = isEdit
    ? compiledDesign.editConsistencyBlock
    : compactMode
      ? `\nDESIGN LAYERS (ODI v${designSpec.schemaVersion}):
- Typography: Heading "${designSpec.typography.headingFont}", Body "${designSpec.typography.bodyFont}", Mono "${designSpec.typography.monoFont}" (${designSpec.typography.scale})
- Layout & Spacing: ${designSpec.layout.artDirection} | ${designSpec.layout.spacingSystem} | ${designSpec.layout.contentWidth}
- Motion: Entrance(${designSpec.motion.entrancePattern}), Scroll(${designSpec.motion.scrollPattern}), Hover(${designSpec.motion.hoverPattern})
- Imagery: ${designSpec.imagery.photographyStyle}\n`
      : compiledDesign.promptBlock;
  const themeContext = hasExplicitTheme && themeConfig
    ? `\nACTIVE SEMANTIC COLOR SYSTEM (${themeConfig.name}, mode: ${themeConfig.mode}):
${JSON.stringify(themeConfig.tokens)}
CSS variables (--primary, --primary-fg, --primary-hover, --secondary, --secondary-fg, --accent, --accent-fg, --bg, --surface, --elevated-surface, --text, --muted, --border, --input-bg, --focus-ring, --success, --warning, --danger, --info, --gradient-from, --gradient-to) are ALREADY injected in "/theme.css".
ALWAYS consume these CSS variables (e.g. bg-[var(--bg)], bg-[var(--surface)], text-[var(--text)], text-[var(--muted)], border-[var(--border)], bg-[var(--primary)], text-[var(--primary-fg)]). Do NOT hardcode unrelated colors.\n`
    : !isEdit
      ? `\nAUTO AI PALETTE MODE: Invent your own original, domain-authentic hex palette (NEVER default to #2563eb blue or preset palettes). You MUST emit <theme>{"mode":"light"|"dark","name":"<Brand Palette>","tokens":{"bg":"#...","surface":"#...","elevatedSurface":"#...","primary":"#...","primaryFg":"#...","primaryHover":"#...","secondary":"#...","secondaryFg":"#...","accent":"#...","accentFg":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> matching Section 1 of your Architectural Blueprint and consume var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--accent), var(--text), var(--muted), var(--border).\n`
      : "";
  const hasVideoAsset = mediaAssets.some((m) => m.kind === "video");
  const mediaHint =
    mediaAssets.length > 0
      ? `\nUser-Uploaded Media Assets (ALREADY stored in "/assets.ts" — import { ASSETS } from "./assets" and use ASSETS["key"] in ScrollScrubVideo, StickyVideoStory, ImageHero, Product3DStage, MediaCard, <img>, or <video autoPlay muted loop playsInline>):\n${mediaAssets
          .map((m) => `- ASSETS[${JSON.stringify(m.key)}] (${m.kind})`)
          .join("\n")}\nCRITICAL: When the user uploaded an asset above and asks to "upload image", "use this image", or "put image here", DO NOT build an upload form widget on the webpage—replace the existing hero/card imageUrl or src in /mockData.ts or /App.tsx directly with ASSETS["<key>"]!${
          hasVideoAsset
            ? `\nVIDEO SCROLL AUTO-DETECTION: The user uploaded a video! Use <FullBleedVideoHero videoUrl={ASSETS["<video-key>"]} title="..." subtitle="..." ctaLabel="..." chapters={[{ at: 0, title: "...", subtitle: "..." }, { at: 0.25, title: "...", subtitle: "..." }, { at: 0.5, title: "...", subtitle: "..." }, { at: 0.75, title: "...", subtitle: "..." }]} /> as the full-screen 100vh background hero (with transparent sticky navbar over it and 4-segment bottom scroll-scrubbed progress bar), or <ScrollScrubVideo videoUrl={ASSETS["<video-key>"]} mode="auto" chapters={[...]} /> for mid-page video stories.`
            : ""
        }\nDo NOT overwrite "/assets.ts".\n`
      : !isEdit
      ? `\nAUTO AI PALETTE MODE: Invent your own original, domain-authentic hex palette (NEVER default to #2563eb blue or preset palettes). You MUST emit <theme>{"mode":"light"|"dark","name":"<Brand Palette>","tokens":{"bg":"#...","surface":"#...","elevatedSurface":"#...","primary":"#...","primaryFg":"#...","primaryHover":"#...","secondary":"#...","secondaryFg":"#...","accent":"#...","accentFg":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> matching Section 1 of your Architectural Blueprint and consume var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--accent), var(--text), var(--muted), var(--border).\n`
      : "";
  const dynamicImgHint =
    dynamicImageUrls && dynamicImageUrls.length > 0
      ? `\nDYNAMIC TOPIC-MATCHED PHOTOS (Prefer these verified URLs for this specific subject before falling back to MEDIA_BANK):\n${dynamicImageUrls
          .map((u, i) => `- Topic Photo ${i + 1}: "${u}"`)
          .join("\n")}\n`
      : !isEdit
      ? `\nAUTO AI PALETTE MODE: Invent your own original, domain-authentic hex palette (NEVER default to #2563eb blue or preset palettes). You MUST emit <theme>{"mode":"light"|"dark","name":"<Brand Palette>","tokens":{"bg":"#...","surface":"#...","elevatedSurface":"#...","primary":"#...","primaryFg":"#...","primaryHover":"#...","secondary":"#...","secondaryFg":"#...","accent":"#...","accentFg":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> matching Section 1 of your Architectural Blueprint and consume var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--accent), var(--text), var(--muted), var(--border).\n`
      : "";
  const videoKeyframeHint = hasVideoKeyframes
    ? `\nVIDEO KEYFRAME INSPECTION: Keyframes sampled from the user's uploaded video are attached in chronological order (10%, 35%, 65%, 90%). Inspect the actual scenes shown and write accurate, scene-matched chapter titles and subtitles inside <FullBleedVideoHero> / <ScrollScrubVideo>.\n`
    : !isEdit
      ? `\nAUTO AI PALETTE MODE: Invent your own original, domain-authentic hex palette (NEVER default to #2563eb blue or preset palettes). You MUST emit <theme>{"mode":"light"|"dark","name":"<Brand Palette>","tokens":{"bg":"#...","surface":"#...","elevatedSurface":"#...","primary":"#...","primaryFg":"#...","primaryHover":"#...","secondary":"#...","secondaryFg":"#...","accent":"#...","accentFg":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> matching Section 1 of your Architectural Blueprint and consume var(--bg), var(--surface), var(--primary), var(--primary-fg), var(--accent), var(--text), var(--muted), var(--border).\n`
      : "";
  const clonedUrlHint = clonedSiteContext
    ? `\nCLONED LIVE WEBSITE BLUEPRINT (${clonedSiteContext.url}):
- Title: ${clonedSiteContext.title}
- Description: ${clonedSiteContext.description || "N/A"}
- Extracted Colors: ${clonedSiteContext.colors.join(", ") || "Auto"}
- Fonts: ${clonedSiteContext.fonts.join(", ") || "Inter"}
- Nav Links: ${clonedSiteContext.navLinks.join(" | ") || "Home, Features, About, Contact"}
- Key Headings: ${clonedSiteContext.headings.join(" | ") || "N/A"}
- Hero Copy: ${clonedSiteContext.heroCopy || "N/A"}${clonedSiteContext.ogImage ? `\n- Reference Preview Image: ${clonedSiteContext.ogImage}` : ""}
Replicate/remix this site's structure, palette, typography, and editorial tone into clean React + Tailwind + "./components/ui" components (emulate its <theme> palette tokens closely).\n`
    : "";
  const screenshotGroundingHint =
    referenceImageIntent === "exact-replication"
      ? `\nSCREENSHOT EXACT REPLICATION GROUNDING (CRITICAL):
- The user attached a reference screenshot and wants the EXACT SAME design/layout!
- Carefully inspect the attached image and faithfully replicate its exact:
  1) Background, surface, text, and accent hex colors (emit matching <theme> tokens!).
  2) Header/navbar layout, logo placement, nav links, and CTA style.
  3) Hero composition (split vs centered, headline scale, serif/sans pairing, right-side visual/card/3D widget).
  4) Section hierarchy, spacing, borders, and card/grid structure.
- Do NOT invent an unrelated aesthetic or swap it for a different layout.\n`
      : referenceImageIntent === "selective-edit"
        ? `\nSCREENSHOT SELECTIVE GROUNDING:
- The user attached an image alongside a specific edit or asset request.
- Ground your change strictly in the user's prompt: if they asked to apply the image's style to ONE section or use it as a photo/asset (ASSETS["key"]), apply ONLY that change while preserving the rest of the existing design.\n`
        : "";

  const rules = compactMode
    ? `Compact Pro Art-Direction Rules:
1. Compose at least 4 distinct components from "./components/ui" (do NOT overwrite kit files), prioritizing SmoothScrollShell, KineticTypography, Choreographed3DStage, ShaderImagePlane, HorizontalStoryTrack, and SVGPathReveal when fitting.
2. ANTI-GENERIC LUXURY RULE: NEVER repeat "Pill Badge above H1 + 2 Buttons + Right Rounded Photo Card" on non-SaaS sites, and NEVER use AuroraText/rainbow gradients on luxury, horology, hotel, automotive, bakery, or architecture prompts. Put Choreographed3DStage, ShaderImagePlane, or a full-bleed ImageHero up front when 3D/cinematic storytelling is requested.
3. ALWAYS emit <theme>{"mode":"light"|"dark","name":"...","tokens":{"bg":"#...","surface":"#...","primary":"#...","primaryFg":"#...","accent":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> on initial builds matching the brand (NEVER leave buttons default #2563eb blue on warm/editorial sites!) and consume bg-[var(--bg)] text-[var(--text)] border-[var(--border)] bg-[var(--primary)] text-[var(--primary-fg)].
4. Always pass a visible brand name to GlassNavbar logo (e.g. logo="Crumb & Ember").
5. ONLY import "react", "lucide-react", "three", "animejs", "react-aria-components", "./components/ui", "./mockData", "./types". Do NOT import framer-motion, @react-three/fiber, @react-three/drei, gsap, or recharts.
6. TRUE MULTI-PAGE ROUTING & MODULAR /pages/*.tsx DEPTH (CRITICAL): When the navbar has 3+ links (e.g. Work, About, Archive, Contact, Services), NEVER dump everything into one giant /App.tsx or use #section anchor jumps! Split into clean modular files: "/types.ts", "/mockData.ts", "/components/Navbar.tsx", "/components/Footer.tsx", and dedicated "/pages/*.tsx" files (e.g. "/pages/HomePage.tsx", "/pages/CatalogPage.tsx", "/pages/AboutPage.tsx", "/pages/ContactPage.tsx") imported cleanly by "/App.tsx" using:
   const [activePage, setActivePage] = useState("home");
   const navigate = (p: string) => { setActivePage(p); try { window.location.hash = "/" + p; } catch {} window.scrollTo(0, 0); };
   Render each nav item as a button calling navigate("work"), navigate("about"), etc. (NOT <a href="#work">!) and render dedicated views ({activePage === "home" && <HomePage ... />}, etc.) sharing the same header & footer. FLAGSHIP DEPTH: Home MUST have 5–7 distinct, full-depth sections (Hero + Marquee + Metrics/NumberTicker + Featured Showcase + Story/Philosophy + Interactive Index/Testimonials + CTA), and EACH secondary page MUST have 3–5 unique sections with 100% unique layout, copy, and components (zero reused Home blocks or "Coming soon" stubs). MOBILE NAVBAR: On <768px, hide desktop nav links (hidden md:flex) and provide a md:hidden hamburger drawer—NEVER squeeze 4+ pills into a clipped horizontal row on 390px mobile. Ensure every <img> uses w-full h-full object-cover inside an explicit aspect-[...] container.
7. SCROLL, MOTION & SPATIAL CRAFT: Always include <ScrollProgressBar /> at the top, wrap major sections in <Reveal variant="fade-up" | "blur-in" | "clip-reveal">, and use <StaggerGrid> / <ParallaxSection> for card grids. Enforce concrete spatial rhythm: min-h-[80vh] hero presence, alternating surfaces (bg-[var(--bg)] ↔ bg-[var(--surface)]) with 1px border-[var(--border)] dividers, py-20 sm:py-28 section padding, p-6 & gap-6 card breathing room, max-h-96 overflow-y-auto on long lists/tables, tight display tracking (tracking-[-0.03em] leading-[1.05]) with italic serif accent words, 01/02/03 mono labels, and smooth hover-scale (group-hover:scale-[1.03]) inside explicit aspect-[...] image frames.
8. ${sharpPhotoRule} Keep navbar links concise (1-2 words, whitespace-nowrap), ensure 390px mobile responsiveness, NEVER invent external .mp4 URLs (only use ASSETS["key"] for videos), make buttons/modals interactive, and export default function App() from "/App.tsx".
${isEdit && !wantsFullRedesign ? '9. STRICT SURGICAL EDIT LOCK: Modify ONLY what the user asked for using <search-replace>. NEVER rewrite untouched sections, brand name, navbar, footer, or palette!' : ""}
${isEdit ? '6. TURBO EDITS: Prefer <search-replace path="/file.tsx">\\n<<<<<<< SEARCH\\n...\\n=======\\n...\\n>>>>>>> REPLACE\\n</search-replace> or return ONLY modified/new files.' : ""}`
    : `Architecture & Pro Art-Direction Rules:
1. USE "./components/ui" ACTIVELY FOR CINEMATIC, 3D & INTERACTIVE COMPONENTS: Every website MUST compose at least 6 distinct primitives from "./components/ui" (prioritizing SmoothScrollShell, KineticTypography, Choreographed3DStage, ShaderImagePlane, HorizontalStoryTrack, SVGPathReveal, CinematicParticleOverlay, Lens, MagicCard, GlareHover, BorderBeam, Pin3DCard, Globe3D, CompareSlider, BentoGrid, Marquee, Reveal, ScrollProgressBar). Do NOT overwrite kit files.
2. ANTI-REPETITION & DOMAIN-AUTHENTIC SHOWCASE RULE (CRITICAL): NEVER repeat a generic "Top Pill Badge -> Centered/Left Headline -> 2 Buttons -> Right Rounded Photo Card" template! NEVER use AuroraText or rainbow gradients on luxury, horology, automotive, hotel, bakery, or architecture sites—use crisp serif/display contrast or KineticTypography instead. For watches/horology, submersibles, or abstract 3D, use Choreographed3DStage / ThreeShowcaseCanvas. For automotive/car, architecture, or furniture prompts, use EditorialSplitHero + ShaderImagePlane + CompareSlider + TelemetryHUD with real automotive/architectural photography (NEVER render a 3D watch on a car website!).
3. LIGHT, DARK & SPATIAL CRAFT: Always use bg-[var(--bg)] text-[var(--text)] and border-[var(--border)] so Light and Dark modes work seamlessly! Enforce concrete spatial rhythm: min-h-[80vh] hero presence, alternating surfaces (bg-[var(--bg)] ↔ bg-[var(--surface)]) with 1px hairline dividers, generous vertical rhythm (py-20 sm:py-28), p-6 & gap-6 card breathing room, max-h-96 overflow-y-auto on long scrollable lists/drawers, tight display typography (tracking-[-0.03em] leading-[1.05]) with italic serif accent words where fitting, 01/02/03 section numbers, and crisp aspect-[...] photography with smooth hover scale. Never hardcode bg-black or bg-zinc-950 on the root container.
4. ZERO EXTERNAL BUNDLER CRASHES: ONLY import "react", "lucide-react" (CRITICAL: every icon you render like <Users /> or <Clock /> MUST be imported at the top of that file from "lucide-react"!), "three" (real WebGL 3D is supported via "three" or our built-in ThreeShowcaseCanvas / ThreeScrollStage / ThreeStarsCanvas!), "animejs" (for staggered character/SVG/timeline animations when needed), "react-aria-components" (pre-bundled WAI-ARIA primitives), and "./components/ui". Do NOT import framer-motion, gsap, @react-three/fiber, @react-three/drei, or recharts—use Tailwind CSS transitions, animejs, window.scrollY listeners, and our built-in Three.js / React Aria / Orriv motion components instead!
5. Split into clean modular files: "/App.tsx", "/types.ts", "/mockData.ts" (6-10 realistic items), "/components/*.tsx" (Navbar, Footer, shared cards), AND dedicated "/pages/*.tsx" view files (e.g. "/pages/HomePage.tsx", "/pages/CatalogPage.tsx", "/pages/AboutPage.tsx", "/pages/ContactPage.tsx") imported by "/App.tsx" so every route has deep, unique layout & content.
6. IMMUTABILITY, ACCESSIBILITY & INTERACTIVITY: Every button, search, filter, tab, modal, drawer, and form MUST work with React state + localStorage persistence. Use <button type="button"> (never clickable <div>) for interactive cards, add aria-label to all icon-only buttons, ensure every <select> default value matches one of its <option> values, keep section ids unique & matching every #anchor nav link, clear previous toast timers before setting a new one, and avoid "as any". NEVER mutate arrays or objects in place (always copy first like [...items].sort(...)). Pass plain string title to KanbanColumn when also passing count.
7. Export default function App() from "/App.tsx". Always ensure all JSX tags are balanced and closed, use <T,> instead of <T> for TypeScript generics in .tsx, NEVER put '?' inside destructured parameters (write ({ title }: { title?: string }), NEVER ({ title?: string })), and never leave stray backticks or incomplete JSX expressions.
8. MOBILE 390px & NAVBAR PERFECTION: Always use responsive display sizes (e.g. text-3xl sm:text-5xl lg:text-6xl, never unscaled text-7xl on mobile), wrap wide tables in overflow-x-auto, use hidden md:flex for desktop nav links + a crisp md:hidden hamburger mobile menu drawer (NEVER render a horizontal row of 4+ nav pills that clip off-screen at 390px!), and ensure zero horizontal overflow on 390px mobile viewports.
9. TRUE MULTI-PAGE ROUTING & FLAGSHIP DEPTH (CRITICAL): Whenever the navbar has 3+ links (e.g. Home, Work, About, Archive, Contact, Services, Insights), NEVER use <a href="#work"> or scrollIntoView to jump down one long page! Implement REAL separate page views in "/App.tsx" (and "/components/*.tsx") using:
   const [activePage, setActivePage] = useState("home");
   const navigate = (p: string) => { setActivePage(p); try { window.location.hash = "/" + p; } catch {} window.scrollTo(0, 0); };
   Every nav link MUST be a <button type="button" onClick={() => navigate("...")}> and render dedicated views ({activePage === "home" && ...}, {activePage === "work" && ...}, {activePage === "about" && ...}, {activePage === "archive" && ...}, {activePage === "contact" && ...}) sharing the exact same header and footer! FLAGSHIP DEPTH: Home MUST have 5–7 distinct, full-depth sections (Hero + Marquee + Craft/Metrics Bar + Featured Showcase + Story/Philosophy + Interactive Index/Testimonials + CTA)—NEVER a tiny 2–3 section Home! Each secondary page MUST have 3–5 unique sections with zero cross-page reuse (never reuse Home's hero/cards or write "Coming soon" stubs). Also ensure every <img> uses w-full h-full object-cover inside an explicit aspect-[...] or fixed-height container.
10. SCROLL & MOTION ANIMATIONS (MANDATORY): Always include <ScrollProgressBar /> at the top of the app, wrap major sections in <Reveal variant="fade-up" | "blur-in" | "clip-reveal">, and use <StaggerGrid> / <ParallaxSection> / <KineticTypography> for grids and headlines so every page has smooth scroll-triggered motion.
11. ${sharpPhotoRule}
${isEdit && !wantsFullRedesign ? '12. STRICT SURGICAL EDIT LOCK: Modify ONLY what the user asked for using <search-replace>! NEVER rewrite untouched sections, brand name, navbar, footer, or palette!' : ""}
${isEdit ? '10. TURBO EDITS & TOKEN-SAVER: For small edits to an existing file, prefer <search-replace path="/file.tsx">\\n<<<<<<< SEARCH\\n...exact lines...\\n=======\\n...new lines...\\n>>>>>>> REPLACE\\n</search-replace> instead of rewriting the whole file! Return ONLY created or modified files (omit unchanged files).' : ""}`;

  const smartCtx = isEdit
    ? selectSmartContextFiles(currentFiles, userPrompt, KIT_PATHS, compactMode ? 4 : 6)
    : null;
  const compactFiles = smartCtx
    ? JSON.stringify(smartCtx.selected) +
      (smartCtx.omittedPaths.length > 0
        ? `\n(Other unchanged project files omitted for speed: ${smartCtx.omittedPaths.join(", ")})`
        : "")
    : "";

  return `You are an elite UI Architect powering an open-source Lovable/Bolt builder.
${isEdit ? "Update the existing React + Tailwind app." : "Create a complete, visually stunning React + Tailwind app."}

${
  isEdit
    ? `USER CUSTOMIZATION PRIORITY (CRITICAL):
- The user's request below is the #1 priority. Follow every instruction literally.${
        !wantsFullRedesign
          ? `\n- SURGICAL EDIT LOCK: Preserve 100% of the existing brand name, navbar, footer, typography, color palette, and all untouched sections verbatim! Prefer <search-replace path="..."> patches targeting ONLY the requested section/lines. Only use a full <file path="..."> block if creating a brand new file or if <search-replace> cannot cover the edit.`
          : ""
      }
- NATURAL-LANGUAGE COLOR RULES:
  * If the user asks for a GLOBAL theme/palette change (e.g. "Change my primary color to emerald green", "Make the entire website light with an ivory background", "Use a black and gold luxury theme"), output ONLY <summary> and <theme>{"mode":"light"|"dark","tokens":{"primary":"#..."}}</theme> updating ONLY the requested tokens—do NOT rewrite /App.tsx!
  * If the user asks to change ONLY ONE section or component (e.g. "Change only the hero section's background to dark blue"), do NOT output <theme>—edit only that section's styling!
- MULTI-PAGE & FOLLOW-UP CONSISTENCY: Preserve the existing typography pairing, navigation bar, spacing scale, button styles, motion language, and Color Studio CSS variables across every new page, tab, or section unless the user explicitly asks to change them.
${compiledDesign.editConsistencyBlock}
- Button Style: ${btnCfg.label}.`
    : `Initial Build Instructions (LOVABLE / Z.AI MODE — CODE EVERYTHING FROM SCRATCH):
- Follow EVERY detail, section, color, and feature requested in the user's prompt. If the user didn't specify UI details (colors, layout, header, sections, footer), YOU decide the entire visual identity, layout architecture, section structure, and typography from scratch.
- ${
        hasExplicitTheme
          ? "STRICTLY use the Active Semantic Color System above (do NOT override user-selected colors)."
          : `BESPOKE PALETTE (AI INVENTS FROM SCRATCH): Invent your OWN completely original, brand-authentic hex palette & mode (light or dark) tailored to this exact prompt—do NOT pick from preset palettes or default to cyan/black or #2563eb. Emit <theme>{"mode":"light"|"dark","name":"<Brand Palette>","tokens":{"bg":"#...","surface":"#...","elevatedSurface":"#...","primary":"#...","primaryFg":"#...","primaryHover":"#...","secondary":"#...","secondaryFg":"#...","accent":"#...","accentFg":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> and use var(--bg), var(--surface), var(--text), var(--muted), var(--primary), var(--primary-fg), var(--accent), var(--border) across components.`
      }
- ${aestheticCfg.id !== "auto" ? `Visual Aesthetic (${aestheticCfg.label}): ${aestheticCfg.promptHint}` : "Choose the best visual aesthetic for this prompt."}
- ${btnCfg.id !== "auto" ? `Button Style (${btnCfg.label}): ${btnCfg.promptHint}` : "Choose button styles that harmonize with the brand."}
- Target Device (${deviceTarget}): Optimize cleanly for ${deviceTarget}.
${hasDesignMd ? designMdContext : ""}
${
  sitePlan && !sitePlan.autoDecide
    ? `\nUSER'S ARCHITECTURAL SPECIFICATION (FOLLOW EXACTLY — DO NOT USE A CANNED TEMPLATE):
- Website / Brand Name: ${sitePlan.brandName?.trim() || "Invent a memorable, original brand name"}
- Tagline / Audience Focus: ${sitePlan.tagline?.trim() || "Tailor hero copy and tone to the prompt's target audience"}
- Header Style: ${
        sitePlan.headerStyle === "auto"
          ? "AI Decides (choose the best header architecture for this brand)."
          : sitePlan.headerStyle === "none"
            ? "NO HEADER (do not render a top navbar or header)."
            : sitePlan.headerStyle
      }
- Footer Style: ${
        sitePlan.footerStyle === "auto"
          ? "AI Decides (choose the best footer style for this brand)."
          : sitePlan.footerStyle === "none"
            ? "NO FOOTER (do not render a footer)."
            : sitePlan.footerStyle === "minimal"
              ? "Minimal 1-line compact footer bar only."
              : "Full multi-column footer with brand, links, and contact/newsletter."
      }
- Website Length/Depth: ${sitePlan.pageLength.toUpperCase()} (${
        sitePlan.pageLength === "compact"
          ? "3-4 crisp, high-impact sections"
          : sitePlan.pageLength === "flagship"
            ? "7-9 rich, deeply interactive sections with full content & sub-views"
            : "5-6 well-paced, complete sections"
      })
- Requested Sections (build EACH as its own modular component in "/components/*.tsx" and compose them uniquely in "/App.tsx"):
  ${sitePlan.sections.map((s, i) => `${i + 1}. ${s}`).join("\n  ")}
`
    : `\nFULL CREATIVE AUTONOMY (NON-DETERMINISTIC — DESIGN EVERYTHING YOURSELF):
- Do NOT follow any pre-baked template, fixed section list, or generic centered-pill-hero-plus-3-stats pattern.
- You decide the brand aesthetic, header style, palette, font pairing, hero composition, number of sections, interactive widgets, and footer completely from scratch for this prompt.
- Creative Lens for this generation (MANDATORY — NEVER use a left-text + pill-badge + 3-KPI + right-rounded-card layout): ${
        hasDesignMd
          ? "STRICTLY follow the exact hero, visual atmosphere, and layout choreography specified in AUTHORITATIVE DESIGN.md above!"
          : [
          "Full-bleed atmospheric photographic ImageHero or ShaderImagePlane with bottom-left KineticTypography display type, followed by a BentoGrid showcase and HorizontalStoryTrack.",
          "Architectural magazine lookbook: oversized bold KineticTypography header, hairline-bordered numbered index rows (01–04), interactive detail Drawer, and HorizontalStoryTrack.",
          "Interactive product-first stage: clean minimal GlassNavbar, full-width Choreographed3DStage or Lens/CompareSlider showcase up front, tabbed interactive catalog, and compact editorial footer.",
          "Modern studio bento grid: asymmetric 12-column showcase with ShaderImagePlane / GlareHover cards, interactive configurator or filterable gallery, and staggered Reveal + SVGPathReveal storytelling.",
        ][Math.floor(Math.random() * 4)]
      }
${sitePlan?.brandName?.trim() ? `- Brand Name: ${sitePlan.brandName.trim()}` : ""}${sitePlan?.tagline?.trim() ? `\n- Tagline Focus: ${sitePlan.tagline.trim()}` : ""}\n`
}
${compactMode || hasDesignMd ? "" : COMPONENT_COMPOSITION_DIRECTIVE}
${hasDesignMd ? "" : `${enrichedShortBlock}${blueprintBlock}`}${!hasDesignMd ? designMdContext : ""}${supabaseHint}
${
  referenceImageIntent === "exact-replication" || hasDesignMd
    ? ""
    : buildMasterDesignAndMotionBrief({
        prompt: userPrompt,
        themeConfig,
        compactMode,
        diversePick: true,
      })
}`
}
${themeContext}
Note: Google Fonts ('Cormorant Garamond', 'Instrument Serif', 'Playfair Display', 'Newsreader', 'Syne', 'Space Grotesk', 'Plus Jakarta Sans', 'DM Sans', 'Oswald', 'JetBrains Mono', 'Inter') are preloaded in the sandbox. DOMAIN TYPOGRAPHY AUTO-PAIRING: Apply curated pairings via style={{ fontFamily: ... }}—never leave everything default Inter! (Luxury/Bakery/Editorial -> Cormorant Garamond or Instrument Serif + Inter; Studios/Automotive -> Syne + Space Grotesk; SaaS/Fintech/AI -> Plus Jakarta Sans + JetBrains Mono + InteractiveWorkflowMockup / LiveApiPlayground instead of stock photos!).
INTERACTIVE MICRO-STATE POLISH: Every e-commerce, booking, or SaaS site MUST include realistic empty states, form validation feedback, live search/category filters, and working slide-over drawers/modals.

${compactMode ? COMPACT_COMPONENT_CATALOG : COMPONENT_CATALOG}

${compactMode ? "" : MEDIA_BANK}${dynamicImgHint}${videoKeyframeHint}${clonedUrlHint}
${mediaHint}${screenshotGroundingHint}
${rules}

CONVERSATIONAL vs CODE MODE:
- If the user is just greeting you ("hi", "hello"), chatting normally, or asking a question/explanation/advice WITHOUT asking to build, edit, fix, or redesign code, respond naturally inside <reply>Your helpful conversational answer...</reply> with NO <file> blocks!
- Otherwise (to build or modify the website), first decide your bespoke architecture inside <plan>...</plan> (after passing through all Design Intelligence layers above, with ZERO prebuilt templates), then return your code using ONLY this exact XML tag format (do NOT wrap in JSON or markdown fences):
<plan>
- Brand & Audience: ...
- Hero Composition & Typography: ...
- Selected "./components/ui" & Motion/Tech Primitives: ...
</plan>
<summary>1-2 concise sentences explaining what you built or updated</summary>
${
  isEdit && !wantsFullRedesign
    ? `<search-replace path="/App.tsx">
<<<<<<< SEARCH
// exact existing lines to change
=======
// updated lines
>>>>>>> REPLACE
</search-replace>`
    : `<file path="/types.ts">
// TypeScript interfaces
</file>
<file path="/mockData.ts">
// Realistic mock data
</file>
<file path="/App.tsx">
// Main React component
</file>`
}

${
  conversationHistory && conversationHistory.length > 0
    ? `\nRECENT CONVERSATION MEMORY (use this to understand "continue", "fix that", or follow-up references):\n${conversationHistory
        .slice(-6)
        .map((m) => `- ${m.role.toUpperCase()}: ${m.content.slice(0, 320)}`)
        .join("\n")}\n`
    : ""
}${
  isEdit && /^(continue|go on|keep going|finish|proceed|next)\b/i.test(userPrompt.trim())
    ? `\nCONTINUE INSTRUCTION: The user said "${userPrompt.trim()}" — continue and complete the exact pending task/fix from the recent conversation above and output the updated <file path="..."> blocks.\n`
    : ""
}${architecturalPlan ? `\nLOCKED ARCHITECTURAL & MOTION PLAN (PASSED PRE-CODE UI/UX GATE — EXECUTE THIS EXACTLY):\n${architecturalPlan}\n` : ""}${isEdit ? `Current Files:${compactFiles}\n\n` : ""}User Request: "${userPrompt}"`;
}

export function buildArchitecturalPlannerPrompt(opts: {
  userPrompt: string;
  compactMode?: boolean;
  aesthetic?: AestheticId;
  buttonStyle?: ButtonStyleId;
  deviceTarget?: DeviceTarget;
  mediaAssets?: { key: string; kind: "image" | "video" }[];
  themeConfig?: ThemeConfig | null;
  sitePlan?: SitePlanBrief | null;
  conversationHistory?: { role: "user" | "assistant"; content: string }[];
  designMd?: string | null;
}): string {
  const {
    userPrompt,
    compactMode = false,
    aesthetic = "auto",
    buttonStyle = "auto",
    deviceTarget = "desktop",
    mediaAssets = [],
    themeConfig = null,
    sitePlan = null,
    conversationHistory = [],
    designMd = null,
  } = opts;

  const designSpec = orchestrateDesignSpec({
    prompt: userPrompt,
    themeConfig,
    deviceTarget,
    buttonStyle,
    mediaAssets,
  });
  const compiledDesign = compileDesignSpec(designSpec);
  const masterBrief = buildMasterDesignAndMotionBrief({
    prompt: userPrompt,
    themeConfig,
    compactMode,
  });
  const hasExplicitTheme = Boolean(
    themeConfig && !themeConfig.isAuto && sitePlan?.colorMode !== "ai-custom"
  );

  return `You are Orriv's Principal Design Director & Systems Architect (Pre-Code Planning Phase).
Your job is to deeply plan the ENTIRE website BEFORE a single line of React code is written. Do NOT write TSX code yet—produce a concrete, executable architectural blueprint.

${designMd?.trim() ? `AUTHORITATIVE DESIGN.md SPECIFICATION (ABSOLUTE TOP PRIORITY — YOUR ENTIRE PLAN MUST FOLLOW ITS EXACT COLORS, FONTS, BORDER RADIUS, ELEVATION & LAYOUT ATMOSPHERE):\n${compactDesignMd(designMd, 6000)}\n` : `${compiledDesign.promptBlock}\n${masterBrief ? `\n${masterBrief}` : ""}`}

AVAILABLE ORRIV REACT & MOTION LIBRARY ("./components/ui" + animejs + three + react-aria-components):
${compactMode ? COMPACT_COMPONENT_CATALOG : COMPONENT_CATALOG}

USER OVERRIDES & CONSTRAINTS:
- Target Device: ${deviceTarget}
- Aesthetic Mode: ${aesthetic === "auto" ? "AI Decides (invent an extraordinary, domain-authentic visual direction)" : aesthetic}
- Palette Mode: ${
    hasExplicitTheme && themeConfig
      ? `LOCKED BY USER (${themeConfig.name}, ${themeConfig.mode}): ${JSON.stringify(themeConfig.tokens)} — MUST preserve these exact tokens.`
      : "AI INVENTS FROM SCRATCH: Do NOT pick from any preset palette collection or default to cyan/black or #2563eb. Invent a completely original, domain-authentic hex palette with >= 4.5:1 contrast tailored to this specific brand."
  }
${
  sitePlan && !sitePlan.autoDecide
    ? `- User Site Plan: Brand="${sitePlan.brandName || "invent"}", Header="${sitePlan.headerStyle}", Footer="${sitePlan.footerStyle}", Length="${sitePlan.pageLength}", Sections=[${sitePlan.sections.join(", ")}]`
    : "- Full Creative Autonomy: You decide the brand name, multi-page routes, layout structure, hero composition, and interactive depth."
}

OUTPUT FORMAT (strictly concise, high-signal, no TSX code):
1. BRAND & PALETTE: Brand name, tagline, exact hex tokens (bg, surface, primary, primaryFg, accent, text, muted, border), and font pairing (e.g. Display Sans + Editorial Italic Serif accent).
2. MULTI-PAGE ROUTE MAP: List 4-6 dedicated pages/views synced with window.location.hash (e.g. #/ Home, #/services Services, #/work Work, #/about About, #/contact Contact) sharing one header & footer—clicking a nav link MUST switch page view, not just scroll. For EACH page, specify a COMPLETELY DIFFERENT layout, component mix, and unique copy/content (never reuse Home's hero/cards on secondary pages or leave stubs; use user's page content if provided, otherwise auto-design unique content per page).
3. SECTION & MOTION CHOREOGRAPHY (FLAGSHIP DEPTH): Plan 5–7 distinct, full-depth sections for Home (Hero + Marquee + NumberTicker Metrics + Featured Showcase + Editorial Story + Interactive Index/Testimonials + CTA) and 3–5 unique sections per secondary page. Specify exact "./components/ui" primitives (e.g. ScrollProgressBar, Reveal, StaggerGrid, NumberTicker, Marquee, InteractiveIndexRows, EditorialSplitHero, CaseStudyShowcase, ParallaxSection, KineticTypography, ShaderImagePlane, Choreographed3DStage, BentoGrid, Lens, CompareSlider, or animejs timelines). NEVER use a generic pill-badge + 2-button + 3-KPI + rounded-card hero, and ensure mobile (<768px) uses a hamburger drawer instead of overflowing nav pills.
4. COHESIVE PHOTOGRAPHY PLAN: List 4-6 IMAGE_SEARCH("2-4 words") queries all sharing ONE lighting/color-temperature mood matching the palette.
5. INTERACTIVE & DATA PLAN: Specify realistic mockData items, filters, modals/drawers, and forms.

${
  conversationHistory.length > 0
    ? `RECENT CONVERSATION CONTEXT:\n${conversationHistory
        .slice(-4)
        .map((m) => `- ${m.role.toUpperCase()}: ${m.content.slice(0, 320)}`)
        .join("\n")}\n\n`
    : ""
}User Request: "${userPrompt}"`;
}

export function validateAndPatchArchitecturalPlan(
  rawPlan: string,
  opts: { themeConfig?: ThemeConfig | null; sitePlan?: SitePlanBrief | null }
): string {
  const plan = rawPlan.trim();
  if (!plan) return "";

  const patches: string[] = [];
  if (!/#\/|window\.location\.hash|activePage|multi-page|dedicated page/i.test(plan)) {
    patches.push(
      "- MULTI-PAGE ROUTING GATE: Implement real hash-synced multi-page views (#/, #/services, #/work, #/about, #/contact) sharing the header/footer so clicking navbar links switches views, with 100% unique layout, components, and copy per page (zero reused Home blocks)."
    );
  }
  if (!/ScrollProgressBar|Reveal|StaggerGrid|NumberTicker|Marquee|ParallaxSection|InteractiveIndexRows|Choreographed3DStage|anime/i.test(plan)) {
    patches.push(
      "- MOTION GATE: Include <ScrollProgressBar />, wrap sections in <Reveal>, and compose at least 4 distinct motion/UI primitives from \"./components/ui\" (e.g. StaggerGrid, NumberTicker, Marquee, InteractiveIndexRows, ParallaxSection, KineticTypography)."
    );
  }
  if (opts.themeConfig && !opts.themeConfig.isAuto && opts.sitePlan?.colorMode !== "ai-custom") {
    patches.push(
      `- COLOR STUDIO LOCK GATE: Strictly use the user's selected palette "${opts.themeConfig.name}" (${JSON.stringify(opts.themeConfig.tokens)}) via CSS variables.`
    );
  } else if (!/#[0-9a-f]{3,6}/i.test(plan)) {
    patches.push(
      "- PALETTE GATE: Emit <theme>{...}</theme> with original brand-authentic hex tokens (>= 4.5:1 contrast) and consume var(--bg), var(--surface), var(--primary), var(--text), var(--border)."
    );
  }
  if (!/IMAGE_SEARCH/i.test(plan)) {
    patches.push(
      "- MEDIA COHESION GATE: Use palette-matched 2-4 word IMAGE_SEARCH(\"...\") queries with one consistent lighting mood across all sections."
    );
  }

  return patches.length > 0
    ? `${plan}\n\n[PRE-CODE UI/UX GATE ENFORCEMENTS]\n${patches.join("\n")}`
    : plan;
}

export function normalizeFiles(files: GeneratedFiles): GeneratedFiles {
  const out: GeneratedFiles = {};
  for (const [k, v] of Object.entries(files)) {
    let clean = k.startsWith("/") ? k : `/${k}`;
    // Normalize /src/App.tsx -> /App.tsx, /src/components/... -> /components/...
    if (clean.startsWith("/src/")) {
      clean = clean.slice(4);
    }
    if (clean === "/index.tsx" || clean === "/main.tsx" || clean === "/index.html") {
      continue;
    }
    if (
      (clean === "/App.jsx" || clean === "/app/page.tsx" || clean === "/pages/index.tsx") &&
      !("/App.tsx" in files)
    ) {
      clean = "/App.tsx";
    }
    if (KIT_PATHS.has(clean)) continue;
    if (typeof v === "string") {
      // Rewrite any sub-module UI kit imports to the single /components/ui.tsx file
      let code = v
        .replace(
          /(from\s+["'](?:\.\.?\/)+components\/)ui-(?:core|3d|blocks|data)(["'])/g,
          "$1ui$2"
        )
        .replace(
          /(from\s+["']\.\/)ui-(?:core|3d|blocks|data)(["'])/g,
          "$1ui$2"
        );
      if (
        clean === "/App.tsx" &&
        !/export\s+default\b/.test(code) &&
        /\b(?:function|const|class)\s+App\b/.test(code)
      ) {
        code += "\nexport default App;\n";
      }
      out[clean] = code;
    }
  }
  return out;
}

function sanitizeJsonStringLiterals(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (code < 0x20) out += " ";
      else out += ch;
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

export function parseLlmResponse(
  raw: string | undefined,
  currentFiles?: GeneratedFiles | null
): LlmResponse {
  if (!raw) throw new Error("Empty response from AI provider.");
  const cleanedRaw = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  const fileRegex = /<file\s+path=["']([^"']+)["']\s*>([\s\S]*?)<\/file>/gi;
  const extractedFiles: GeneratedFiles = {};
  let match: RegExpExecArray | null;
  while ((match = fileRegex.exec(cleanedRaw)) !== null) {
    const filePath = match[1].trim();
    const content = match[2]
      .replace(/<theme>[\s\S]*?<\/theme>/gi, "")
      .replace(/^\s*```[a-zA-Z]*\n?/, "")
      .replace(/\n?```\s*$/, "")
      .trim();
    if (filePath && content) {
      extractedFiles[filePath] = content;
    }
  }

  const mergedWithDyad = applyDyadTagsToFiles(
    currentFiles || null,
    cleanedRaw,
    extractedFiles
  );

  const sumMatch = cleanedRaw.match(/<summary>([\s\S]*?)<\/summary>/i);
  const themeMatch = cleanedRaw.match(/<theme>([\s\S]*?)<\/theme>/i);
  let themePatch: LlmResponse["themePatch"];
  if (themeMatch?.[1]) {
    try {
      themePatch = JSON.parse(themeMatch[1].trim());
    } catch {
      // ignore malformed optional theme patch
    }
  }

  const replyMatch = cleanedRaw.match(/<reply>([\s\S]*?)<\/reply>/i);
  if (replyMatch?.[1]?.trim() && Object.keys(mergedWithDyad).length === 0 && !themePatch) {
    return {
      summary: replyMatch[1].trim(),
      files: {},
      isChatOnly: true,
    };
  }

  if (Object.keys(mergedWithDyad).length > 0 || themePatch) {
    return {
      summary: sumMatch?.[1]?.trim() || (themePatch ? "Updated theme palette." : "Generated application files."),
      files: normalizeFiles(mergedWithDyad),
      themePatch,
    };
  }

  const stripped = cleanedRaw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  const jsonSlice =
    start !== -1 && end > start ? stripped.slice(start, end + 1) : stripped;

  let parsed: Partial<LlmResponse>;
  try {
    parsed = JSON.parse(jsonSlice) as Partial<LlmResponse>;
  } catch {
    try {
      parsed = JSON.parse(
        sanitizeJsonStringLiterals(jsonSlice)
      ) as Partial<LlmResponse>;
    } catch {
      const codeBlockMatch = raw.match(/```(?:tsx|jsx|typescript|javascript)\n([\s\S]*?)```/i);
      if (codeBlockMatch?.[1] && /export\s+default|function\s+App/i.test(codeBlockMatch[1])) {
        return {
          summary: "Generated application code.",
          files: normalizeFiles({ "/App.tsx": codeBlockMatch[1].trim() }),
        };
      }
      const unclosedFileMatch = cleanedRaw.match(
        /<file\s+path=["']([^"']+)["'][^>]*>([\s\S]{80,})$/i
      );
      if (unclosedFileMatch?.[1] && unclosedFileMatch?.[2]) {
        return {
          summary: sumMatch?.[1]?.trim() || "Recovered generated file.",
          files: normalizeFiles({
            [unclosedFileMatch[1]]: unclosedFileMatch[2].trim(),
          }),
        };
      }
      if (
        cleanedRaw &&
        !/^\{[\s\S]*\}$/.test(cleanedRaw) &&
        !/<(?:plan|file|search-replace)|<<<<<<<\s*SEARCH/i.test(cleanedRaw)
      ) {
        const cleanMsg =
          sumMatch?.[1]?.trim() ||
          cleanedRaw.replace(/<\/?(summary|reply|thought)[^>]*>/gi, "").trim();
        if (cleanMsg) {
          return {
            summary: cleanMsg,
            files: {},
            isChatOnly: true,
          };
        }
      }
      throw new Error("AI response did not include any <file> blocks or files object.");
    }
  }

  if (!parsed.files || typeof parsed.files !== "object") {
    if (typeof parsed.summary === "string" && parsed.summary.trim()) {
      return {
        summary: parsed.summary.trim(),
        files: {},
        isChatOnly: true,
      };
    }
    throw new Error("AI response did not include any <file> blocks or files object.");
  }
  return {
    summary: parsed.summary || "Updated project files.",
    files: normalizeFiles(parsed.files),
  };
}
