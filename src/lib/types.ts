export type LlmProvider =
  | "gemini"
  | "openai"
  | "anthropic"
  | "groq"
  | "openrouter"
  | "ollama";

export interface SitePlanBrief {
  autoDecide?: boolean;
  brandName?: string;
  tagline?: string;
  colorMode: "ai-custom" | "color-studio";
  headerStyle: "auto" | "floating-pill" | "editorial-split" | "bold-cta" | "sidebar" | "none";
  buttonStyle: ButtonStyleId;
  sections: string[];
  pageLength: "compact" | "standard" | "flagship";
  footerStyle: "auto" | "full" | "minimal" | "none";
}

export type ButtonStyleId =
  | "auto"
  | "pill"
  | "sharp"
  | "brutalist"
  | "glass"
  | "neon"
  | "gold"
  | "gradient";

export interface ButtonStylePreset {
  id: ButtonStyleId;
  label: string;
  previewClass: string;
  promptHint: string;
}

export const BUTTON_STYLES: ButtonStylePreset[] = [
  {
    id: "auto",
    label: "Auto Buttons",
    previewClass: "rounded-xl bg-indigo-600 text-white",
    promptHint: "Choose the buttonStyle prop on Button that best matches the aesthetic.",
  },
  {
    id: "pill",
    label: "Soft Pill",
    previewClass: "rounded-full bg-indigo-600 text-white",
    promptHint: 'Pass buttonStyle="pill" to <Button> components for sleek rounded-full pill CTAs.',
  },
  {
    id: "sharp",
    label: "Sharp Editorial",
    previewClass: "rounded-none bg-zinc-100 text-zinc-950",
    promptHint: 'Pass buttonStyle="sharp" to <Button> components for 0-radius architectural luxury buttons.',
  },
  {
    id: "brutalist",
    label: "Brutalist Offset",
    previewClass: "rounded-none bg-lime-400 text-black border-2 border-black shadow-[2px_2px_0px_#000]",
    promptHint: 'Pass buttonStyle="brutalist" to <Button> components for bold hard-shadow offset buttons.',
  },
  {
    id: "glass",
    label: "Frosted Glass",
    previewClass: "rounded-xl bg-white/10 text-white border border-white/20 backdrop-blur",
    promptHint: 'Pass buttonStyle="glass" to <Button> components for translucent frosted-glass buttons.',
  },
  {
    id: "neon",
    label: "Cyber Neon",
    previewClass: "rounded-lg bg-zinc-950 text-cyan-300 border border-cyan-400/70",
    promptHint: 'Pass buttonStyle="neon" to <Button> components for glowing cyber-outline buttons.',
  },
  {
    id: "gold",
    label: "Luxury Gold",
    previewClass: "rounded-none bg-amber-500 text-zinc-950",
    promptHint: 'Pass buttonStyle="gold" to <Button> components for high-fashion champagne-gold buttons.',
  },
  {
    id: "gradient",
    label: "3D Gradient",
    previewClass: "rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white",
    promptHint: 'Pass buttonStyle="gradient" to <Button> components (or use ShimmerButton) for vibrant gradient CTAs.',
  },
];

export type AestheticId =
  | "auto"
  | "obsidian_3d"
  | "iron_brutal"
  | "stillwater_editorial"
  | "atelier_gold"
  | "swiss_light"
  | "neo_pop";

export interface AestheticPreset {
  id: AestheticId;
  label: string;
  colors: string[];
  fontPair: string;
  cssVars: {
    bg: string;
    surface: string;
    border: string;
    text: string;
    muted: string;
    accent: string;
    accentFg: string;
  };
  promptHint: string;
}

export const AESTHETICS: AestheticPreset[] = [
  {
    id: "auto",
    label: "Auto (AI Picks)",
    colors: ["#6366f1", "#18181b", "#10b981"],
    fontPair: "Dynamic",
    cssVars: {
      bg: "#09090b",
      surface: "#121217",
      border: "rgba(255,255,255,0.1)",
      text: "#f4f4f5",
      muted: "#a1a1aa",
      accent: "#6366f1",
      accentFg: "#ffffff",
    },
    promptHint:
      "Automatically pick the best palette and Google Font pairing for this brand/domain (avoid generic default dark-indigo if an editorial, brutalist, or light theme fits better).",
  },
  {
    id: "iron_brutal",
    label: "Iron Brutal",
    colors: ["#09090b", "#f97316", "#fafafa"],
    fontPair: "Oswald + Inter",
    cssVars: {
      bg: "#09090b",
      surface: "#141416",
      border: "rgba(255,255,255,0.14)",
      text: "#fafafa",
      muted: "#a1a1aa",
      accent: "#f97316",
      accentFg: "#09090b",
    },
    promptHint:
      "Athletic/Industrial Brutalist: pitch-black #09090b background, bold fiery orange #f97316 accents, crisp sharp borders, massive uppercase condensed display headlines using style={{ fontFamily: \"'Oswald', sans-serif\" }} with tight tracking.",
  },
  {
    id: "stillwater_editorial",
    label: "Stillwater Editorial",
    colors: ["#f5f0e8", "#292524", "#a16207"],
    fontPair: "Playfair Display + Inter",
    cssVars: {
      bg: "#f5f0e8",
      surface: "#ebe4d6",
      border: "rgba(41,37,36,0.14)",
      text: "#1c1917",
      muted: "#57534e",
      accent: "#92400e",
      accentFg: "#fef3c7",
    },
    promptHint:
      "Warm Editorial Luxury / Wellness: warm parchment #f5f0e8 canvas, deep espresso #1c1917 text, refined serif headlines with italic accents using style={{ fontFamily: \"'Playfair Display', serif\" }}, generous whitespace.",
  },
  {
    id: "atelier_gold",
    label: "Atelier Forest & Gold",
    colors: ["#071a12", "#d4af37", "#ecfdf5"],
    fontPair: "Cormorant Garamond + Plus Jakarta Sans",
    cssVars: {
      bg: "#071a12",
      surface: "#0d261b",
      border: "rgba(212,175,55,0.22)",
      text: "#ecfdf5",
      muted: "#a7c4b5",
      accent: "#d4af37",
      accentFg: "#071a12",
    },
    promptHint:
      "High-Fashion Atelier: deep forest green #071a12 background, champagne gold #d4af37 accents & borders, luxury serif display typography using style={{ fontFamily: \"'Cormorant Garamond', serif\" }} paired with clean sans body.",
  },
  {
    id: "obsidian_3d",
    label: "3D Obsidian AI",
    colors: ["#09090b", "#6366f1", "#22d3ee"],
    fontPair: "Space Grotesk + JetBrains Mono",
    cssVars: {
      bg: "#09090b",
      surface: "#121218",
      border: "rgba(255,255,255,0.1)",
      text: "#f4f4f5",
      muted: "#a1a1aa",
      accent: "#6366f1",
      accentFg: "#ffffff",
    },
    promptHint:
      "Futuristic 3D AI SaaS: obsidian #09090b, electric indigo/cyan glows, Space Grotesk display headings style={{ fontFamily: \"'Space Grotesk', sans-serif\" }} + JetBrains Mono labels, Particle3DCanvas & Floating3DCard.",
  },
  {
    id: "swiss_light",
    label: "Swiss Minimal Light",
    colors: ["#ffffff", "#18181b", "#2563eb"],
    fontPair: "Plus Jakarta Sans",
    cssVars: {
      bg: "#ffffff",
      surface: "#f4f4f5",
      border: "rgba(24,24,27,0.12)",
      text: "#09090b",
      muted: "#52525b",
      accent: "#2563eb",
      accentFg: "#ffffff",
    },
    promptHint:
      "Crisp Swiss Light Mode: pure white #ffffff & soft zinc-100 surfaces, deep ink #09090b text, cobalt blue #2563eb accents, clean 1px borders, Plus Jakarta Sans typography style={{ fontFamily: \"'Plus Jakarta Sans', sans-serif\" }}.",
  },
  {
    id: "neo_pop",
    label: "Neo-Brutalist Pop",
    colors: ["#fefce8", "#000000", "#a3e635"],
    fontPair: "Syne + Space Mono",
    cssVars: {
      bg: "#fefce8",
      surface: "#fef9c3",
      border: "#09090b",
      text: "#09090b",
      muted: "#3f3f46",
      accent: "#a3e635",
      accentFg: "#09090b",
    },
    promptHint:
      "Neo-Brutalist Pop: warm cream #fefce8 canvas, hard 2px solid black borders with offset drop shadows (shadow-[4px_4px_0px_#000]), acid lime #a3e635 accents, bold Syne headings style={{ fontFamily: \"'Syne', sans-serif\" }}.",
  },
];

export type GeneratedFiles = Record<string, string>;

export interface UploadedMediaAsset {
  id: string;
  key: string;
  kind: "image" | "video";
  dataUrl: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  filesChanged?: string[];
  architecturalPlan?: string;
  timestamp: number;
}

export interface DesignSectionPlan {
  order: number;
  name: string;
  purpose: string;
  layoutStructure: string;
  imageDirection: string;
  interactionRequirement: string;
}

export interface DesignBlueprint {
  industry: string;
  category: string;
  audience: string;
  conversionGoal: string;
  brandPersonality: string;
  artDirection: string;
  layoutArchitecture: string;
  heroComposition: string;
  heroStructure: string;
  navigationStructure: string;
  sectionSequence: DesignSectionPlan[];
  typography: {
    headingFont: string;
    bodyFont: string;
    scale: string;
    lineHeight: string;
    letterSpacing: string;
    contentWidth: string;
    alignment: string;
  };
  imagePlan: {
    subjects: string;
    photographyStyle: string;
    aspectRatio: string;
    overlayTreatment: string;
    curatedUrls: string[];
  };
  visualDepth: string;
  spacingSystem: string;
  imageDirection: string;
  animationDirection: string;
  responsiveBehavior: string;
  componentRequirements: string[];
  interactionRequirements: string[];
}

export interface ProjectVersion {
  id: string;
  label: string;
  prompt: string;
  files: GeneratedFiles;
  theme?: ThemeConfig;
  designBlueprint?: DesignBlueprint;
  createdAt: number;
}

export type SemanticColorRole =
  | "primary"
  | "primaryFg"
  | "primaryHover"
  | "secondary"
  | "secondaryFg"
  | "accent"
  | "accentFg"
  | "bg"
  | "surface"
  | "elevatedSurface"
  | "text"
  | "muted"
  | "border"
  | "inputBg"
  | "focusRing"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "gradientFrom"
  | "gradientTo"
  | "shadowColor"
  | "overlayColor";

export interface ThemeConfig {
  id: string;
  name: string;
  mode: "light" | "dark" | "auto";
  isAuto?: boolean;
  tokens: Record<SemanticColorRole, string>;
  lockedRoles?: Partial<Record<SemanticColorRole, boolean>>;
  gradientAngle?: number;
}

export interface PaletteCollectionItem {
  id: string;
  name: string;
  collection: string;
  mode: "light" | "dark";
  description: string;
  tokens: Record<SemanticColorRole, string>;
}

export interface ProviderModel {
  id: string;
  label: string;
}

export interface ProviderConfig {
  id: LlmProvider;
  label: string;
  placeholder: string;
  defaultModel: string;
  models: ProviderModel[];
  docsUrl: string;
}

export const PROVIDERS: ProviderConfig[] = [
  {
    id: "gemini",
    label: "Google Gemini",
    placeholder: "AIza... or AQ... (Google AI Studio)",
    defaultModel: "gemini-3.5-flash-lite",
    models: [
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro (Flagship)" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
      { id: "gemini-3.5-flash", label: "Gemini 3.5 Flash" },
      { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite (Fast)" },
      { id: "gemini-3-flash-preview", label: "Gemini 3 Flash Preview" },
    ],
    docsUrl: "https://aistudio.google.com/apikey",
  },
  {
    id: "openai",
    label: "OpenAI",
    placeholder: "sk-... (OpenAI API Key)",
    defaultModel: "gpt-4.1",
    models: [
      { id: "gpt-5", label: "GPT-5 (Flagship)" },
      { id: "gpt-4.1", label: "GPT-4.1" },
      { id: "gpt-4o", label: "GPT-4o" },
      { id: "o4-mini", label: "o4-mini (Reasoning)" },
      { id: "gpt-4.1-mini", label: "GPT-4.1 Mini" },
      { id: "gpt-4o-mini", label: "GPT-4o Mini" },
    ],
    docsUrl: "https://platform.openai.com/api-keys",
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    placeholder: "sk-ant-... (Anthropic API Key)",
    defaultModel: "claude-sonnet-4-20250514",
    models: [
      { id: "claude-opus-4-20250514", label: "Claude Opus 4 (Flagship)" },
      { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
      { id: "claude-3-7-sonnet-20250219", label: "Claude 3.7 Sonnet" },
      { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
      { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
    ],
    docsUrl: "https://console.anthropic.com/",
  },
  {
    id: "groq",
    label: "Groq",
    placeholder: "gsk_... (Groq API Key)",
    defaultModel: "openai/gpt-oss-120b",
    models: [
      { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Groq)" },
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B (Groq)" },
      { id: "meta-llama/llama-4-maverick-17b-128e-instruct", label: "Llama 4 Maverick 17B (Groq)" },
      { id: "meta-llama/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout 17B (Groq)" },
      { id: "qwen/qwen3-32b", label: "Qwen 3 32B (Groq)" },
    ],
    docsUrl: "https://console.groq.com/keys",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    placeholder: "sk-or-... (OpenRouter API Key)",
    defaultModel: "anthropic/claude-sonnet-4",
    models: [
      { id: "anthropic/claude-opus-4", label: "Claude Opus 4 (OpenRouter)" },
      { id: "anthropic/claude-sonnet-4", label: "Claude Sonnet 4 (OpenRouter)" },
      { id: "openai/gpt-4.1", label: "GPT-4.1 (OpenRouter)" },
      { id: "openai/gpt-4o", label: "GPT-4o (OpenRouter)" },
      { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro (OpenRouter)" },
      { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (OpenRouter)" },
      { id: "deepseek/deepseek-r1", label: "DeepSeek R1 (OpenRouter)" },
      { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B Free (OpenRouter)" },
    ],
    docsUrl: "https://openrouter.ai/keys",
  },
  {
    id: "ollama",
    label: "Ollama (Local)",
    placeholder: "http://localhost:11434 (optional URL)",
    defaultModel: "qwen2.5-coder:14b",
    models: [
      { id: "qwen2.5-coder:32b", label: "Qwen 2.5 Coder 32B (Local)" },
      { id: "qwen2.5-coder:14b", label: "Qwen 2.5 Coder 14B (Local)" },
      { id: "qwen2.5-coder:7b", label: "Qwen 2.5 Coder 7B (Fast Local)" },
      { id: "deepseek-r1:14b", label: "DeepSeek R1 14B (Local)" },
      { id: "llama3.3:70b", label: "Llama 3.3 70B (Local)" },
      { id: "llama3.2:latest", label: "Llama 3.2 (Local)" },
    ],
    docsUrl: "https://ollama.com",
  },
];
