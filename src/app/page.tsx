"use client";

import React, { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Sparkles,
  Code2,
  Eye,
  Download,
  Send,
  KeyRound,
  History,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Monitor,
  Tablet,
  Smartphone,
  Wrench,
  Plus,
  Bot,
  User,
  Wand2,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  ImagePlus,
  Layers,
  X,
  Palette,
  ShieldCheck,
  MousePointerClick,
  Boxes,
  PanelLeft,
  MessageSquare,
  LayoutDashboard,
  Square,
  Play,
  FileText,
  LayoutGrid,
  Rocket,
} from "lucide-react";
import LiveAppPreview, {
  DEFAULT_CREATIVE_FX,
  creativeFxToCss,
  type CreativeFxConfig,
  type ViewportMode,
} from "@/components/SandpackPreview";
import ColorStudio from "@/components/ColorStudio";
import QualityInspector from "@/components/QualityInspector";
import VisualEditorPanel from "@/components/VisualEditorPanel";
import StudioSuiteModal, { type SuiteTab } from "@/components/StudioSuiteModal";
import SectionLibraryModal from "@/components/SectionLibraryModal";
import PublishModal from "@/components/PublishModal";
import {
  buildSitemapXml,
  buildStructuredDataJson,
  type SeoConfig,
} from "@/lib/studioTools";
import {
  applyVisualPatchesToFiles,
  type PageSectionInfo,
  type VisualEditPatch,
  type VisualElementInfo,
} from "@/lib/visualEditorSync";
import {
  DEFAULT_QUALITY_CONFIG,
  type BrowserTestReport,
  type LiveDomAudit,
  type QualityIssue,
  type QualityIterationSnapshot,
  type QualityReport,
  type QualityStatus,
} from "@/lib/quality/quality-types";
import {
  buildTargetedRepairPrompt,
  detectQualityRegression,
  runQualityEvaluation,
} from "@/lib/quality/validators";
import {
  BUTTON_STYLES,
  PROVIDERS,
  type ButtonStyleId,
  type ChatMessage,
  type DesignBlueprint,
  type GeneratedFiles,
  type LlmProvider,
  type ProjectVersion,
  type SitePlanBrief,
  type ThemeConfig,
  type UploadedMediaAsset,
} from "@/lib/types";
import { DEVICE_BLUEPRINTS, type DeviceTarget } from "@/lib/blueprints";
import {
  CATEGORY_TEMPLATES,
  type CategoryTemplate,
  type TemplateGroup,
} from "@/lib/categoryTemplates";
import {
  buildInstantTemplateProject,
  getTemplateShowcaseMeta,
} from "@/lib/templateStarter";
import { UI_KIT_FILES } from "@/lib/uiKit";
import { buildSystemPrompt, parseLlmResponse } from "@/lib/prompts";
import { generateDesignBlueprint } from "@/lib/designIntelligence";
import {
  generateHarmonyTheme,
  invertThemeMode,
  themeToCssVariables,
} from "@/lib/colorMath";
import { loadGistSnapshot } from "@/lib/cloudSync";
import { DEFAULT_AUTO_THEME } from "@/lib/palettes";
import { DESIGN_MD_PRESETS } from "@/design-intelligence/knowledge/designMdPresets";
import { extractThemeFromDesignMd } from "@/lib/compileCheck";
import {
  getRememberKeysPref,
  loadKeysFromVault,
  saveKeysToVault,
} from "@/lib/keyVault";

const STARTER_PROMPTS = [
  "Build a 3D trending AI SaaS landing page with MeshGradientBg, interactive Particle3DCanvas hero, Floating3DCard pricing tiers, BentoGrid features, and waitlist Modal.",
  "Build a SaaS revenue & user analytics dashboard using StatCards, Sparkline metrics, MetricRing gauges, and a filterable customer DataTable.",
  "Build a Linear-style issue & sprint tracker with Kanban/List view toggle, priority badges, search, and slide-over Drawer detail editor.",
  "Build a futuristic 3D sneaker & tech storefront with Floating3DCard product showcase, category filters, and working slide-over cart Drawer.",
];

const QUICK_REFINEMENTS = [
  "Change my primary color to emerald green",
  "Make the entire website light with an ivory background",
  "Expand into a full multi-page site (#/, #/about, #/catalog, #/contact) sharing the exact navbar and palette",
  "Add 3D Particle3DCanvas + Floating3DCard hero",
  "Add CSV export & search filter",
];

function detectClientProviderFromInput(val: string): LlmProvider {
  const k = val.trim();
  if (
    /^ollama$/i.test(k) ||
    /^https?:\/\//i.test(k) ||
    /^(localhost|127\.0\.0\.1)(:\d+)?/i.test(k)
  ) {
    return "ollama";
  }
  return "gemini";
}

function pickBestOllamaModel(pulled: string[]): string | null {
  const usable = pulled.filter((n) => !/embed|nomic|mxbai|bge-/i.test(n));
  return (
    usable.find((n) => /qwen2\.5-coder.*(32b|14b)|deepseek-coder-v2/i.test(n)) ||
    usable.find((n) => /qwen2\.5-coder|deepseek-coder|codellama/i.test(n)) ||
    usable.find((n) => /qwen3.*(32b|14b)|llama3\.3|llama-3\.3/i.test(n)) ||
    usable.find((n) => /qwen3|qwen2\.5/i.test(n)) ||
    usable.find((n) => /coder|qwen|llama|gemma|mistral|deepseek/i.test(n)) ||
    usable[0] ||
    pulled[0] ||
    null
  );
}

function isNewWebsitePrompt(prompt: string): boolean {
  const trimmed = prompt.trim();
  if (/^\s*#\s*(?:PROJECT|BUILD|CREATE|WEBSITE|ORRIV)\b/i.test(trimmed)) {
    return true;
  }
  return /^\s*(?:build|create|make|design|generate)\s+(?:me\s+)?(?:a|an)\s+(?!new\s+(?:page|section|modal|tab|drawer|card|button|component)\b)/i.test(
    trimmed
  );
}

const SECTION_PRESETS = [
  "Hero Showcase",
  "About / Story",
  "Featured Gallery / Catalog",
  "Interactive Bento / Features",
  "Menu / Pricing Plans",
  "Process / Timeline",
  "Metrics & Stats",
  "Testimonials",
  "FAQ / Accordion",
  "Contact / Booking Form",
];

function buildSmartDefaultPlan(
  promptText: string,
  themeCfg: ThemeConfig,
  btnStyle: ButtonStyleId
): SitePlanBrief {
  const p = promptText.toLowerCase();
  let sections = [
    "Hero Showcase",
    "About / Story",
    "Featured Gallery / Catalog",
    "Process / Timeline",
    "Testimonials",
    "Contact / Booking Form",
  ];
  if (/bakery|cafe|restaurant|food|coffee|pastry/i.test(p)) {
    sections = [
      "Hero Showcase",
      "Menu / Pricing Plans",
      "About / Story",
      "Process / Timeline",
      "Testimonials",
      "Contact / Booking Form",
    ];
  } else if (/saas|ai|tech|dashboard|app|platform|startup/i.test(p)) {
    sections = [
      "Hero Showcase",
      "Interactive Bento / Features",
      "Metrics & Stats",
      "Menu / Pricing Plans",
      "FAQ / Accordion",
      "Contact / Booking Form",
    ];
  } else if (/store|shop|sneaker|fashion|ecommerce|product/i.test(p)) {
    sections = [
      "Hero Showcase",
      "Featured Gallery / Catalog",
      "Interactive Bento / Features",
      "Testimonials",
      "FAQ / Accordion",
      "Contact / Booking Form",
    ];
  }
  return {
    colorMode: themeCfg.isAuto ? "ai-custom" : "color-studio",
    headerStyle: "floating-pill",
    buttonStyle: btnStyle,
    sections,
    pageLength: "standard",
    footerStyle: "full",
  };
}

function renderBlueprintPlan(plan: string) {
  const formatInline = (txt: string) => {
    const parts = txt.split(/(\*\*[^*]+\*\*|`[^`]+`|#[0-9a-fA-F]{6}\b)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        const inner = part.slice(1, -1);
        const isHex = /^#[0-9a-fA-F]{6}$/.test(inner);
        return (
          <span
            key={idx}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[10px] text-slate-800 align-baseline"
          >
            {isHex && (
              <span
                className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                style={{ backgroundColor: inner }}
              />
            )}
            {inner}
          </span>
        );
      }
      if (/^#[0-9a-fA-F]{6}$/.test(part)) {
        return (
          <span
            key={idx}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[10px] text-slate-800 align-baseline"
          >
            <span
              className="w-2 h-2 rounded-full border border-black/15 shrink-0"
              style={{ backgroundColor: part }}
            />
            {part}
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
      {plan.split("\n").map((rawLine, i) => {
        const line = rawLine.trim();
        if (!line || /^-{3,}$/.test(line)) return null;
        if (/^#{1,4}\s+/.test(line) || /^\d+\.\s+[A-Z0-9\s&/-]{3,}$/.test(line)) {
          const title = line.replace(/^#{1,4}\s+/, "");
          return (
            <div
              key={i}
              className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 pt-2 first:pt-0"
            >
              {title}
            </div>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          const body = line.replace(/^[-*•]\s+/, "");
          return (
            <div key={i} className="flex items-start gap-1.5 pl-1.5">
              <span className="mt-1.5 w-1 h-1 rounded-full bg-indigo-400 shrink-0" />
              <div className="min-w-0 flex-1">{formatInline(body)}</div>
            </div>
          );
        }
        return <div key={i}>{formatInline(line)}</div>;
      })}
    </div>
  );
}

export default function StudioPage() {
  const [provider, setProvider] = useState<LlmProvider>("gemini");
  const [model, setModel] = useState<string>(PROVIDERS[0].defaultModel);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleId>("auto");
  const [selectedBlueprint, setSelectedBlueprint] = useState<string | null>(
    null
  );
  const [leftTab, setLeftTab] = useState<"chat" | "templates" | "blueprints">(
    "chat"
  );
  const [templateGroup, setTemplateGroup] = useState<"All" | TemplateGroup>(
    "All"
  );
  const [tplSearch, setTplSearch] = useState("");
  const [previewingTemplate, setPreviewingTemplate] =
    useState<CategoryTemplate | null>(null);

  const [themeConfig, setThemeConfig] =
    useState<ThemeConfig>(DEFAULT_AUTO_THEME);
  const [savedPalettes, setSavedPalettes] = useState<ThemeConfig[]>([]);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showDesignMdModal, setShowDesignMdModal] = useState(false);
  const [showSectionLibrary, setShowSectionLibrary] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [selectedDesignMdId, setSelectedDesignMdId] = useState<string>("auto");
  const [selectedDesignMdLabel, setSelectedDesignMdLabel] = useState<string>("Auto");
  const [customDesignMd, setCustomDesignMd] = useState<string>("");
  const [designMdCatalog, setDesignMdCatalog] = useState<{ slug: string; name: string }[]>([]);
  const [designMdSearch, setDesignMdSearch] = useState<string>("");
  const [loadingDesignMdSlug, setLoadingDesignMdSlug] = useState<string | null>(null);
  const activeDesignMdText =
    selectedDesignMdId === "custom" || selectedDesignMdId.startsWith("gh:")
      ? customDesignMd.trim() || null
      : selectedDesignMdId === "auto"
        ? null
        : DESIGN_MD_PRESETS.find((p) => p.id === selectedDesignMdId)?.markdown || null;

  useEffect(() => {
    if (!showDesignMdModal || designMdCatalog.length > 0) return;
    fetch("/api/design-md")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { brands?: { slug: string; name: string }[] } | null) => {
        if (d?.brands && Array.isArray(d.brands)) {
          setDesignMdCatalog(d.brands);
        }
      })
      .catch(() => {});
  }, [showDesignMdModal, designMdCatalog.length]);

  const applyDesignMdChoice = (id: string, label: string, markdown: string | null) => {
    setSelectedDesignMdId(id);
    setSelectedDesignMdLabel(label);
    setShowDesignMdModal(false);
    const extractedTheme = markdown ? extractThemeFromDesignMd(markdown, label) : null;
    if (extractedTheme) {
      setThemeConfig(extractedTheme);
    } else if (id === "auto") {
      setThemeConfig(DEFAULT_AUTO_THEME);
    }
    if (markdown && currentFiles && !isGenerating) {
      void sendPrompt(
        `Completely redesign the layout, visual architecture, typography, and component styling to match the "${label}" DESIGN.md specification—updating /DESIGN.md, <theme> color tokens, font families & tracking, hero composition, navbar (single-line whitespace-nowrap links), border radius, card/button styling, and section spacing while preserving the brand's pages and interactive features.`,
        extractedTheme || undefined,
        undefined,
        undefined,
        undefined,
        markdown
      );
    }
  };

  const handleSelectRemoteDesignMd = async (slug: string, name: string) => {
    setLoadingDesignMdSlug(slug);
    try {
      const res = await fetch(`/api/design-md?slug=${encodeURIComponent(slug)}`);
      if (res.ok) {
        const j = (await res.json()) as { markdown?: string };
        if (j.markdown) {
          setCustomDesignMd(j.markdown);
          applyDesignMdChoice(`gh:${slug}`, name, j.markdown);
        }
      }
    } finally {
      setLoadingDesignMdSlug(null);
    }
  };

  const [keys, setKeys] = useState<Partial<Record<LlmProvider, string>>>({});
  const [activeScreen, setActiveScreen] = useState<"dashboard" | "builder">(
    "dashboard"
  );
  const [projectName, setProjectName] = useState("");
  const [pendingProjectStart, setPendingProjectStart] = useState<{
    prompt?: string;
  } | null>(null);
  const [modalProjectNameInput, setModalProjectNameInput] = useState("");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingBrief, setPendingBrief] = useState<{
    prompt: string;
    plan: SitePlanBrief;
  } | null>(null);
  const [briefStep, setBriefStep] = useState<1 | 2 | 3>(1);
  const [customSectionInput, setCustomSectionInput] = useState("");
  const [expandedUserMsgs, setExpandedUserMsgs] = useState<
    Record<string, boolean>
  >({});
  const [deleteConfirmProj, setDeleteConfirmProj] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [activeVersionIdx, setActiveVersionIdx] = useState<number>(-1);

  const [viewMode, setViewMode] = useState<"preview" | "code" | "quality">(
    "preview"
  );
  const [domAudit, setDomAudit] = useState<LiveDomAudit | null>(null);
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(
    null
  );
  const [qualityStatus, setQualityStatus] = useState<QualityStatus>("Idle");
  const [qualitySnapshots, setQualitySnapshots] = useState<
    QualityIterationSnapshot[]
  >([]);
  const [isRunningQualityLoop, setIsRunningQualityLoop] = useState(false);
  const [browserTestReport, setBrowserTestReport] =
    useState<BrowserTestReport | null>(null);
  const [isRunningBrowserTest, setIsRunningBrowserTest] = useState(false);
  const [visionCritique, setVisionCritique] = useState<string | null>(null);
  const [isRunningVisionCritique, setIsRunningVisionCritique] = useState(false);
  const [creativeFx, setCreativeFx] =
    useState<CreativeFxConfig>(DEFAULT_CREATIVE_FX);
  const [showProjectsDrawer, setShowProjectsDrawer] = useState(false);
  const [savedProjects, setSavedProjects] = useState<
    {
      id: string;
      name: string;
      updatedAt: number;
      messages: ChatMessage[];
      versions: ProjectVersion[];
      activeVersionIdx: number;
      themeConfig: ThemeConfig;
      uploadedMedia?: UploadedMediaAsset[];
    }[]
  >([]);
  const [activeProjectId, setActiveProjectId] = useState<string>("proj-default");
  const activeProjectIdRef = useRef<string>("proj-default");
  useEffect(() => {
    activeProjectIdRef.current = activeProjectId;
  }, [activeProjectId]);
  const [generatingProjectId, setGeneratingProjectId] = useState<string | null>(null);
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [selectedVisualElement, setSelectedVisualElement] =
    useState<VisualElementInfo | null>(null);
  const [pageSections, setPageSections] = useState<PageSectionInfo[]>([]);
  const [visualPatches, setVisualPatches] = useState<
    Record<string, VisualEditPatch>
  >({});
  const [hiddenSections, setHiddenSections] = useState<string[]>([]);
  const [sectionActionsLog, setSectionActionsLog] = useState<string[]>([]);
  const [isSavingVisual, setIsSavingVisual] = useState(false);
  const [showSuiteModal, setShowSuiteModal] = useState(false);
  const [showAiSettings, setShowAiSettings] = useState(false);
  const [connTestMsg, setConnTestMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [suiteTab, setSuiteTab] = useState<SuiteTab>("diff");
  const [reviewDiffBeforeApply, setReviewDiffBeforeApply] = useState(false);
  const [pendingAiDiff, setPendingAiDiff] = useState<{
    summary: string;
    files: GeneratedFiles;
    nextTheme: ThemeConfig;
    blueprint?: DesignBlueprint;
    promptText: string;
  } | null>(null);
  const [seoConfig, setSeoConfig] = useState<SeoConfig>({
    title: "Orriv Generated Website",
    description: "Built with Orriv — Free AI-powered visual website builder.",
    siteUrl: "https://example.com",
    ogImage: "",
  });
  const visualBridgeRef = useRef<((msg: unknown) => void) | null>(null);
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaAsset[]>([]);
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [videoKeyframesMap, setVideoKeyframesMap] = useState<Record<string, string[]>>({});
  const [streamStatusText, setStreamStatusText] = useState<string | null>(null);
  const [streamArchitecturalPlan, setStreamArchitecturalPlan] = useState<string | null>(null);
  const [streamPlanExpanded, setStreamPlanExpanded] = useState(false);
  const [expandedPlanMsgId, setExpandedPlanMsgId] = useState<string | null>(null);
  const [streamingFiles, setStreamingFiles] = useState<
    { path: string; done: boolean }[]
  >([]);
  const [showCodeDiff, setShowCodeDiff] = useState(false);
  const [diffFilePath, setDiffFilePath] = useState<string>("/App.tsx");
  const [chatSearch, setChatSearch] = useState("");
  const [renamingProjId, setRenamingProjId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [rememberKeysEncrypted, setRememberKeysEncrypted] = useState(true);
  const [pendingBuildAfterKey, setPendingBuildAfterKey] = useState<string | null>(null);
  const dashboardTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const DEFAULT_PLACEHOLDER = "Describe what you want to build today...";

  useEffect(() => {
    if (activeScreen !== "dashboard" || prompt.length > 0) return;
    const phrases = [
      "Describe what you want to build today — an artisan bakery...",
      "Describe what you want to build today — a 3D luxury watch site...",
      "Describe what you want to build today — an AI engineer portfolio...",
      "Describe what you want to build today — a deep-sea robotics flagship...",
    ];
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let pauseTicks = 0;
    const timer = window.setInterval(() => {
      if (document.hidden || !dashboardTextareaRef.current) return;
      const current = phrases[phraseIdx];
      if (!deleting) {
        if (charIdx < current.length) {
          charIdx += 1;
          dashboardTextareaRef.current.placeholder = current.slice(0, charIdx);
        } else if (pauseTicks < 14) {
          pauseTicks += 1;
        } else {
          deleting = true;
          pauseTicks = 0;
        }
      } else {
        if (charIdx > 38) {
          charIdx -= 2;
          dashboardTextareaRef.current.placeholder = current.slice(0, Math.max(0, charIdx));
        } else {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
        }
      }
    }, 70);
    return () => window.clearInterval(timer);
  }, [activeScreen, prompt.length]);
  const [sandboxError, setSandboxError] = useState<string | null>(null);
  const [isAutoRetrying, setIsAutoRetrying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [buildStepIdx, setBuildStepIdx] = useState(0);
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const [showPlaybook, setShowPlaybook] = useState<"dashboard" | "builder" | null>(null);
  const hasHydratedRef = useRef(false);
  const autoFixAttemptsRef = useRef(0);
  const autoDomHealAttemptsRef = useRef(0);
  const rainbowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamCheckpointRef = useRef<{
    prompt: string;
    blueprint: string | null;
    rawStream: string;
    statusText: string | null;
    baseFiles: GeneratedFiles | null;
    theme: ThemeConfig;
    sitePlan?: SitePlanBrief;
    targetProjectId: string;
  } | null>(null);
  const [stoppedCheckpoint, setStoppedCheckpoint] = useState<{
    projectId: string;
    prompt: string;
    blueprint: string | null;
    completedFiles: GeneratedFiles;
    inProgressFile: string | null;
    lastStatus: string | null;
  } | null>(null);

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, isGenerating, streamingFiles.length, pendingBrief?.prompt]);

  useEffect(() => {
    if (activeScreen !== "dashboard") return;
    const canvas = rainbowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const CLEAN_COLORS = [
      "79, 70, 229",   // Vivid Indigo
      "6, 182, 212",   // Crisp Cyan
      "236, 72, 153",  // Rose Pink
      "124, 58, 237",  // Rich Violet
    ];
    const drops: {
      x: number;
      y: number;
      r: number;
      maxR: number;
      rgb: string;
      alpha: number;
    }[] = [];
    let colorIdx = 0;
    let lastX = -999;
    let lastY = -999;
    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const startLoop = () => {
      if (!raf && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const spawnAt = (x: number, y: number) => {
      const dist = Math.hypot(x - lastX, y - lastY);
      if (dist < 32) return;
      lastX = x;
      lastY = y;
      const rgb = CLEAN_COLORS[colorIdx % CLEAN_COLORS.length];
      colorIdx += 1;
      drops.push({
        x,
        y,
        r: 18,
        maxR: 78,
        rgb,
        alpha: 0.72,
      });
      if (drops.length > 14) drops.shift();
      startLoop();
    };

    const onMove = (e: PointerEvent) => spawnAt(e.clientX, e.clientY);

    const tick = () => {
      raf = 0;
      if (document.hidden) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.r += (d.maxR - d.r) * 0.085;
        d.alpha *= 0.962;
        if (d.alpha < 0.015) {
          drops.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        grad.addColorStop(0, `rgba(${d.rgb}, ${d.alpha})`);
        grad.addColorStop(0.55, `rgba(${d.rgb}, ${d.alpha * 0.62})`);
        grad.addColorStop(1, `rgba(${d.rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (drops.length > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [activeScreen]);

  const PLAYBOOK_COMMANDS = [
    { cmd: "/3d-video-scroll", label: "3D Video Scroll", desc: "Apple-style scroll-scrubbed video & chapters", snippet: "Add a full-width ScrollScrubVideo section with scroll-scrubbed chapters and auto play/pause" },
    { cmd: "/3d-hero", label: "WebGL 3D Hero", desc: "Interactive Three.js 3D object with drag rotation", snippet: "Use an interactive WebGL 3D showcase (ThreeShowcaseCanvas) in the hero with drag rotation" },
    { cmd: "/shader-bg", label: "WebGL Shader BG", desc: "Iridescent / Silk / Galaxy shader backdrop", snippet: "Add an animated WebGL shader backdrop (IridescentShaderBg or SilkShaderBg)" },
    { cmd: "/3d-cards", label: "3D Card Deck", desc: "3D Pin, Tilt & CardSwap3D interactive cards", snippet: "Use interactive 3D cards (Pin3DCard, CardSwap3D, GlareHover) for showcase items" },
    { cmd: "/compare", label: "Before / After", desc: "Interactive draggable comparison slider", snippet: "Add an interactive Before/After CompareSlider section" },
    { cmd: "/globe", label: "3D Globe", desc: "Interactive rotating 3D dotted globe", snippet: "Include an interactive 3D rotating Globe3D with glowing arcs" },
    { cmd: "/clone-ui", label: "Clone Screenshot", desc: "Exact palette & layout from uploaded image", snippet: "Replicate the exact design, palette, and layout of my uploaded screenshot" },
    { cmd: "/clone-url", label: "Clone Website URL", desc: "Paste any live https:// URL to remix", snippet: "Clone and remix the layout, colors, and sections from https://" },
  ];

  const insertPlaybookSnippet = (snippet: string) => {
    setPrompt((prev) => {
      const cleaned = prev.replace(/\/\S*$/, "").trim();
      return cleaned ? `${cleaned}. ${snippet}` : snippet;
    });
    setShowPlaybook(null);
  };

  const [activeRoute, setActiveRoute] = useState<string>("#/");
  const [referenceIntent, setReferenceIntent] = useState<"auto" | "exact" | "inspiration" | "asset">("auto");
  const hasLoadedShareRef = useRef(false);

  useEffect(() => {
    if (hasLoadedShareRef.current || typeof window === "undefined") return;
    const shareId = new URLSearchParams(window.location.search).get("share");
    if (!shareId) return;
    hasLoadedShareRef.current = true;
    void loadGistSnapshot(shareId).then((snap) => {
      if (!snap || !snap.files) return;
      setProjectName(snap.projectName || "Shared Snapshot");
      setThemeConfig(snap.themeConfig);
      setVersions([
        {
          id: `shared-${Date.now()}`,
          label: "v1 (Shared)",
          prompt: `Loaded shared snapshot "${snap.projectName}"`,
          files: snap.files,
          theme: snap.themeConfig,
          createdAt: snap.createdAt || Date.now(),
        },
      ]);
      setActiveVersionIdx(0);
      setActiveScreen("builder");
      setViewMode("preview");
    });
  }, []);
  const BUILD_STEPS = [
    "Orriv Design & Typography Intelligence",
    "Orriv Motion & Component Architecture",
    "Orriv Craft & Code Quality Gates",
    "Orriv Media Engine & Live Preview",
  ];

  useEffect(() => {
    if (!isGenerating) {
      setBuildStepIdx(0);
      return;
    }
    const s = (streamStatusText || "").toLowerCase();
    if (s.includes("media engine")) {
      setBuildStepIdx(3);
    } else if (
      s.includes("post-code") ||
      s.includes("code gate") ||
      s.includes("validating typescript") ||
      s.includes("auto-repairing") ||
      s.includes("craft gate")
    ) {
      setBuildStepIdx(2);
    } else if (s.includes("builder") || s.includes("streaming code")) {
      setBuildStepIdx(1);
    } else {
      setBuildStepIdx(0);
    }
  }, [isGenerating, streamStatusText]);

  useEffect(() => {
    try {
      localStorage.removeItem("openbolt_project_v1");
      localStorage.removeItem("openbolt_project_v2");
      setRememberKeysEncrypted(getRememberKeysPref());
      void loadKeysFromVault().then((loaded) => {
        if (Object.keys(loaded).length > 0) setKeys(loaded);
      });
      const savedProvider = localStorage.getItem(
        "openbolt_provider"
      ) as LlmProvider | null;
      if (savedProvider) {
        setProvider(savedProvider);
        const cfg = PROVIDERS.find((p) => p.id === savedProvider);
        if (cfg) setModel(cfg.defaultModel);
      }
      const savedPal = localStorage.getItem("openbolt_saved_palettes");
      if (savedPal) setSavedPalettes(JSON.parse(savedPal));

      const savedProjList = localStorage.getItem("openbolt_projects_v1");
      if (savedProjList) {
        const list = JSON.parse(savedProjList);
        if (Array.isArray(list)) setSavedProjects(list);
      }

      const savedProject = localStorage.getItem("openbolt_project_v3");
      if (savedProject) {
        const parsed = JSON.parse(savedProject);
        if (typeof parsed.activeProjectId === "string" && parsed.activeProjectId) {
          setActiveProjectId(parsed.activeProjectId);
        }
        if (typeof parsed.projectName === "string") {
          setProjectName(parsed.projectName);
        }
        if (Array.isArray(parsed.messages)) setMessages(parsed.messages);
        if (Array.isArray(parsed.versions)) setVersions(parsed.versions);
        if (typeof parsed.activeVersionIdx === "number")
          setActiveVersionIdx(parsed.activeVersionIdx);
        if (parsed.themeConfig?.tokens) setThemeConfig(parsed.themeConfig);
        if (Array.isArray(parsed.uploadedMedia)) setUploadedMedia(parsed.uploadedMedia);
      }
    } catch {
      // ignore malformed localStorage
    } finally {
      hasHydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      const persistableMedia = uploadedMedia.filter(
        (m) => m.kind === "image" || m.dataUrl.length < 900_000
      );
      localStorage.setItem(
        "openbolt_project_v3",
        JSON.stringify({
          activeProjectId,
          projectName,
          messages,
          versions,
          activeVersionIdx,
          themeConfig,
          uploadedMedia: persistableMedia,
        })
      );
      if (messages.length > 0 || versions.length > 0) {
        const firstUserPrompt = messages.find((m) => m.role === "user")?.content;
        const title =
          projectName.trim() ||
          versions[0]?.prompt?.slice(0, 34) ||
          firstUserPrompt?.slice(0, 34) ||
          "New Chat";
        setSavedProjects((prev) => {
          const nextEntry = {
            id: activeProjectId,
            name: title,
            updatedAt: Date.now(),
            messages,
            versions,
            activeVersionIdx,
            themeConfig,
            uploadedMedia: persistableMedia,
          };
          const updated = [
            nextEntry,
            ...prev.filter((p) => p.id !== activeProjectId),
          ].slice(0, 12);
          try {
            localStorage.setItem("openbolt_projects_v1", JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
    } catch {
      // ignore quota errors
    }
  }, [messages, versions, activeVersionIdx, themeConfig, projectName, activeProjectId, uploadedMedia]);

  const currentVersion =
    activeVersionIdx >= 0 ? versions[activeVersionIdx] : null;
  const currentFiles = currentVersion?.files || null;

  const updateKey = (val: string) => {
    const detected = detectClientProviderFromInput(val);
    setProvider(detected);
    localStorage.setItem("openbolt_provider", detected);
    const next = { ...keys, [detected]: val };
    setKeys(next);
    void saveKeysToVault(next, rememberKeysEncrypted);
  };

  const startDashboardBuild = (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed) return;
    const hasCred = provider === "ollama" || Boolean(keys[provider]?.trim());
    if (!hasCred) {
      setPendingBuildAfterKey(trimmed);
      setShowAiSettings(true);
      return;
    }
    setModalProjectNameInput(projectName);
    setPendingProjectStart({ prompt: trimmed });
  };

  const selectProvider = (nextProvider: LlmProvider) => {
    setProvider(nextProvider);
    const cfg = PROVIDERS.find((p) => p.id === nextProvider);
    if (cfg) setModel(cfg.defaultModel);
    localStorage.setItem("openbolt_provider", nextProvider);
  };

  const handleApplyTheme = (nextTheme: ThemeConfig) => {
    setThemeConfig(nextTheme);
    if (activeVersionIdx >= 0 && versions[activeVersionIdx]) {
      setVersions((prev) =>
        prev.map((v, idx) =>
          idx === activeVersionIdx ? { ...v, theme: nextTheme } : v
        )
      );
    }
  };

  const handleSavePalette = (pal: ThemeConfig) => {
    const next = [pal, ...savedPalettes.filter((p) => p.id !== pal.id)];
    setSavedPalettes(next);
    localStorage.setItem("openbolt_saved_palettes", JSON.stringify(next));
  };

  const extractVideoKeyframes = (videoDataUrl: string): Promise<string[]> =>
    new Promise((resolve) => {
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.src = videoDataUrl;
      const frames: string[] = [];
      const fractions = [0.1, 0.35, 0.65, 0.9];
      let idx = 0;

      const captureNext = () => {
        if (idx >= fractions.length || !video.duration || Number.isNaN(video.duration)) {
          resolve(frames);
          return;
        }
        video.currentTime = Math.min(video.duration - 0.05, Math.max(0.05, video.duration * fractions[idx]));
      };

      video.onloadedmetadata = () => {
        captureNext();
      };
      video.onseeked = () => {
        try {
          const w = Math.min(480, video.videoWidth || 480);
          const h = Math.round((w * (video.videoHeight || 270)) / (video.videoWidth || 480));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            frames.push(canvas.toDataURL("image/jpeg", 0.72));
          }
        } catch {
          // ignore frame capture errors
        }
        idx += 1;
        captureNext();
      };
      video.onerror = () => resolve(frames);
      setTimeout(() => resolve(frames), 4000);
    });

  const processMediaFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach((file) => {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const dataUrl = reader.result as string;
        const safeKey = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const kind: "image" | "video" = file.type.startsWith("video/")
          ? "video"
          : "image";
        setUploadedMedia((prev) => [
          ...prev.filter((item) => item.key !== safeKey),
          {
            id: `${Date.now()}-${safeKey}`,
            key: safeKey,
            kind,
            dataUrl,
          },
        ]);
        if (kind === "video") {
          void extractVideoKeyframes(dataUrl).then((kf) => {
            if (kf.length > 0) {
              setVideoKeyframesMap((prev) => ({ ...prev, [safeKey]: kf }));
            }
          });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    processMediaFiles(e.target.files);
    e.target.value = "";
  };

  const handlePasteMedia = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      const dt = new DataTransfer();
      files.forEach((f) => dt.items.add(f));
      processMediaFiles(dt.files);
    }
  };

  const sendPrompt = async (
    textOverride?: string,
    themeOverride?: ThemeConfig,
    sitePlanOverride?: SitePlanBrief,
    projectNameOverride?: string,
    projectIdOverride?: string,
    designMdOverride?: string
  ) => {
    const rawText = (textOverride ?? prompt).trim();
    const intentPrefix =
      referenceIntent === "exact"
        ? "Replicate the exact layout, palette, and typography from this reference: "
        : referenceIntent === "inspiration"
          ? "Use this reference as visual inspiration only (adapt cleanly to the brand): "
          : referenceIntent === "asset"
            ? "Use the uploaded image as a photo asset (ASSETS) inside the hero/showcase: "
            : "";
    const text = intentPrefix && !textOverride ? `${intentPrefix}${rawText}` : rawText;
    if (!text || isGenerating) return;

    const isResumeCmd =
      !sitePlanOverride &&
      stoppedCheckpoint &&
      stoppedCheckpoint.projectId === activeProjectId &&
      /^(?:continue|resume|start|go on|proceed|finish(?:\s+it)?|keep going|resume build)\b/i.test(
        text
      );
    const activeResumeCheckpoint = isResumeCmd ? stoppedCheckpoint : null;
    if (isResumeCmd) {
      setStoppedCheckpoint(null);
    } else if (stoppedCheckpoint?.projectId === activeProjectId) {
      setStoppedCheckpoint(null);
    }

    // Instant deterministic version restore when user asks for previous design / specific version
    if (versions.length > 1) {
      const explicitVerMatch = text.match(
        /^(?:i\s+want|go\s+back\s+to|revert\s+to|restore|switch\s+to|back\s+to|use)\s+(?:the\s+)?(v\d+)\b/i
      );
      const isPrevCommand =
        Boolean(explicitVerMatch) ||
        /^(?:i\s+want|go\s+back\s+to|revert\s+to|restore|undo\s+to?|back\s+to)\s+(?:the\s+|my\s+)?(?:previous|last|earlier|older|prev)\s*(?:design|version|ui|layout|build)?\b|^(?:undo|revert|go\s+back|previous\s+design|previous\s+version)\s*$/i.test(
          text
        );
      if (isPrevCommand) {
        const targetIdx = explicitVerMatch?.[1]
          ? versions.findIndex(
              (v) => v.label.toLowerCase() === explicitVerMatch[1].toLowerCase()
            )
          : activeVersionIdx - 1;
        if (targetIdx >= 0 && targetIdx < versions.length && targetIdx !== activeVersionIdx) {
          const targetVer = versions[targetIdx];
          setActiveScreen("builder");
          setActiveVersionIdx(targetIdx);
          if (targetVer.theme) setThemeConfig(targetVer.theme);
          setSandboxError(null);
          setErrorMsg(null);
          setPrompt("");
          const userMsg: ChatMessage = {
            id: `u-${Date.now()}`,
            role: "user",
            content: text,
            timestamp: Date.now(),
          };
          const replyMsg: ChatMessage = {
            id: `a-${Date.now() + 1}`,
            role: "assistant",
            content: `Restored exact ${targetVer.label} design. Live preview and ZIP export are now set to ${targetVer.label}.`,
            filesChanged: Object.keys(targetVer.files),
            timestamp: Date.now() + 1,
          };
          setMessages((prev) => [...prev, userMsg, replyMsg]);
          return;
        }
      }
    }

    setActiveScreen("builder");
    const effectiveTheme = themeOverride || themeConfig;
    const activeName = (projectNameOverride ?? projectName).trim();

    // Conversational Discovery: ask user about colors, header, buttons, sections, length & footer before building a new site
    if (isNewWebsitePrompt(text) && !sitePlanOverride && !activeResumeCheckpoint) {
      setErrorMsg(null);
      setPrompt("");
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
        timestamp: Date.now(),
      };
      const askMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        content:
          "Before I compose your custom website, tell me your website name, colors, header, buttons, sections, length, and footer below (or click Auto-Decide):",
        timestamp: Date.now() + 1,
      };
      setMessages((prev) => [...prev, userMsg, askMsg]);
      setBriefStep(1);
      setPendingBrief({
        prompt: text,
        plan: {
          ...buildSmartDefaultPlan(text, effectiveTheme, buttonStyle),
          brandName: activeName || undefined,
        },
      });
      return;
    }

    setPendingBrief(null);
    setErrorMsg(null);
    setSandboxError(null);
    autoFixAttemptsRef.current = 0;
    autoDomHealAttemptsRef.current = 0;
    setPrompt("");
    if (!sitePlanOverride) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
    }
    const targetProjectId = projectIdOverride || activeProjectIdRef.current || activeProjectId;
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    setIsGenerating(true);
    setGeneratingProjectId(targetProjectId);

    try {
      let data: {
        summary?: string;
        files?: GeneratedFiles;
        designBlueprint?: DesignBlueprint;
        themePatch?: {
          mode?: "light" | "dark";
          name?: string;
          tokens?: Partial<ThemeConfig["tokens"]>;
        };
        error?: string;
        usedProvider?: LlmProvider;
        usedModel?: string;
      } = {};
      const mediaMeta = uploadedMedia.map((m) => ({
        key: m.key,
        kind: m.kind,
      }));

      const startFreshSite = Boolean(
        projectIdOverride || (currentFiles && isNewWebsitePrompt(text) && !activeResumeCheckpoint)
      );
      const effectiveCurrentFiles = activeResumeCheckpoint
        ? {
            ...(currentFiles || {}),
            ...activeResumeCheckpoint.completedFiles,
          }
        : startFreshSite
          ? null
          : currentFiles;
      const effectivePromptText = activeResumeCheckpoint
        ? [
            `RESUME STOPPED BUILD FROM CHECKPOINT (continue seamlessly without restarting from scratch):`,
            `- Original User Request: ${activeResumeCheckpoint.prompt}`,
            `- Already Completed Files (${Object.keys(activeResumeCheckpoint.completedFiles).length}): ${Object.keys(activeResumeCheckpoint.completedFiles).join(", ") || "none yet"}`,
            activeResumeCheckpoint.inProgressFile
              ? `- Interrupted While Writing: ${activeResumeCheckpoint.inProgressFile}`
              : null,
            activeResumeCheckpoint.blueprint
              ? `- Approved Architectural Blueprint:\n${activeResumeCheckpoint.blueprint}`
              : null,
            `INSTRUCTIONS: Keep the exact brand, palette, and completed files above. Finish any remaining pages/components (starting with ${activeResumeCheckpoint.inProgressFile || "the remaining files"}) and ensure /App.tsx wires every route cleanly.`,
          ]
            .filter(Boolean)
            .join("\n")
        : text;

      streamCheckpointRef.current = {
        prompt: activeResumeCheckpoint?.prompt || text,
        blueprint: activeResumeCheckpoint?.blueprint || null,
        rawStream: "",
        statusText: null,
        baseFiles: effectiveCurrentFiles,
        theme: effectiveTheme,
        sitePlan: sitePlanOverride,
        targetProjectId,
      };

      if (provider === "ollama") {
        const rawOllama = keys.ollama?.trim() || "";
        const baseUrl = (
          /^https?:\/\//i.test(rawOllama)
            ? rawOllama
            : /^(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawOllama)
              ? `http://${rawOllama}`
              : "http://localhost:11434"
        ).replace(/\/$/, "");

        let activeOllamaModel = model;
        const tagsRes = await fetch(`${baseUrl}/api/tags`).catch(() => null);
        if (!tagsRes) {
          throw new Error(
            `Could not reach Ollama at ${baseUrl}. Make sure Ollama is running with: OLLAMA_ORIGINS="*" ollama serve`
          );
        }
        if (tagsRes.ok) {
          const tagsJson = (await tagsRes.json()) as {
            models?: { name: string }[];
          };
          const pulled = (tagsJson.models || []).map((m) => m.name);
          if (pulled.length === 0) {
            throw new Error(
              "Ollama is running, but no models are pulled yet. Run e.g. `ollama pull qwen2.5-coder:7b`."
            );
          }
          if (!pulled.includes(activeOllamaModel)) {
            activeOllamaModel = pickBestOllamaModel(pulled) || pulled[0];
          }
        }

        const systemPrompt = buildSystemPrompt(
          effectiveCurrentFiles,
          text,
          /7b|8b|3b|1\.5b/i.test(activeOllamaModel),
          "auto",
          sitePlanOverride?.buttonStyle || buttonStyle,
          selectedBlueprint,
          viewport as DeviceTarget,
          mediaMeta,
          effectiveTheme,
          sitePlanOverride || null
        );
        const ollamaRes = await fetch(`${baseUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: activeOllamaModel,
            stream: false,
            options: { num_ctx: 16384, temperature: 0.3 },
            messages: [
              {
                role: "system",
                content:
                  'You are an elite UI Architect. Follow the Design Blueprint and output ONLY <summary>...</summary>, optional <theme>...</theme>, and <file path="/...">...</file> XML blocks.',
              },
              { role: "user", content: systemPrompt },
            ],
          }),
        }).catch(() => {
          throw new Error(
            `Could not reach Ollama at ${baseUrl}. Make sure Ollama is running with: OLLAMA_ORIGINS="*" ollama serve`
          );
        });
        if (!ollamaRes.ok) {
          throw new Error(`Ollama returned HTTP ${ollamaRes.status}`);
        }
        const ollamaJson = await ollamaRes.json();
        const parsed = parseLlmResponse(ollamaJson.message?.content, effectiveCurrentFiles);
        const bp = !effectiveCurrentFiles
          ? generateDesignBlueprint(text, effectiveTheme, viewport as DeviceTarget)
          : undefined;
        setModel(activeOllamaModel);
        data = {
          summary: parsed.summary,
          files: parsed.files,
          designBlueprint: bp,
          themePatch: parsed.themePatch,
          usedProvider: "ollama",
          usedModel: activeOllamaModel,
        };
      } else {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        const activeKey = keys[provider]?.trim();
        if (activeKey) headers["x-api-key"] = activeKey;

        const firstVideo = uploadedMedia.find((m) => m.kind === "video");
        const videoKeyframes = firstVideo ? videoKeyframesMap[firstVideo.key] || [] : [];
        const refImageUrl = uploadedMedia.find((m) => m.kind === "image")?.dataUrl || undefined;
        let ranDirect = false;

        if (activeKey && !/https?:\/\/\S+/i.test(text)) {
          try {
            setStreamStatusText("Orriv Architect: Planning brand, pages & motion choreography...");
            setStreamArchitecturalPlan(null);
            setStreamingFiles([]);
            const { runClientDirectPipeline } = await import("@/lib/clientPipeline");
            const directRes = await runClientDirectPipeline({
              apiKey: activeKey,
              provider: "auto",
              model: model || undefined,
              aesthetic: "auto",
              buttonStyle: sitePlanOverride?.buttonStyle || buttonStyle,
              blueprintId: selectedBlueprint,
              deviceTarget: viewport as DeviceTarget,
              mediaAssets: mediaMeta,
              themeConfig: effectiveTheme,
              sitePlan: sitePlanOverride || null,
              referenceImageDataUrl: refImageUrl,
              videoKeyframes,
              prompt: text,
              currentFiles: effectiveCurrentFiles,
              conversationHistory: messages.slice(-6).map((m) => ({
                role: m.role,
                content: m.content.slice(0, 320),
              })),
              unsplashKey: (keys as Record<string, string | undefined>).unsplash || undefined,
              pexelsKey: (keys as Record<string, string | undefined>).pexels || undefined,
              supabaseConfig:
                (keys as Record<string, string | undefined>).supabaseUrl?.trim() &&
                (keys as Record<string, string | undefined>).supabaseAnonKey?.trim()
                  ? {
                      url: (keys as Record<string, string | undefined>).supabaseUrl!.trim(),
                      anonKey: (keys as Record<string, string | undefined>).supabaseAnonKey!.trim(),
                    }
                  : null,
              signal: abortController.signal,
              designMd: designMdOverride || activeDesignMdText || undefined,
              onStatus: (msg) => {
                setStreamStatusText(msg);
                if (streamCheckpointRef.current) {
                  streamCheckpointRef.current.statusText = msg;
                }
              },
              onPlan: (plan) => {
                setStreamArchitecturalPlan(plan);
                if (streamCheckpointRef.current) {
                  streamCheckpointRef.current.blueprint = plan;
                }
              },
              onStreamProgress: (raw) => {
                if (streamCheckpointRef.current) {
                  streamCheckpointRef.current.rawStream = raw;
                }
                const openTags = Array.from(
                  raw.matchAll(/<(?:file|search-replace)\s+path=["']([^"']+)["']>/gi)
                );
                if (openTags.length > 0) {
                  const byPath = new Map<string, boolean>();
                  openTags.forEach((m, idx) => {
                    const startIdx = (m.index ?? 0) + m[0].length;
                    const closeFile = raw.indexOf("</file>", startIdx);
                    const closeSR = raw.indexOf("</search-replace>", startIdx);
                    const closeIdx =
                      closeFile !== -1 && closeSR !== -1
                        ? Math.min(closeFile, closeSR)
                        : Math.max(closeFile, closeSR);
                    const nextStart = openTags[idx + 1]?.index ?? raw.length;
                    byPath.set(m[1], closeIdx !== -1 && closeIdx < nextStart);
                  });
                  setStreamingFiles(
                    Array.from(byPath.entries()).map(([path, done]) => ({ path, done }))
                  );
                }
                setStreamStatusText(
                  `Streaming code (${Math.round(raw.length / 100) / 10}k chars)...`
                );
              },
            });
            data = directRes;
            ranDirect = true;
          } catch (directErr) {
            if (
              abortController.signal.aborted ||
              (directErr as { name?: string })?.name === "AbortError"
            ) {
              throw directErr;
            }
            const msg = directErr instanceof Error ? directErr.message : String(directErr);
            // Fall back to server /api/chat on network/CORS blocks or stale deploy ChunkLoadError
            if (!/Failed to fetch|NetworkError|Load failed|CORS|Loading chunk|ChunkLoadError/i.test(msg)) {
              throw directErr;
            }
          } finally {
            if (ranDirect) {
              setStreamStatusText(null);
              setStreamArchitecturalPlan(null);
              setStreamingFiles([]);
            }
          }
        }

        if (!ranDirect) {
        let preComputedPlan = activeResumeCheckpoint?.blueprint || "";
        if (!effectiveCurrentFiles && !refImageUrl && !preComputedPlan) {
          setStreamStatusText("Orriv Architect: Planning brand, pages & motion choreography...");
          try {
            const planRes = await fetch("/api/plan", {
              method: "POST",
              signal: abortController.signal,
              headers,
              body: JSON.stringify({
                provider: "auto",
                model: model || undefined,
                buttonStyle: sitePlanOverride?.buttonStyle || buttonStyle,
                deviceTarget: viewport as DeviceTarget,
                mediaAssets: mediaMeta,
                themeConfig: effectiveTheme,
                sitePlan: sitePlanOverride || null,
                designMd: designMdOverride || activeDesignMdText || undefined,
                prompt: text,
              }),
            });
            if (planRes.ok) {
              const planData = (await planRes.json()) as { architecturalPlan?: string };
              if (planData.architecturalPlan?.trim()) {
                preComputedPlan = planData.architecturalPlan.trim();
                setStreamArchitecturalPlan(preComputedPlan);
                if (streamCheckpointRef.current) {
                  streamCheckpointRef.current.blueprint = preComputedPlan;
                }
                setStreamStatusText("Pre-Code UI/UX Gate: Validating routes, contrast & motion...");
              }
            }
          } catch (planErr) {
            if (abortController.signal.aborted || (planErr as { name?: string })?.name === "AbortError") {
              throw planErr;
            }
            // gracefully continue to /api/chat
          }
        }
        setStreamStatusText(
          preComputedPlan
            ? "Orriv Builder: Executing architectural plan..."
            : "Connecting to AI architect..."
        );

        const res = await fetch("/api/chat", {
          method: "POST",
          signal: abortController.signal,
          headers,
          body: JSON.stringify({
            provider: "auto",
            model: model || undefined,
            buttonStyle: sitePlanOverride?.buttonStyle || buttonStyle,
            blueprintId: selectedBlueprint,
            deviceTarget: viewport as DeviceTarget,
            mediaAssets: mediaMeta,
            referenceImageDataUrl: refImageUrl,
            videoKeyframes,
            architecturalPlan: preComputedPlan || undefined,
            stream: true,
            themeConfig: effectiveTheme,
            sitePlan: sitePlanOverride || null,
            designMd: designMdOverride || activeDesignMdText || undefined,
            prompt: effectivePromptText,
            currentFiles: effectiveCurrentFiles,
            conversationHistory: messages.slice(-6).map((m) => ({
              role: m.role,
              content: m.content.slice(0, 320),
            })),
            unsplashKey: (keys as Record<string, string | undefined>).unsplash || undefined,
            pexelsKey: (keys as Record<string, string | undefined>).pexels || undefined,
            supabaseConfig:
              (keys as Record<string, string | undefined>).supabaseUrl?.trim() &&
              (keys as Record<string, string | undefined>).supabaseAnonKey?.trim()
                ? {
                    url: (keys as Record<string, string | undefined>).supabaseUrl!.trim(),
                    anonKey: (keys as Record<string, string | undefined>).supabaseAnonKey!.trim(),
                  }
                : null,
          }),
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || "Generation failed");
        }
        const ctype = res.headers.get("content-type") || "";
        if (ctype.includes("text/event-stream") && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let streamedChars = 0;
          let streamRaw = "";
          let streamResult: typeof data | null = null;
          let latestPlan: string | null = null;
          setStreamArchitecturalPlan(null);
          setStreamingFiles([]);
          const processSseBlock = (rawBlock: string) => {
            const line = rawBlock.trim();
            if (!line.startsWith("data:")) return;
            let payload: {
              type: string;
              message?: string;
              plan?: string;
              chunk?: string;
              result?: typeof data;
              error?: string;
            };
            try {
              payload = JSON.parse(line.slice(5).trim());
            } catch {
              return;
            }
            if (payload.type === "ping") return;
            if (payload.type === "status" && payload.message) {
              setStreamStatusText(payload.message);
              if (streamCheckpointRef.current) {
                streamCheckpointRef.current.statusText = payload.message;
              }
            } else if (payload.type === "plan" && payload.plan) {
              latestPlan = payload.plan;
              setStreamArchitecturalPlan(payload.plan);
              if (streamCheckpointRef.current) {
                streamCheckpointRef.current.blueprint = payload.plan;
              }
            } else if (payload.type === "chunk" && payload.chunk) {
              streamedChars += payload.chunk.length;
              streamRaw += payload.chunk;
              if (streamCheckpointRef.current) {
                streamCheckpointRef.current.rawStream = streamRaw;
              }
              const openTags = Array.from(
                streamRaw.matchAll(/<(?:file|search-replace)\s+path=["']([^"']+)["']>/gi)
              );
              if (openTags.length > 0) {
                const byPath = new Map<string, boolean>();
                openTags.forEach((m, idx) => {
                  const startIdx = (m.index ?? 0) + m[0].length;
                  const closeFile = streamRaw.indexOf("</file>", startIdx);
                  const closeSR = streamRaw.indexOf("</search-replace>", startIdx);
                  const closeIdx =
                    closeFile !== -1 && closeSR !== -1
                      ? Math.min(closeFile, closeSR)
                      : Math.max(closeFile, closeSR);
                  const nextStart = openTags[idx + 1]?.index ?? streamRaw.length;
                  const isDone = closeIdx !== -1 && closeIdx < nextStart;
                  byPath.set(m[1], isDone);
                });
                setStreamingFiles(
                  Array.from(byPath.entries()).map(([path, done]) => ({ path, done }))
                );
              }
              setStreamStatusText(`Streaming code (${Math.round(streamedChars / 100) / 10}k chars)...`);
            } else if (payload.type === "done" && payload.result) {
              streamResult = payload.result;
            } else if (payload.type === "error") {
              throw new Error(payload.error || "Generation failed");
            }
          };
          while (true) {
            const { value, done } = await reader.read();
            if (done) {
              if (buffer.trim()) processSseBlock(buffer);
              break;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n\n");
            buffer = lines.pop() || "";
            for (const block of lines) {
              processSseBlock(block);
            }
          }
          setStreamStatusText(null);
          setStreamArchitecturalPlan(null);
          setStreamingFiles([]);
          if (!streamResult) throw new Error("Stream ended without a result.");
          data = streamResult;
          if (latestPlan && !(data as { architecturalPlan?: string }).architecturalPlan) {
            (data as { architecturalPlan?: string }).architecturalPlan = latestPlan;
          }
        } else {
          data = await res.json();
        }
        }
        if ((data as { usedProvider?: LlmProvider }).usedProvider) {
          setProvider((data as { usedProvider: LlmProvider }).usedProvider);
        }
        if ((data as { usedModel?: string }).usedModel) {
          setModel((data as { usedModel: string }).usedModel);
        }
      }

      let nextTheme = effectiveTheme;
      if (data.themePatch) {
        nextTheme = {
          ...effectiveTheme,
          isAuto: effectiveTheme.isAuto,
          mode: data.themePatch.mode || effectiveTheme.mode,
          name: data.themePatch.name || effectiveTheme.name,
          tokens: {
            ...effectiveTheme.tokens,
            ...(data.themePatch.tokens || {}),
          },
        };
        setThemeConfig(nextTheme);
      }

      const returnedFiles = (data.files || {}) as GeneratedFiles;
      const isChatOnlyReply =
        Boolean((data as { isChatOnly?: boolean }).isChatOnly) ||
        (Object.keys(returnedFiles).length === 0 && !data.themePatch);

      if (isChatOnlyReply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: data.summary || "How can I help with your website?",
            timestamp: Date.now(),
          },
        ]);
        return;
      }

      if (reviewDiffBeforeApply && effectiveCurrentFiles) {
        setPendingAiDiff({
          summary: data.summary || "AI modification ready to review",
          files: returnedFiles,
          nextTheme,
          blueprint: data.designBlueprint,
          promptText: text,
        });
        setSuiteTab("diff");
        setShowSuiteModal(true);
        return;
      }
      const mergedFiles: GeneratedFiles = effectiveCurrentFiles
        ? { ...effectiveCurrentFiles, ...returnedFiles }
        : returnedFiles;
      const nextVersion: ProjectVersion = {
        id: `v-${Date.now()}`,
        label: `v${versions.length + 1}`,
        prompt: text,
        files: mergedFiles,
        theme: nextTheme,
        designBlueprint:
          data.designBlueprint ||
          (effectiveCurrentFiles ? currentVersion?.designBlueprint : undefined),
        createdAt: Date.now(),
      };

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.summary || "App updated.",
        filesChanged: Object.keys(returnedFiles),
        architecturalPlan: (data as { architecturalPlan?: string }).architecturalPlan,
        timestamp: Date.now(),
      };

      if (activeProjectIdRef.current !== targetProjectId) {
        setSavedProjects((prev) =>
          prev.map((p) => {
            if (p.id !== targetProjectId) return p;
            const nextVers = [...p.versions, nextVersion];
            return {
              ...p,
              updatedAt: Date.now(),
              messages: [...p.messages, assistantMsg],
              versions: nextVers,
              activeVersionIdx: nextVers.length - 1,
              themeConfig: nextTheme,
            };
          })
        );
        return;
      }

      const nextVersions = [...versions, nextVersion];
      setVersions(nextVersions);
      setActiveVersionIdx(nextVersions.length - 1);
      setSandboxError(null);
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const isAborted =
        abortController.signal.aborted ||
        (err as { name?: string })?.name === "AbortError";
      if (isAborted && activeProjectIdRef.current === targetProjectId) {
        const snap = streamCheckpointRef.current;
        const partialParsed = snap?.rawStream
          ? parseLlmResponse(snap.rawStream, snap.baseFiles || undefined).files
          : {};
        const openTags = snap?.rawStream
          ? Array.from(
              snap.rawStream.matchAll(/<(?:file|search-replace)\s+path=["']([^"']+)["']>/gi)
            )
          : [];
        let inProgressFile: string | null = null;
        if (openTags.length > 0) {
          const lastTag = openTags[openTags.length - 1];
          const startIdx = (lastTag.index ?? 0) + lastTag[0].length;
          const hasClose =
            snap!.rawStream.indexOf("</file>", startIdx) !== -1 ||
            snap!.rawStream.indexOf("</search-replace>", startIdx) !== -1;
          if (!hasClose) inProgressFile = lastTag[1];
        }
        const completedList = Object.keys(partialParsed);
        setStoppedCheckpoint({
          projectId: targetProjectId,
          prompt: snap?.prompt || text,
          blueprint: snap?.blueprint || null,
          completedFiles: partialParsed,
          inProgressFile,
          lastStatus: snap?.statusText || null,
        });
        setStreamStatusText(null);
        setStreamArchitecturalPlan(null);
        setStreamingFiles([]);
        const statusParts: string[] = ["Build paused by user."];
        if (completedList.length > 0) {
          statusParts.push(`Completed: ${completedList.join(", ")}.`);
        }
        if (inProgressFile) {
          statusParts.push(`Stopped while writing: ${inProgressFile}.`);
        } else if (snap?.blueprint && completedList.length === 0) {
          statusParts.push("Architectural Blueprint is saved and ready to execute.");
        }
        statusParts.push('Click "Resume Build" or type "continue" to pick up right where we stopped.');
        setMessages((prev) => [
          ...prev,
          {
            id: `a-stop-${Date.now()}`,
            role: "assistant",
            content: statusParts.join(" "),
            filesChanged: completedList.length > 0 ? completedList : undefined,
            architecturalPlan: snap?.blueprint || undefined,
            timestamp: Date.now(),
          },
        ]);
      } else if (activeProjectIdRef.current === targetProjectId) {
        const rawMsg = err instanceof Error ? err.message : "Something went wrong.";
        if (/\b(402|429)\b|insufficient_quota|exceeded.*quota|credit.*low|RESOURCE_EXHAUSTED|billing/i.test(rawMsg)) {
          setErrorMsg(
            `Your ${provider.toUpperCase()} API key is out of credits or reached its quota limit. Please top up billing, switch provider/model, or paste another API key in AI Settings.`
          );
        } else {
          setErrorMsg(rawMsg);
        }
      }
    } finally {
      if (abortControllerRef.current === abortController) {
        abortControllerRef.current = null;
      }
      streamCheckpointRef.current = null;
      setIsGenerating(false);
      setGeneratingProjectId(null);
    }
  };

  const runSilentAutoFix = async (errText: string) => {
    if (
      !currentFiles ||
      isGenerating ||
      isAutoRetrying ||
      errText === "Script error." ||
      errText === "Unknown script error"
    ) {
      return;
    }
    autoFixAttemptsRef.current += 1;
    setIsAutoRetrying(true);
    try {
      const fixPrompt = `Fix ONLY this compile/runtime error without removing any features: ${errText}`;
      const mediaMeta = uploadedMedia.map((m) => ({ key: m.key, kind: m.kind }));
      let fixedFiles: GeneratedFiles | undefined;

      if (provider === "ollama") {
        const baseUrl = (keys.ollama?.trim() || "http://localhost:11434").replace(/\/$/, "");
        const systemPrompt = buildSystemPrompt(
          currentFiles,
          fixPrompt,
          model.includes("7b") || model.includes("8b"),
          "auto",
          buttonStyle,
          selectedBlueprint,
          viewport as DeviceTarget,
          mediaMeta,
          themeConfig
        );
        const res = await fetch(`${baseUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, stream: false, messages: [{ role: "user", content: systemPrompt }] }),
        });
        if (res.ok) {
          const j = await res.json();
          fixedFiles = parseLlmResponse(j.message?.content).files;
        }
      } else {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        const activeKey = keys[provider]?.trim();
        if (activeKey) headers["x-api-key"] = activeKey;
        const res = await fetch("/api/chat", {
          method: "POST",
          headers,
          body: JSON.stringify({
            provider,
            model,
            buttonStyle,
            blueprintId: selectedBlueprint,
            deviceTarget: viewport as DeviceTarget,
            mediaAssets: mediaMeta,
            themeConfig,
            prompt: fixPrompt,
            currentFiles,
          }),
        });
        if (res.ok) {
          const j = await res.json();
          fixedFiles = j.files as GeneratedFiles;
        }
      }

      if (fixedFiles && activeVersionIdx >= 0) {
        setSandboxError(null);
        setVersions((prev) =>
          prev.map((v, idx) =>
            idx === activeVersionIdx ? { ...v, files: { ...v.files, ...fixedFiles } } : v
          )
        );
      }
    } catch {
      // Fall back cleanly if silent auto-fix fails
    } finally {
      setIsAutoRetrying(false);
    }
  };

  useEffect(() => {
    if (
      sandboxError &&
      currentFiles &&
      !isGenerating &&
      !isAutoRetrying &&
      autoFixAttemptsRef.current < 3
    ) {
      void runSilentAutoFix(sandboxError);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sandboxError]);

  // Automatic Pre-Show Visual Self-Heal: fix broken images or 390px horizontal overflow once per build
  useEffect(() => {
    if (
      domAudit &&
      currentFiles &&
      !isGenerating &&
      !isAutoRetrying &&
      !sandboxError &&
      autoDomHealAttemptsRef.current < 1 &&
      (domAudit.brokenImages > 0 || domAudit.hasHorizontalOverflow)
    ) {
      autoDomHealAttemptsRef.current += 1;
      const issues: string[] = [];
      if (domAudit.brokenImages > 0) {
        issues.push(
          `${domAudit.brokenImages} broken <img> tag(s) — replace broken image URLs with valid IMAGE_SEARCH("2-3 words") queries or MEDIA_BANK URLs`
        );
      }
      if (domAudit.hasHorizontalOverflow) {
        issues.push(
          `horizontal overflow (${domAudit.scrollWidth}px > ${domAudit.viewportWidth}px) — add overflow-x-hidden on root, wrap tables in overflow-x-auto, and ensure responsive grids/mobile drawer`
        );
      }
      void runSilentAutoFix(issues.join("; "));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domAudit]);

  const handleInspectWebsite = (auditOverride?: LiveDomAudit | null) => {
    if (!currentFiles) return null;
    setQualityStatus("Analyzing");
    const nextReport = runQualityEvaluation({
      files: currentFiles,
      themeConfig,
      designBlueprint: currentVersion?.designBlueprint,
      sandboxError,
      domAudit: auditOverride !== undefined ? auditOverride : domAudit,
      provider,
      model,
    });
    setQualityReport(nextReport);
    setQualityStatus(nextReport.status);
    return nextReport;
  };

  useEffect(() => {
    if (!currentFiles) {
      setQualityReport(null);
      setQualityStatus("Idle");
      return;
    }
    const r = runQualityEvaluation({
      files: currentFiles,
      themeConfig,
      designBlueprint: currentVersion?.designBlueprint,
      sandboxError,
      domAudit,
      provider,
      model,
    });
    setQualityReport(r);
    if (!isRunningQualityLoop) setQualityStatus(r.status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFiles, domAudit, sandboxError, themeConfig]);

  const applyTargetedQualityFix = async (
    filesToFix: GeneratedFiles,
    issuesToFix: QualityIssue[]
  ): Promise<GeneratedFiles | null> => {
    const repairPrompt = buildTargetedRepairPrompt(
      issuesToFix,
      themeConfig,
      currentVersion?.designBlueprint
    );
    const mediaMeta = uploadedMedia.map((m) => ({ key: m.key, kind: m.kind }));
    if (provider === "ollama") {
      const baseUrl = (keys.ollama?.trim() || "http://localhost:11434").replace(
        /\/$/,
        ""
      );
      const systemPrompt = buildSystemPrompt(
        filesToFix,
        repairPrompt,
        model.includes("7b") || model.includes("8b"),
        "auto",
        buttonStyle,
        selectedBlueprint,
        viewport as DeviceTarget,
        mediaMeta,
        themeConfig
      );
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [{ role: "user", content: systemPrompt }],
        }),
      });
      if (!res.ok) return null;
      const j = await res.json();
      return parseLlmResponse(j.message?.content).files;
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const activeKey = keys[provider]?.trim();
    if (activeKey) headers["x-api-key"] = activeKey;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers,
      body: JSON.stringify({
        provider,
        model,
        buttonStyle,
        blueprintId: selectedBlueprint,
        deviceTarget: viewport as DeviceTarget,
        mediaAssets: mediaMeta,
        themeConfig,
        prompt: repairPrompt,
        currentFiles: filesToFix,
      }),
    });
    if (!res.ok) return null;
    const j = await res.json();
    return (j.files as GeneratedFiles) || null;
  };

  const handleFixSelectedIssues = async (issuesToFix: QualityIssue[]) => {
    if (!currentFiles || issuesToFix.length === 0 || isRunningQualityLoop)
      return;
    setIsRunningQualityLoop(true);
    setQualityStatus("Refining");
    const preIdx = activeVersionIdx;
    const beforeReport = runQualityEvaluation({
      files: currentFiles,
      themeConfig,
      designBlueprint: currentVersion?.designBlueprint,
      sandboxError,
      domAudit,
      provider,
      model,
    });
    try {
      const patch = await applyTargetedQualityFix(currentFiles, issuesToFix);
      if (patch) {
        const merged = { ...currentFiles, ...patch };
        setQualityStatus("Revalidating");
        const afterReport = runQualityEvaluation({
          files: merged,
          themeConfig,
          designBlueprint: currentVersion?.designBlueprint,
          sandboxError: null,
          domAudit,
          provider,
          model,
        });
        const reg = detectQualityRegression(beforeReport, afterReport);
        const snap: QualityIterationSnapshot = {
          iteration: qualitySnapshots.length + 1,
          beforeScore: beforeReport.overallScore,
          afterScore: afterReport.overallScore,
          issuesBefore: beforeReport.issues.length,
          issuesAfter: afterReport.issues.length,
          resolvedCount: Math.max(
            0,
            beforeReport.issues.length - afterReport.issues.length
          ),
          regressionDetected: reg.hasRegression,
          modifiedFiles: Object.keys(patch),
          preVersionIdx: preIdx,
          timestamp: Date.now(),
        };
        setQualitySnapshots((prev) => [snap, ...prev]);
        if (!reg.hasRegression) {
          const nextVer: ProjectVersion = {
            id: `v-${Date.now()}`,
            label: `v${versions.length + 1}`,
            prompt: `Quality Pass #${snap.iteration}: ${issuesToFix.length} issue(s)`,
            files: merged,
            theme: themeConfig,
            designBlueprint: currentVersion?.designBlueprint,
            createdAt: Date.now(),
          };
          const nextVers = [...versions, nextVer];
          setVersions(nextVers);
          setActiveVersionIdx(nextVers.length - 1);
          setQualityReport(afterReport);
          setQualityStatus(afterReport.status);
        } else {
          setQualityStatus("Needs attention");
        }
      }
    } finally {
      setIsRunningQualityLoop(false);
    }
  };

  const handleRunQualityLoop = async () => {
    if (!currentFiles || isRunningQualityLoop) return;
    setIsRunningQualityLoop(true);
    let workingFiles = currentFiles;
    let workingVersions = versions;
    let workingIdx = activeVersionIdx;
    try {
      for (let pass = 1; pass <= DEFAULT_QUALITY_CONFIG.maxIterations; pass++) {
        setQualityStatus("Analyzing");
        const beforeReport = runQualityEvaluation({
          files: workingFiles,
          themeConfig,
          designBlueprint: currentVersion?.designBlueprint,
          sandboxError,
          domAudit,
          provider,
          model,
        });
        setQualityReport(beforeReport);
        if (
          beforeReport.criticalCount === 0 &&
          beforeReport.highCount === 0 &&
          beforeReport.overallScore >= DEFAULT_QUALITY_CONFIG.qualityThreshold
        ) {
          setQualityStatus("Passed");
          break;
        }
        if (beforeReport.issues.length === 0) {
          setQualityStatus("Passed");
          break;
        }
        setQualityStatus("Refining");
        const patch = await applyTargetedQualityFix(
          workingFiles,
          beforeReport.issues
        );
        if (!patch) break;
        const merged = { ...workingFiles, ...patch };
        setQualityStatus("Revalidating");
        const afterReport = runQualityEvaluation({
          files: merged,
          themeConfig,
          designBlueprint: currentVersion?.designBlueprint,
          sandboxError: null,
          domAudit,
          provider,
          model,
        });
        const reg = detectQualityRegression(beforeReport, afterReport);
        const snap: QualityIterationSnapshot = {
          iteration: pass,
          beforeScore: beforeReport.overallScore,
          afterScore: afterReport.overallScore,
          issuesBefore: beforeReport.issues.length,
          issuesAfter: afterReport.issues.length,
          resolvedCount: Math.max(
            0,
            beforeReport.issues.length - afterReport.issues.length
          ),
          regressionDetected: reg.hasRegression,
          modifiedFiles: Object.keys(patch),
          preVersionIdx: workingIdx,
          timestamp: Date.now() + pass,
        };
        setQualitySnapshots((prev) => [snap, ...prev]);
        if (reg.hasRegression) {
          setQualityStatus("Needs attention");
          break;
        }
        const nextVer: ProjectVersion = {
          id: `v-${Date.now()}-${pass}`,
          label: `v${workingVersions.length + 1}`,
          prompt: `Quality Loop Pass #${pass}`,
          files: merged,
          theme: themeConfig,
          designBlueprint: currentVersion?.designBlueprint,
          createdAt: Date.now(),
        };
        workingVersions = [...workingVersions, nextVer];
        workingFiles = merged;
        workingIdx = workingVersions.length - 1;
        setVersions(workingVersions);
        setActiveVersionIdx(workingIdx);
        setQualityReport(afterReport);
        if (afterReport.overallScore <= beforeReport.overallScore && afterReport.issues.length >= beforeReport.issues.length) {
          setQualityStatus(afterReport.status);
          break;
        }
      }
    } finally {
      setIsRunningQualityLoop(false);
    }
  };

  const handlePatchVisualElement = (
    obId: string,
    patch: Partial<VisualEditPatch>
  ) => {
    visualBridgeRef.current?.({
      type: "OPENBOLT_PATCH_ELEMENT",
      obId,
      patch,
    });
    if (selectedVisualElement?.obId === obId) {
      setSelectedVisualElement((prev) => (prev ? { ...prev, ...patch } : prev));
    }
    setVisualPatches((prev) => {
      const existing = prev[obId] || {
        obId,
        tagName: selectedVisualElement?.tagName || "div",
        originalText: selectedVisualElement?.originalText || "",
      };
      return {
        ...prev,
        [obId]: { ...existing, ...patch },
      };
    });
  };

  const handleMoveVisualElement = (obId: string, direction: "up" | "down") => {
    visualBridgeRef.current?.({
      type: "OPENBOLT_MOVE_ELEMENT",
      obId,
      direction,
    });
    const label = selectedVisualElement?.originalText?.slice(0, 30) || obId;
    setSectionActionsLog((prev) => [
      ...prev,
      `Move element <${selectedVisualElement?.tagName || "div"}> ("${label}") ${direction === "up" ? "earlier" : "later"} in its container`,
    ]);
  };

  const handleElementDragged = (obId: string, tx: number, ty: number) => {
    if (selectedVisualElement?.obId === obId) {
      setSelectedVisualElement((prev) =>
        prev ? { ...prev, translateX: tx, translateY: ty } : prev
      );
    }
    setVisualPatches((prev) => {
      const existing = prev[obId] || {
        obId,
        tagName: selectedVisualElement?.tagName || "div",
        originalText: selectedVisualElement?.originalText || "",
      };
      return {
        ...prev,
        [obId]: { ...existing, translateX: tx, translateY: ty },
      };
    });
  };

  const handleSectionAction = (
    obId: string,
    action: "up" | "down" | "toggle" | "scroll"
  ) => {
    visualBridgeRef.current?.({
      type: "OPENBOLT_SECTION_ACTION",
      obId,
      action,
    });
    const secLabel =
      pageSections.find((s) => s.obId === obId)?.label || obId;
    if (action === "toggle") {
      setHiddenSections((prev) =>
        prev.includes(obId) ? prev.filter((id) => id !== obId) : [...prev, obId]
      );
      setSectionActionsLog((prev) => [
        ...prev,
        `Toggle visibility (hide/show) of section "${secLabel}"`,
      ]);
    } else if (action === "up" || action === "down") {
      setSectionActionsLog((prev) => [
        ...prev,
        `Move section "${secLabel}" ${action}`,
      ]);
    }
  };

  const handleSaveVisualEditsToCode = async () => {
    if (!currentFiles || isSavingVisual) return;
    setIsSavingVisual(true);
    try {
      const {
        updatedFiles: detFiles,
        modifiedPaths: detPaths,
        unappliedPatches,
      } = applyVisualPatchesToFiles(currentFiles, visualPatches);

      let finalFiles = detFiles;
      let finalPaths = [...detPaths];

      const needsAiSync =
        unappliedPatches.length > 0 || sectionActionsLog.length > 0;
      const hasProviderCred =
        provider === "ollama" || Boolean(keys[provider]?.trim());

      if (needsAiSync && hasProviderCred) {
        const patchDescriptions = [
          ...unappliedPatches.map((p) => {
            const parts: string[] = [];
            if (p.text !== undefined && p.text !== p.originalText)
              parts.push(`change text to ${JSON.stringify(p.text)}`);
            if (p.color) parts.push(`color: ${p.color}`);
            if (p.backgroundColor)
              parts.push(`backgroundColor: ${p.backgroundColor}`);
            if (p.fontSize) parts.push(`fontSize: ${p.fontSize}`);
            if (p.fontWeight) parts.push(`fontWeight: ${p.fontWeight}`);
            if (p.borderRadius) parts.push(`borderRadius: ${p.borderRadius}`);
            if (p.padding) parts.push(`padding: ${p.padding}`);
            if (p.textAlign) parts.push(`textAlign: ${p.textAlign}`);
            if (p.translateX || p.translateY)
              parts.push(
                `style={{ position: "relative", transform: "translate(${p.translateX || 0}px, ${p.translateY || 0}px)" }}`
              );
            if (p.src) parts.push(`img src=${JSON.stringify(p.src)}`);
            return `- Element <${p.tagName}> (text: ${JSON.stringify(p.originalText.slice(0, 60))}): ${parts.join(", ")}`;
          }),
          ...sectionActionsLog.map((s) => `- ${s}`),
        ].join("\n");

        const syncPrompt = `APPLY THESE EXACT VISUAL EDITOR CHANGES TO THE SOURCE CODE (preserve everything else and keep Color Studio tokens):\n${patchDescriptions}`;
        const mediaMeta = uploadedMedia.map((m) => ({
          key: m.key,
          kind: m.kind,
        }));

        if (provider === "ollama") {
          const baseUrl = (
            keys.ollama?.trim() || "http://localhost:11434"
          ).replace(/\/$/, "");
          const systemPrompt = buildSystemPrompt(
            detFiles,
            syncPrompt,
            model.includes("7b") || model.includes("8b"),
            "auto",
            buttonStyle,
            selectedBlueprint,
            viewport as DeviceTarget,
            mediaMeta,
            themeConfig
          );
          const res = await fetch(`${baseUrl}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model,
              stream: false,
              messages: [{ role: "user", content: systemPrompt }],
            }),
          });
          if (res.ok) {
            const j = await res.json();
            const parsed = parseLlmResponse(j.message?.content);
            finalFiles = { ...detFiles, ...parsed.files };
            finalPaths = Array.from(
              new Set([...finalPaths, ...Object.keys(parsed.files)])
            );
          }
        } else {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
          };
          const activeKey = keys[provider]?.trim();
          if (activeKey) headers["x-api-key"] = activeKey;
          const res = await fetch("/api/chat", {
            method: "POST",
            headers,
            body: JSON.stringify({
              provider,
              model,
              buttonStyle,
              blueprintId: selectedBlueprint,
              deviceTarget: viewport as DeviceTarget,
              mediaAssets: mediaMeta,
              themeConfig,
              prompt: syncPrompt,
              currentFiles: detFiles,
            }),
          });
          if (res.ok) {
            const j = await res.json();
            const aiFiles = (j.files || {}) as GeneratedFiles;
            finalFiles = { ...detFiles, ...aiFiles };
            finalPaths = Array.from(
              new Set([...finalPaths, ...Object.keys(aiFiles)])
            );
          }
        }
      }

      const nextVer: ProjectVersion = {
        id: `v-${Date.now()}`,
        label: `v${versions.length + 1}`,
        prompt: `Visual Edit (${Object.keys(visualPatches).length + sectionActionsLog.length} change(s))`,
        files: finalFiles,
        theme: themeConfig,
        designBlueprint: currentVersion?.designBlueprint,
        createdAt: Date.now(),
      };
      const nextVers = [...versions, nextVer];
      setVersions(nextVers);
      setActiveVersionIdx(nextVers.length - 1);
      setVisualPatches({});
      setHiddenSections([]);
      setSectionActionsLog([]);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content:
            finalPaths.length > 0
              ? `Saved visual edits & section changes to source code (${finalPaths.join(", ")}).`
              : "Visual edits saved as a new recoverable version.",
          filesChanged: finalPaths,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsSavingVisual(false);
    }
  };

  const handleDiscardVisualEdits = () => {
    setVisualPatches({});
    setHiddenSections([]);
    setSectionActionsLog([]);
    setSelectedVisualElement(null);
    setVisualEditMode(false);
  };

  const handleAutoFix = () => {
    if (!sandboxError) return;
    autoFixAttemptsRef.current = 0;
    autoDomHealAttemptsRef.current = 0;
    void runSilentAutoFix(sandboxError);
  };

  const handlePolishUi = () => {
    if (!currentFiles || isGenerating) return;
    sendPrompt(
      "DESIGN DIRECTOR POLISH PASS: Audit every file and ensure strict semantic CSS variable harmony (--bg, --surface, --text, --primary, --accent), fix clipped inputs or duplicate labels, add generous whitespace, and ensure every button/tab/modal works flawlessly."
    );
  };

  const launchTemplateInstant = (tpl: CategoryTemplate) => {
    const starter = buildInstantTemplateProject(tpl);
    const slug = starter.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28);
    setActiveProjectId(`proj-${Date.now()}`);
    setProjectName(slug || "orriv-template");
    setPendingBrief(null);
    setErrorMsg(null);
    setSandboxError(null);
    setThemeConfig(starter.theme);
    const ver: ProjectVersion = {
      id: `v-${Date.now()}`,
      label: "v1",
      prompt: `Remix of ${starter.title}`,
      files: starter.files,
      theme: starter.theme,
      createdAt: Date.now(),
    };
    setVersions([ver]);
    setActiveVersionIdx(0);
    setMessages([
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: `Loaded the "${starter.title}" template and started live preview. Ask me to customize any section, copy, layout, or colors.`,
        filesChanged: Object.keys(starter.files),
        timestamp: Date.now(),
      },
    ]);
    setPreviewingTemplate(null);
    setLeftTab("chat");
    setActiveScreen("builder");
  };

  const handleResetProject = (keepPendingMedia = false) => {
    setProjectName("");
    setMessages([]);
    setPendingBrief(null);
    setVersions([]);
    setActiveVersionIdx(-1);
    setThemeConfig(DEFAULT_AUTO_THEME);
    setSandboxError(null);
    setErrorMsg(null);
    if (!keepPendingMedia) {
      setUploadedMedia([]);
      setVideoKeyframesMap({});
    }
    try {
      localStorage.removeItem("openbolt_project_v1");
      localStorage.removeItem("openbolt_project_v2");
      localStorage.removeItem("openbolt_project_v3");
    } catch {
      // ignore storage errors
    }
  };

  const handleExportZip = async () => {
    if (!currentFiles) return;
    const zip = new JSZip();
    const allFiles: Record<string, string> = { ...UI_KIT_FILES, ...currentFiles };

    // Bundle external https:// topic images into public/media/ so exported ZIPs work offline & deploy cleanly
    const externalImgUrls = new Set<string>();
    const imgUrlRe = /https:\/\/[^\s"'`<>)]+?\.(?:jpe?g|png|webp|avif)(?:\?[^\s"'`<>)]*)?|https:\/\/(?:live\.staticflickr\.com|images\.unsplash\.com|images\.pexels\.com|upload\.wikimedia\.org)\/[^\s"'`<>)]+/gi;
    for (const content of Object.values(allFiles)) {
      let m: RegExpExecArray | null;
      while ((m = imgUrlRe.exec(content)) !== null) {
        externalImgUrls.add(m[0]);
      }
    }
    if (externalImgUrls.size > 0) {
      let imgIdx = 1;
      const replacements = new Map<string, string>();
      await Promise.all(
        Array.from(externalImgUrls)
          .slice(0, 16)
          .map(async (url) => {
            try {
              const r = await fetch(`/api/images/proxy?url=${encodeURIComponent(url)}`);
              if (!r.ok) return;
              const ct = r.headers.get("content-type") || "image/jpeg";
              const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
              const fname = `photo-${imgIdx++}.${ext}`;
              const buf = await r.arrayBuffer();
              zip.file(`public/media/${fname}`, buf);
              replacements.set(url, `/media/${fname}`);
            } catch {
              // keep external URL if proxy fetch fails
            }
          })
      );
      if (replacements.size > 0) {
        for (const [fp, content] of Object.entries(allFiles)) {
          let updated = content;
          for (const [remoteUrl, localPath] of replacements.entries()) {
            updated = updated.split(remoteUrl).join(localPath);
          }
          allFiles[fp] = updated;
        }
      }
    }

    for (const [filePath, content] of Object.entries(allFiles)) {
      const cleanFp = filePath.replace(/^\//, "");
      if (cleanFp === "DESIGN.md" || cleanFp.startsWith("supabase/")) {
        zip.file(cleanFp, content);
      } else {
        zip.file(`src/${cleanFp}`, content);
      }
    }
    const prodAssetsCode = `export const ASSETS: Record<string, string> = {\n${uploadedMedia
      .map((m) => `  ${JSON.stringify(m.key)}: ${JSON.stringify(`/media/${m.key}`)},`)
      .join("\n")}\n};\n`;
    zip.file("src/assets.ts", prodAssetsCode);
    for (const m of uploadedMedia) {
      const base64Part = m.dataUrl.split(",")[1];
      if (base64Part) {
        zip.file(`public/media/${m.key}`, base64Part, { base64: true });
      }
    }
    zip.file(
      "src/theme.css",
      `${themeToCssVariables(themeConfig)}\n${creativeFxToCss(creativeFx)}`
    );
    zip.file("theme.config.json", JSON.stringify(themeConfig, null, 2));
    const exportTitle =
      seoConfig.title && seoConfig.title !== "Orriv Generated Website"
        ? seoConfig.title
        : savedProjects.find((p) => p.id === activeProjectId)?.name ||
          "Orriv App";
    const safeDesc = seoConfig.description.replace(/"/g, "&quot;");
    const favPrimary = themeConfig.tokens.primary || "#111827";
    const favFg = themeConfig.tokens.primaryFg || "#FFFFFF";
    const favChar = exportTitle.trim().charAt(0).toUpperCase() || "O";
    const svgFav = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${favPrimary}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${favFg}" font-family="system-ui,sans-serif" font-weight="700" font-size="32">${favChar}</text></svg>`
    );
    zip.file(
      "index.html",
      `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${exportTitle.replace(/</g, "&lt;")}</title>\n    <meta name="description" content="${safeDesc}" />\n    <meta property="og:title" content="${exportTitle.replace(/"/g, "&quot;")}" />\n    <meta property="og:description" content="${safeDesc}" />\n    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${svgFav}" />\n    <script src="https://cdn.tailwindcss.com"></script>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`
    );
    zip.file("public/sitemap.xml", buildSitemapXml(seoConfig));
    zip.file("public/structured-data.json", buildStructuredDataJson(seoConfig));
    zip.file(
      "vercel.json",
      JSON.stringify(
        {
          rewrites: [{ source: "/(.*)", destination: "/index.html" }],
        },
        null,
        2
      )
    );
    zip.file(
      "netlify.toml",
      `[build]\n  command = "npm run build"\n  publish = "dist"\n\n[[redirects]]\n  from = "/*"\n  to = "/index.html"\n  status = 200\n`
    );
    zip.file(
      "wrangler.toml",
      `name = "orriv-site"\npages_build_output_dir = "dist"\ncompatibility_date = "2026-01-01"\n`
    );
    zip.file(
      "README.md",
      `# ${seoConfig.title}\n\nGenerated with Orriv.\n\n## Run Locally\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Deploy\n\`\`\`bash\nnpx vercel --prod\n\`\`\`\n`
    );
    if (/supabase/i.test(Object.values(allFiles).join("\n"))) {
      zip.file(
        "supabase/schema.sql",
        `-- Starter Supabase Postgres schema for your exported app\ncreate table if not exists app_items (\n  id uuid primary key default gen_random_uuid(),\n  title text not null,\n  status text default 'active',\n  payload jsonb default '{}'::jsonb,\n  created_at timestamptz default now()\n);\n`
      );
    }
    zip.file(
      "src/main.tsx",
      `import React from "react";\nimport { createRoot } from "react-dom/client";\nimport "./theme.css";\nimport App from "./App";\n\ncreateRoot(document.getElementById("root")!).render(<App />);\n`
    );
    zip.file(
      "vite.config.ts",
      `import { defineConfig } from "vite";\nimport react from "@vitejs/plugin-react";\n\nexport default defineConfig({\n  plugins: [react()],\n});\n`
    );
    zip.file(
      "tsconfig.json",
      JSON.stringify(
        {
          compilerOptions: {
            target: "ES2020",
            useDefineForClassFields: true,
            lib: ["ES2020", "DOM", "DOM.Iterable"],
            module: "ESNext",
            skipLibCheck: true,
            moduleResolution: "bundler",
            allowImportingTsExtensions: true,
            resolveJsonModule: true,
            isolatedModules: true,
            noEmit: true,
            jsx: "react-jsx",
            strict: true,
          },
          include: ["src"],
        },
        null,
        2
      )
    );
    zip.file(
      "package.json",
      JSON.stringify(
        {
          name: "forma-generated-app",
          version: "0.1.0",
          private: true,
          type: "module",
          scripts: {
            dev: "vite",
            build: "tsc && vite build",
            preview: "vite preview",
          },
          dependencies: {
            react: "^18.3.1",
            "react-dom": "^18.3.1",
            "lucide-react": "^0.453.0",
            three: "^0.170.0",
            animejs: "^3.2.2",
            "react-aria-components": "^1.5.0",
          },
          devDependencies: {
            "@types/react": "^18.3.12",
            "@types/react-dom": "^18.3.1",
            "@types/three": "^0.170.0",
            "@types/animejs": "^3.1.13",
            "@vitejs/plugin-react": "^4.3.4",
            typescript: "^5.6.3",
            vite: "^5.4.11",
          },
        },
        null,
        2
      )
    );
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const rawZipName =
      projectName.trim() ||
      pendingBrief?.plan?.brandName?.trim() ||
      `orriv-${currentVersion?.label || "app"}`;
    const zipSlug =
      rawZipName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "orriv-app";
    a.download = `${zipSlug}.zip`;
    a.click();
  };

  const activeProviderCfg =
    PROVIDERS.find((p) => p.id === provider) || PROVIDERS[0];

  return (
    <div className={`relative bg-[#e9eef7] text-slate-950 flex flex-col overflow-x-hidden ${activeScreen === "dashboard" ? "min-h-screen" : "min-h-screen lg:h-screen lg:overflow-hidden"}`}>
      {/* Soft Ambient Aurora Background (GPU-free radial gradients) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute -top-36 -left-24 w-[620px] h-[620px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(79,70,229,0.22) 0%, rgba(56,189,248,0.12) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute top-1/4 -right-24 w-[600px] h-[600px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(147,51,234,0.18) 0%, rgba(244,63,94,0.12) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute -bottom-36 left-1/3 w-[560px] h-[560px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(20,184,166,0.18) 0%, rgba(79,70,229,0.10) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage: "radial-gradient(rgba(15, 23, 42, 0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            maskImage: "radial-gradient(ellipse 75% 65% at 50% 45%, black 40%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 75% 65% at 50% 45%, black 40%, transparent 100%)",
          }}
        />
        {activeScreen === "dashboard" && (
          <canvas ref={rainbowCanvasRef} className="absolute inset-0 w-full h-full" />
        )}
      </div>

      {/* Minimal Executive Top Header */}
      <header className="border-b border-slate-200/80 bg-white/95 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setShowProjectsDrawer((v) => !v)}
              title="Toggle Recent Chats Sidebar"
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-800 cursor-pointer md:hidden"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false);
                setActiveScreen("dashboard");
              }}
              className="cursor-pointer select-none"
              title="Orriv Home"
            >
              <span className="text-[26px] sm:text-[28px] font-black tracking-[-0.045em] text-slate-950 leading-none">
                Orriv<span className="text-indigo-600">.</span>
              </span>
            </button>
            {isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="ml-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-950 hover:bg-slate-800 text-white transition cursor-pointer"
              >
                ← Back to Builder
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAiSettings(true)}
              className="inline-flex items-center gap-1.5 text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-800 cursor-pointer"
            >
              {provider === "ollama" || keys[provider]?.trim() ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="font-medium">{activeProviderCfg.label}</span>
                  <span className="hidden md:inline text-slate-400">·</span>
                  <span className="hidden md:inline text-slate-600 max-w-[120px] truncate">
                    {model}
                  </span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <span className="font-semibold text-amber-800">Save API Key</span>
                </>
              )}
            </button>

            {versions.length > 0 && (
              <button
                onClick={() => handleResetProject(false)}
                className="inline-flex items-center gap-1 text-xs bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg text-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSuiteTab("creative");
                setShowSuiteModal(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs bg-slate-900 hover:bg-slate-800 text-white font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              <Boxes className="w-3.5 h-3.5" /> Studio
            </button>

            {currentFiles && (
              <>
                <button
                  type="button"
                  onClick={() => setShowPublishModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg transition shadow-xs cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" /> Publish
                </button>
                <button
                  onClick={handleExportZip}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-3.5 py-1.5 rounded-lg transition shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Lovable-Style Slim Collapsible Tinted Sidebar + Main Stage */}
      <div className="relative z-10 flex-1 flex min-h-0">
        <aside
          className={`${
            showProjectsDrawer
              ? "w-68 fixed md:static inset-y-0 left-0 z-40 pt-14 md:pt-0"
              : "hidden md:flex md:w-[58px]"
          } shrink-0 border-r border-slate-200/80 bg-white/95 text-slate-900 flex flex-col transition-all duration-200`}
        >
          <div className="p-2 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setShowProjectsDrawer((v) => !v)}
              title={showProjectsDrawer ? "Collapse sidebar" : "Recent chats"}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-white/80 transition cursor-pointer ${
                showProjectsDrawer ? "justify-between" : "justify-center"
              }`}
            >
              {showProjectsDrawer && <span>Recent Chats</span>}
              <PanelLeft className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                const hasKey = Boolean(
                  provider === "ollama" ||
                    keys[provider]?.trim() ||
                    Object.entries(keys).some(
                      ([k, v]) => k !== "unsplash" && k !== "pexels" && Boolean(v?.trim())
                    )
                );
                if (!hasKey) {
                  setShowAiSettings(true);
                  return;
                }
                setModalProjectNameInput("");
                setPendingProjectStart({});
              }}
              title="New Chat"
              className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-800 text-white shadow-xs transition cursor-pointer ${
                showProjectsDrawer ? "justify-start" : "justify-center"
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              {showProjectsDrawer && <span>New Chat</span>}
            </button>

            <button
              type="button"
              onClick={() => setActiveScreen("dashboard")}
              title="Main Dashboard"
              className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeScreen === "dashboard"
                  ? "bg-indigo-100/90 text-indigo-800"
                  : "text-slate-700 hover:bg-white/80"
              } ${showProjectsDrawer ? "justify-start" : "justify-center"}`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              {showProjectsDrawer && <span>Dashboard</span>}
            </button>

            {!showProjectsDrawer && (
              <button
                type="button"
                onClick={() => setShowProjectsDrawer(true)}
                title={`Recent Chats (${savedProjects.length})`}
                className="flex items-center justify-center px-2.5 py-2 rounded-xl text-slate-700 hover:bg-white/80 transition cursor-pointer relative"
              >
                <MessageSquare className="w-4 h-4" />
                {savedProjects.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-600" />
                )}
              </button>
            )}
          </div>

          {showProjectsDrawer && (
            <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-1.5 border-t border-slate-200/70 pt-2.5">
              {savedProjects.length > 2 && (
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Search chats..."
                  className="w-full mb-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/90 text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                />
              )}
              {savedProjects.length === 0 ? (
                <div className="text-[11px] text-slate-500 text-center py-6 px-2">
                  Your recent chats will appear here.
                </div>
              ) : (
                savedProjects
                  .filter((p) =>
                    !chatSearch.trim() ||
                    p.name.toLowerCase().includes(chatSearch.trim().toLowerCase())
                  )
                  .map((proj) => (
                  <div
                    key={proj.id}
                    className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-xs transition border ${
                      proj.id === activeProjectId
                        ? "bg-indigo-50/90 text-indigo-950 font-semibold border-indigo-200/90 shadow-2xs"
                        : "border-transparent hover:bg-slate-100/80 text-slate-700"
                    }`}
                  >
                    {renamingProjId === proj.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const next = renameValue.trim();
                          if (next) {
                            setSavedProjects((prev) => {
                              const updated = prev.map((p) =>
                                p.id === proj.id ? { ...p, name: next } : p
                              );
                              try {
                                localStorage.setItem("openbolt_projects_v1", JSON.stringify(updated));
                              } catch {}
                              return updated;
                            });
                            if (proj.id === activeProjectId) setProjectName(next);
                          }
                          setRenamingProjId(null);
                        }}
                        className="flex-1 min-w-0"
                      >
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={() => setRenamingProjId(null)}
                          className="w-full px-1.5 py-0.5 rounded border border-indigo-300 bg-white text-xs text-slate-900 focus:outline-none"
                        />
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectId(proj.id);
                          setProjectName(proj.name || "Untitled");
                          setMessages(proj.messages);
                          setVersions(proj.versions);
                          setActiveVersionIdx(proj.activeVersionIdx);
                          setPendingBrief(null);
                          setSandboxError(null);
                          setVisualEditMode(false);
                          setUploadedMedia(proj.uploadedMedia || []);
                          setVideoKeyframesMap({});
                          if (proj.themeConfig) setThemeConfig(proj.themeConfig);
                          else setThemeConfig(DEFAULT_AUTO_THEME);
                          setActiveScreen("builder");
                          if (window.innerWidth < 768) setShowProjectsDrawer(false);
                        }}
                        className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-60" />
                        <span className="truncate flex-1">{proj.name}</span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          v{proj.versions.length}
                        </span>
                      </button>
                    )}
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingProjId(proj.id);
                          setRenameValue(proj.name);
                        }}
                        title="Rename chat"
                        className="text-slate-400 hover:text-indigo-600 p-0.5 cursor-pointer"
                      >
                        <Wrench className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirmProj({ id: proj.id, name: proj.name })
                        }
                        title="Delete chat"
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>

        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
      {/* Main Dashboard OR Split Builder Workspace */}
      {activeScreen === "dashboard" ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 pb-14 space-y-10">
          {/* Centered Executive Hero Prompt Stage */}
          <section className="relative text-center w-full max-w-2xl mx-auto min-h-[calc(100vh-110px)] flex flex-col items-center justify-center py-10 space-y-8">
            <div className="relative inline-block">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-14 -inset-y-6 rounded-full"
                style={{
                  background:
                    "radial-gradient(ellipse at center, rgba(79,70,229,0.16) 0%, rgba(56,189,248,0.08) 50%, transparent 75%)",
                }}
              />
              <h1 className="relative flex flex-col items-center">
                <span className="text-xl sm:text-2xl font-semibold tracking-[-0.01em] text-slate-600 mb-1.5">
                  Build with
                </span>
                <span
                  className="text-6xl sm:text-7xl lg:text-[92px] font-black tracking-[-0.045em] leading-[0.95] bg-gradient-to-r from-slate-950 via-indigo-700 to-cyan-500 bg-clip-text text-transparent drop-shadow-[0_8px_32px_rgba(79,70,229,0.28)] select-none"
                  style={{ fontFamily: "'Syne', 'Space Grotesk', sans-serif" }}
                >
                  Orriv.
                </span>
              </h1>
            </div>

            {/* Elevated Glass-Ceramic Prompt Box with Static Prismatic Border (GPU-free) */}
            <div className="w-full relative group text-left">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingMedia(true);
                }}
                onDragLeave={() => setIsDraggingMedia(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingMedia(false);
                  processMediaFiles(e.dataTransfer.files);
                }}
                className={`w-full relative p-[2px] rounded-[24px] overflow-hidden bg-gradient-to-r from-blue-500/60 via-indigo-500/60 to-cyan-400/60 shadow-[0_24px_64px_-16px_rgba(79,70,229,0.28)] transition-shadow duration-300 group-focus-within:shadow-[0_28px_72px_-12px_rgba(79,70,229,0.38)] ${
                  isDraggingMedia ? "ring-2 ring-indigo-600" : ""
                }`}
              >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  startDashboardBuild(prompt);
                }}
                className="relative z-10 bg-white/95 rounded-[22px] p-5 sm:p-6 ring-1 ring-inset ring-white/80 space-y-4"
              >
                <textarea
                  ref={dashboardTextareaRef}
                  rows={3}
                  value={prompt}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPrompt(v);
                    if (v.endsWith("/")) setShowPlaybook("dashboard");
                    else if (showPlaybook === "dashboard" && !v.includes("/")) setShowPlaybook(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setShowPlaybook(null);
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      startDashboardBuild(prompt);
                    }
                  }}
                  onPaste={handlePasteMedia}
                  placeholder={DEFAULT_PLACEHOLDER}
                  className="w-full bg-transparent text-[15px] leading-relaxed font-medium text-slate-950 placeholder:text-slate-400 resize-none focus:outline-none"
                />
                {showPlaybook === "dashboard" && (
                  <div className="mb-2 rounded-xl border border-slate-200 bg-white shadow-xl p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1 text-left">
                    {PLAYBOOK_COMMANDS.map((p) => (
                      <button
                        key={p.cmd}
                        type="button"
                        onClick={() => insertPlaybookSnippet(p.snippet)}
                        className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 text-left transition cursor-pointer"
                      >
                        <div>
                          <div className="text-[11px] font-bold text-slate-900">{p.label}</div>
                          <div className="text-[10px] text-slate-500">{p.desc}</div>
                        </div>
                        <span className="text-[10px] font-mono text-indigo-600 shrink-0">{p.cmd}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setShowPlaybook((prev) => (prev === "dashboard" ? null : "dashboard"))
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 hover:bg-indigo-50 border border-slate-200/80 text-[11px] text-slate-600 hover:text-indigo-700 font-medium transition cursor-pointer"
                  >
                    <span className="font-mono text-indigo-600 font-semibold">/</span>
                    <span>3D &amp; Motion Effects</span>
                  </button>
                  <button
                    type="submit"
                    disabled={!prompt.trim()}
                    className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Build →
                  </button>
                </div>
              </form>
              </div>
            </div>

          </section>

        </main>
      ) : (
      <main className="relative z-10 flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-4 py-3 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:overflow-hidden">
        {/* Left Panel: Chat, 24 Category Templates & 45 Device Blueprints */}
        <section className="lg:col-span-4 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden h-[calc(100vh-80px)] lg:h-full min-h-0 shadow-xs">
          <div className="px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-900 truncate">
                Orriv Assistant
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {versions.length > 0 && (
                <select
                  value={activeVersionIdx}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    setActiveVersionIdx(idx);
                    if (versions[idx]?.theme) setThemeConfig(versions[idx].theme!);
                  }}
                  title="Switch chat version"
                  className="bg-white hover:bg-slate-100 border border-slate-200 rounded-full px-2 py-0.5 text-[10.5px] font-mono text-slate-700 max-w-[110px] focus:outline-none cursor-pointer"
                >
                  {versions.map((v, idx) => (
                    <option key={v.id} value={idx}>
                      {v.label} · {v.prompt.slice(0, 14)}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 truncate max-w-[125px]">
                {model}
              </span>
            </div>
          </div>

          <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {leftTab === "templates" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      "All",
                      "Premium",
                      "Banking",
                      "Student",
                      "Business",
                      "Tech",
                      "Creative",
                    ] as const
                  ).map((grp) => (
                    <button
                      key={grp}
                      onClick={() => setTemplateGroup(grp)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                        templateGroup === grp
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {grp === "Premium" ? "⭐ Premium" : grp}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {CATEGORY_TEMPLATES.filter(
                    (t) => templateGroup === "All" || t.group === templateGroup
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => launchTemplateInstant(t)}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                        t.isPremium
                          ? "bg-amber-50/60 border-amber-200 hover:border-amber-400"
                          : "bg-slate-50 border-slate-200 hover:border-blue-400"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {t.category}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            t.isPremium
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {t.isPremium ? "⭐ Premium" : t.group}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {t.structure}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : leftTab === "blueprints" ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Showing 15{" "}
                    <strong className="text-slate-800 capitalize">
                      {viewport}
                    </strong>{" "}
                    blueprints
                  </span>
                  {selectedBlueprint && (
                    <button
                      onClick={() => setSelectedBlueprint(null)}
                      className="text-blue-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {DEVICE_BLUEPRINTS.filter((bp) => bp.device === viewport).map(
                  (bp) => (
                    <button
                      key={bp.id}
                      onClick={() => {
                        setSelectedBlueprint(bp.id);
                        setLeftTab("chat");
                        if (!currentFiles) {
                          sendPrompt(
                            `Build a ${bp.name} (${bp.tag}) web app for ${viewport}: ${bp.description}`
                          );
                        }
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                        selectedBlueprint === bp.id
                          ? "bg-blue-50 border-blue-500 text-slate-900"
                          : "bg-slate-50 border-slate-200 hover:border-blue-400 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{bp.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {bp.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {bp.description}
                      </p>
                    </button>
                  )
                )}
              </div>
            ) : messages.length === 0 ? (
              <div className="rounded-2xl border border-slate-300/80 bg-white/95 p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Sparkles className="w-4 h-4 text-indigo-300" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Orriv Architect
                    </div>
                    <h3 className="text-[15px] font-bold tracking-tight text-slate-950 leading-tight">
                      What are we building today?
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-slate-800 font-medium leading-relaxed">
                  Describe your website below. I&apos;ll ask your brand name, colors (or invent a bespoke palette), header, buttons, and exact sections before building.
                </p>

                <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/80 text-[11px]">
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="font-semibold text-slate-900">AI Custom Colors</span>
                    <span className="text-[10.5px] font-medium text-slate-700">Bespoke per prompt</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowColorModal(true)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-white transition cursor-pointer"
                  >
                    <span className="font-semibold text-indigo-700">Color Studio</span>
                    <span className="text-[10.5px] font-medium text-slate-700">Pick your own palette →</span>
                  </button>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="font-semibold text-slate-900">Modular Sections</span>
                    <span className="text-[10.5px] font-medium text-slate-700">You choose every block</span>
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] text-xs leading-relaxed transition-all duration-300 ${
                      msg.role === "user"
                        ? "rounded-2xl bg-slate-900 text-white px-3.5 py-2.5 shadow-xs overflow-hidden break-words"
                        : "w-full space-y-2 text-slate-800"
                    }`}
                  >
                    {msg.role === "user" ? (
                      (() => {
                        const isLong =
                          msg.content.length > 180 ||
                          msg.content.split("\n").length > 3;
                        const isExpanded = Boolean(expandedUserMsgs[msg.id]);
                        return (
                          <div className="space-y-1.5">
                            <div
                              className={`whitespace-pre-wrap break-words ${
                                isLong && !isExpanded ? "line-clamp-3" : ""
                              }`}
                            >
                              {msg.content}
                            </div>
                            {isLong && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedUserMsgs((prev) => ({
                                    ...prev,
                                    [msg.id]: !isExpanded,
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold bg-white/20 hover:bg-white/30 text-white px-2 py-0.5 rounded-full transition cursor-pointer"
                              >
                                {isExpanded ? "Show less ↑" : "More ↓"}
                              </button>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="rounded-2xl border border-indigo-100/90 bg-gradient-to-br from-white to-indigo-50/30 p-3.5 shadow-sm space-y-2.5 overflow-hidden">
                        <div className="text-[12.5px] font-medium text-slate-900 leading-snug break-words whitespace-pre-wrap">
                          {msg.content}
                        </div>
                        {msg.architecturalPlan && (() => {
                          const hexes = Array.from(
                            new Set(msg.architecturalPlan.match(/#[0-9a-fA-F]{6}\b/g) || [])
                          ).slice(0, 6);
                          const isPlanOpen = expandedPlanMsgId === msg.id;
                          return (
                            <div className="rounded-xl border border-indigo-200/80 bg-white/90 overflow-hidden">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedPlanMsgId((prev) =>
                                    prev === msg.id ? null : msg.id
                                  )
                                }
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-indigo-50/50 transition cursor-pointer"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="text-[11px] font-semibold text-indigo-700 truncate">
                                    Architectural Blueprint
                                  </span>
                                  {hexes.length > 0 && (
                                    <span className="inline-flex items-center gap-1 shrink-0">
                                      {hexes.map((h) => (
                                        <span
                                          key={h}
                                          title={h}
                                          className="w-2.5 h-2.5 rounded-full border border-black/10"
                                          style={{ backgroundColor: h }}
                                        />
                                      ))}
                                    </span>
                                  )}
                                </span>
                                <span className="text-[10px] font-medium text-slate-500 shrink-0">
                                  {isPlanOpen ? "Hide ▴" : "View Plan ▾"}
                                </span>
                              </button>
                              {isPlanOpen && (
                                <div className="px-3 pb-3 pt-2 border-t border-indigo-100 max-h-60 overflow-y-auto">
                                  {renderBlueprintPlan(msg.architecturalPlan)}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        {msg.filesChanged && msg.filesChanged.length > 0 && (
                          <>
                            <div className="flex items-center gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedMsgId((prev) =>
                                    prev === msg.id ? null : msg.id
                                  )
                                }
                                className="flex-1 py-1.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 transition cursor-pointer"
                              >
                                {expandedMsgId === msg.id
                                  ? "Hide Details"
                                  : `Details (${msg.filesChanged.length} files)`}
                              </button>
                              <button
                                type="button"
                                onClick={() => setViewMode("preview")}
                                className={`flex-1 py-1.5 px-3 rounded-xl border text-[11px] font-medium transition cursor-pointer ${
                                  viewMode === "preview"
                                    ? "border-blue-200 bg-blue-50 text-blue-700"
                                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                                }`}
                              >
                                {viewMode === "preview"
                                  ? "Previewing"
                                  : "Open Preview"}
                              </button>
                            </div>
                            {expandedMsgId === msg.id && (
                              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                                <div className="flex flex-wrap gap-1">
                                  {msg.filesChanged.map((f) => (
                                    <button
                                      key={f}
                                      type="button"
                                      onClick={() => setViewMode("code")}
                                      className="px-2 py-0.5 rounded-md bg-slate-50 hover:bg-blue-50 border border-slate-200 font-mono text-[10px] text-blue-700 transition cursor-pointer"
                                    >
                                      {f}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {pendingBrief && !isGenerating && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-sm text-xs">
                {/* Clean Wizard Header & Step Tabs */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <div className="font-bold text-slate-900 text-xs">
                      Website Brief
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Step {briefStep} of 3
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                    {(
                      [
                        [1, "Identity"],
                        [2, "Style"],
                        [3, "Sections"],
                      ] as const
                    ).map(([stepNum, label]) => (
                      <button
                        key={stepNum}
                        type="button"
                        onClick={() => setBriefStep(stepNum)}
                        className={`px-2 py-1 rounded-md text-[10px] font-medium transition cursor-pointer ${
                          briefStep === stepNum
                            ? "bg-white text-slate-900 shadow-xs font-semibold"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingBrief(null)}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Step 1: Website Name, Tagline & Colors */}
                {briefStep === 1 && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Website Name &amp; Focus
                      </label>
                      <input
                        type="text"
                        value={pendingBrief.plan.brandName || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!projectName.trim() || projectName === pendingBrief.plan.brandName) {
                            setProjectName(val);
                          }
                          setPendingBrief((prev) =>
                            prev
                              ? { ...prev, plan: { ...prev.plan, brandName: val } }
                              : null
                          );
                        }}
                        placeholder="Brand / Project name (e.g. Lumière — also sets .zip name)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      />
                      <input
                        type="text"
                        value={pendingBrief.plan.tagline || ""}
                        onChange={(e) =>
                          setPendingBrief((prev) =>
                            prev
                              ? { ...prev, plan: { ...prev.plan, tagline: e.target.value } }
                              : null
                          )
                        }
                        placeholder="Tagline or target audience (optional)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Color System
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setThemeConfig(DEFAULT_AUTO_THEME);
                            setPendingBrief((prev) =>
                              prev
                                ? { ...prev, plan: { ...prev.plan, colorMode: "ai-custom" } }
                                : null
                            );
                          }}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            pendingBrief.plan.colorMode === "ai-custom"
                              ? "bg-blue-50 border-blue-600 text-blue-900"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <div className="font-semibold text-[11px]">AI Custom Colors</div>
                          <div className="text-[10px] opacity-75">Invents unique palette</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingBrief((prev) =>
                              prev
                                ? { ...prev, plan: { ...prev.plan, colorMode: "color-studio" } }
                                : null
                            );
                            setShowColorModal(true);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            pendingBrief.plan.colorMode === "color-studio"
                              ? "bg-blue-50 border-blue-600 text-blue-900"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <div className="font-semibold text-[11px]">Color Studio</div>
                          <div className="text-[10px] opacity-75">Pick or customize</div>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Header, Buttons & Footer */}
                {briefStep === 2 && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Header Style
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ["auto", "Auto (AI Decides)"],
                            ["floating-pill", "Floating Pill"],
                            ["editorial-split", "Editorial Split"],
                            ["bold-cta", "Bold + CTA"],
                            ["sidebar", "Sidebar"],
                            ["none", "No Header"],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setPendingBrief((prev) =>
                                prev
                                  ? { ...prev, plan: { ...prev.plan, headerStyle: val } }
                                  : null
                              )
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] transition cursor-pointer ${
                              pendingBrief.plan.headerStyle === val
                                ? "bg-slate-900 text-white border-slate-900 font-semibold"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Button Style
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {BUTTON_STYLES.slice(0, 6).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setButtonStyle(b.id);
                              setPendingBrief((prev) =>
                                prev
                                  ? { ...prev, plan: { ...prev.plan, buttonStyle: b.id } }
                                  : null
                              );
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] transition cursor-pointer ${
                              pendingBrief.plan.buttonStyle === b.id
                                ? "bg-slate-900 text-white border-slate-900 font-semibold"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Footer
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            ["auto", "Auto (AI)"],
                            ["full", "Full"],
                            ["minimal", "Minimal"],
                            ["none", "None"],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setPendingBrief((prev) =>
                                prev
                                  ? { ...prev, plan: { ...prev.plan, footerStyle: val } }
                                  : null
                              )
                            }
                            className={`py-1.5 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                              pendingBrief.plan.footerStyle === val
                                ? "bg-slate-900 text-white border-slate-900 font-semibold"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Sections & Page Length */}
                {briefStep === 3 && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Website Length
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            ["compact", "Compact (3-4)"],
                            ["standard", "Standard (5-6)"],
                            ["flagship", "Flagship (7+)"],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setPendingBrief((prev) =>
                                prev
                                  ? { ...prev, plan: { ...prev.plan, pageLength: val } }
                                  : null
                              )
                            }
                            className={`py-1.5 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                              pendingBrief.plan.pageLength === val
                                ? "bg-slate-900 text-white border-slate-900 font-semibold"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Sections ({pendingBrief.plan.sections.length} selected)
                      </label>
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                        {Array.from(
                          new Set([...SECTION_PRESETS, ...pendingBrief.plan.sections])
                        ).map((sec) => {
                          const active = pendingBrief.plan.sections.includes(sec);
                          return (
                            <button
                              key={sec}
                              type="button"
                              onClick={() =>
                                setPendingBrief((prev) => {
                                  if (!prev) return null;
                                  const exists = prev.plan.sections.includes(sec);
                                  const nextSecs = exists
                                    ? prev.plan.sections.filter((s) => s !== sec)
                                    : [...prev.plan.sections, sec];
                                  return {
                                    ...prev,
                                    plan: {
                                      ...prev.plan,
                                      sections: nextSecs.length > 0 ? nextSecs : ["Hero Showcase"],
                                    },
                                  };
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] transition cursor-pointer ${
                                active
                                  ? "bg-slate-900 text-white border-slate-900 font-medium"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              {active ? "✓ " : "+ "}
                              {sec}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        <input
                          type="text"
                          value={customSectionInput}
                          onChange={(e) => setCustomSectionInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && customSectionInput.trim()) {
                              e.preventDefault();
                              const val = customSectionInput.trim();
                              setPendingBrief((prev) =>
                                prev && !prev.plan.sections.includes(val)
                                  ? {
                                      ...prev,
                                      plan: {
                                        ...prev.plan,
                                        sections: [...prev.plan.sections, val],
                                      },
                                    }
                                  : prev
                              );
                              setCustomSectionInput("");
                            }
                          }}
                          placeholder="Add custom section..."
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = customSectionInput.trim();
                            if (!val) return;
                            setPendingBrief((prev) =>
                              prev && !prev.plan.sections.includes(val)
                                ? {
                                    ...prev,
                                    plan: {
                                      ...prev.plan,
                                      sections: [...prev.plan.sections, val],
                                    },
                                  }
                                : prev
                            );
                            setCustomSectionInput("");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Wizard Footer Navigation */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    {briefStep > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setBriefStep((s) => (s === 3 ? 2 : 1))
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition cursor-pointer"
                      >
                        ← Back
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        sendPrompt(pendingBrief.prompt, DEFAULT_AUTO_THEME, {
                          ...pendingBrief.plan,
                          colorMode: "ai-custom",
                          autoDecide: true,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-[11px] font-medium transition cursor-pointer"
                    >
                      Auto-Build
                    </button>
                  </div>
                  {briefStep < 3 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setBriefStep((s) => (s === 1 ? 2 : 3))
                      }
                      className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition cursor-pointer"
                    >
                      Next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        sendPrompt(
                          pendingBrief.prompt,
                          pendingBrief.plan.colorMode === "ai-custom"
                            ? DEFAULT_AUTO_THEME
                            : themeConfig,
                          pendingBrief.plan
                        )
                      }
                      className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition cursor-pointer"
                    >
                      Build Website →
                    </button>
                  )}
                </div>
              </div>
            )}

            {isGenerating && generatingProjectId === activeProjectId && (
              <div className="rounded-2xl border border-slate-200/90 bg-white p-3 space-y-2 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-slate-600 font-medium">
                    Building your website in the preview pane...
                  </span>
                  <button
                    type="button"
                    onClick={handleStopGeneration}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer transition shrink-0"
                  >
                    <Square className="w-2.5 h-2.5 fill-current" />
                    <span>Stop</span>
                  </button>
                </div>
                {streamArchitecturalPlan && (() => {
                  const hexes = Array.from(
                    new Set(streamArchitecturalPlan.match(/#[0-9a-fA-F]{6}\b/g) || [])
                  ).slice(0, 6);
                  return (
                    <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setStreamPlanExpanded((p) => !p)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-indigo-50/70 transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="text-[10.5px] font-semibold text-indigo-700 truncate">
                            Architectural Blueprint (Gate Passed)
                          </span>
                          {hexes.length > 0 && (
                            <span className="inline-flex items-center gap-1 shrink-0">
                              {hexes.map((h) => (
                                <span
                                  key={h}
                                  title={h}
                                  className="w-2.5 h-2.5 rounded-full border border-black/10"
                                  style={{ backgroundColor: h }}
                                />
                              ))}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-500 shrink-0">
                          {streamPlanExpanded ? "Hide ▴" : "View ▾"}
                        </span>
                      </button>
                      {streamPlanExpanded && (
                        <div className="px-3 pb-3 pt-2 border-t border-indigo-100 bg-white/80 max-h-56 overflow-y-auto">
                          {renderBlueprintPlan(streamArchitecturalPlan)}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {!isGenerating && stoppedCheckpoint && stoppedCheckpoint.projectId === activeProjectId && (
              <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-3 flex items-center justify-between gap-2 shadow-xs">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold text-amber-950">
                    Build Paused
                  </div>
                  <div className="text-[10.5px] text-amber-800 truncate">
                    {Object.keys(stoppedCheckpoint.completedFiles).length > 0
                      ? `${Object.keys(stoppedCheckpoint.completedFiles).length} file(s) saved${stoppedCheckpoint.inProgressFile ? ` · paused on ${stoppedCheckpoint.inProgressFile}` : ""}`
                      : stoppedCheckpoint.blueprint
                        ? "Blueprint saved · ready to resume"
                        : "Ready to continue from where you stopped"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void sendPrompt("Resume build")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer transition shrink-0"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Resume Build</span>
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Clean Prompt Composer */}
          <div className="p-2.5 border-t border-slate-200 bg-white space-y-2">
            {currentFiles && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {QUICK_REFINEMENTS.slice(0, 4).map((qr) => (
                  <button
                    key={qr}
                    onClick={() => sendPrompt(qr)}
                    disabled={isGenerating}
                    className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition cursor-pointer"
                  >
                    + {qr}
                  </button>
                ))}
              </div>
            )}

            {uploadedMedia.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {uploadedMedia.map((m) => (
                  <div
                    key={m.id}
                    className="group relative shrink-0 flex items-center gap-2 p-1.5 pr-6 rounded-xl bg-slate-50 border border-slate-200/90 hover:border-indigo-300 transition shadow-2xs"
                  >
                    {m.kind === "image" ? (
                      <img
                        src={m.dataUrl}
                        alt={m.key}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center text-[9px] font-bold tracking-wider shrink-0">
                        VID
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setPrompt(
                          (p) =>
                            `${p}${p ? " " : ""}Use ${m.kind} ASSETS["${m.key}"]`
                        )
                      }
                      title="Click to insert into prompt"
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-slate-900 max-w-[110px] truncate">
                        {m.key}
                      </div>
                      <div className="text-[9.5px] font-mono text-slate-400 truncate max-w-[110px]">
                        /media/{m.key}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setUploadedMedia((prev) =>
                          prev.filter((item) => item.id !== m.id)
                        )
                      }
                      title="Remove asset"
                      className="absolute top-1 right-1 p-0.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {(uploadedMedia.some((m) => m.kind === "image") || /https?:\/\/\S+/i.test(prompt)) && (
              <div className="flex flex-wrap items-center gap-1 px-1">
                <span className="text-[10px] font-semibold text-slate-500 mr-1">Ref Mode:</span>
                {(
                  [
                    { id: "auto", label: "Auto" },
                    { id: "exact", label: "Exact Match" },
                    { id: "inspiration", label: "Inspiration" },
                    { id: "asset", label: "Hero Asset" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setReferenceIntent(m.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border cursor-pointer transition ${
                      referenceIntent === m.id
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingMedia(true);
              }}
              onDragLeave={() => setIsDraggingMedia(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingMedia(false);
                processMediaFiles(e.dataTransfer.files);
              }}
              className={`relative p-[1.5px] rounded-2xl overflow-hidden bg-gradient-to-r from-blue-500/45 via-violet-500/45 to-cyan-400/45 shadow-sm focus-within:from-blue-600 focus-within:via-violet-600 focus-within:to-cyan-500 transition-colors ${
                isDraggingMedia ? "ring-2 ring-indigo-600" : ""
              }`}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendPrompt();
                }}
                className="relative z-10 flex flex-col gap-2 bg-white rounded-[14.5px] p-3 transition"
              >
                <textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPrompt(v);
                    if (v.endsWith("/")) setShowPlaybook("builder");
                    else if (showPlaybook === "builder" && !v.includes("/")) setShowPlaybook(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setShowPlaybook(null);
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendPrompt();
                    }
                  }}
                  onPaste={handlePasteMedia}
                  placeholder={
                    currentFiles
                      ? "Ask Orriv to edit layout, or type / for 3D & scroll effects..."
                      : "Describe the website or type / for 3D & scroll effects..."
                  }
                  className="w-full min-h-[54px] bg-transparent text-[13px] font-medium leading-relaxed px-0.5 py-0.5 resize-y focus:outline-none text-slate-950 placeholder:text-slate-500"
                />
                {showPlaybook === "builder" && (
                  <div className="mb-1.5 rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 space-y-0.5 max-h-52 overflow-y-auto">
                    {PLAYBOOK_COMMANDS.map((p) => (
                      <button
                        key={p.cmd}
                        type="button"
                        onClick={() => insertPlaybookSnippet(p.snippet)}
                        className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-50 text-left transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-900">{p.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">{p.desc}</div>
                        </div>
                        <span className="text-[10px] font-mono text-indigo-600 shrink-0">{p.cmd}</span>
                      </button>
                    ))}
                  </div>
                )}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                <div className="flex items-center gap-1.5">
                  <label
                    title="Upload images or videos into /assets.ts"
                    className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 cursor-pointer transition shrink-0"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={handleMediaUpload}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[10.5px] text-slate-400 hidden sm:inline">
                    Type <span className="font-mono text-slate-500">/</span> for effects
                  </span>
                </div>
                {isGenerating ? (
                  <button
                    type="button"
                    onClick={handleStopGeneration}
                    className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium px-3.5 py-1.5 rounded-xl transition shadow-xs cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!prompt.trim()}
                    className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-40 text-white text-xs font-medium px-3.5 py-1.5 rounded-xl transition shadow-xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                )}
              </div>
              </form>
            </div>
          </div>
        </section>

        {/* Right Panel: Pre-Gen Color Studio OR Live Sandpack Workbench */}
        <section
          className={
            isFullscreen
              ? "fixed inset-x-0 bottom-0 top-[49px] z-40 bg-slate-50 p-3 flex flex-col gap-2.5 overflow-hidden"
              : "lg:col-span-8 flex flex-col gap-2.5 lg:h-full min-h-0 lg:overflow-hidden"
          }
        >
          {/* Workbench Toolbar (single-row fit) */}
          <div className="shrink-0 flex items-center justify-between gap-1.5 bg-white border border-slate-200 rounded-xl px-2 py-1.5 shadow-xs overflow-x-auto whitespace-nowrap">
            <div className="flex items-center gap-1 shrink-0">
              {currentFiles && (
                <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg">
                  <button
                    onClick={() => setViewMode("preview")}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                      viewMode === "preview"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    <Eye className="w-3 h-3" /> Preview
                  </button>
                  <button
                    onClick={() => setViewMode("code")}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                      viewMode === "code"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    <Code2 className="w-3 h-3" /> Code
                  </button>
                  {(() => {
                    const hasQualityAlert = Boolean(
                      (qualityReport && qualityReport.overallScore < 80) ||
                        domAudit?.hasHorizontalOverflow ||
                        (domAudit?.brokenImages ?? 0) > 0
                    );
                    return (
                      <button
                        onClick={() => setViewMode("quality")}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                          viewMode === "quality"
                            ? "bg-white text-slate-900 shadow-xs"
                            : hasQualityAlert
                              ? "bg-rose-50 text-rose-700 border border-rose-300 animate-pulse"
                              : "text-slate-600"
                        }`}
                      >
                        <ShieldCheck
                          className={`w-3 h-3 ${
                            hasQualityAlert ? "text-rose-600" : "text-emerald-600"
                          }`}
                        />
                        <span>Quality</span>
                        {qualityReport && (
                          <span
                            className={`font-mono text-[10px] px-1 py-0.2 rounded ${
                              hasQualityAlert
                                ? "bg-rose-100 text-rose-800 font-semibold"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {qualityReport.overallScore}
                          </span>
                        )}
                      </button>
                    );
                  })()}
                </div>
              )}

              {/* Permanent Color Studio Button */}
              <button
                onClick={() => setShowColorModal(true)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-800 cursor-pointer"
              >
                <Palette className="w-3 h-3 text-blue-600" />
                <span>Color Studio</span>
                <span className="flex -space-x-1 ml-0.5">
                  {[
                    themeConfig.tokens.bg,
                    themeConfig.tokens.primary,
                    themeConfig.tokens.accent,
                  ].map((c, i) => (
                    <span
                      key={i}
                      style={{ backgroundColor: c }}
                      className="w-3 h-3 rounded-full border border-slate-300"
                    />
                  ))}
                </span>
              </button>

              {/* DESIGN.md Selector Button */}
              <button
                type="button"
                onClick={() => setShowDesignMdModal(true)}
                title="Choose or paste a DESIGN.md design system (awesome-design-md)"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition ${
                  selectedDesignMdId !== "auto"
                    ? "bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-800"
                    : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                }`}
              >
                <FileText className="w-3 h-3 text-indigo-600" />
                <span>DESIGN.md</span>
                <span className="text-[10px] text-slate-500">
                  {selectedDesignMdId === "auto"
                    ? "Auto"
                    : selectedDesignMdId === "custom"
                      ? "Custom"
                      : selectedDesignMdId.startsWith("gh:")
                        ? selectedDesignMdLabel
                        : DESIGN_MD_PRESETS.find((p) => p.id === selectedDesignMdId)?.name.split(" ")[0] || "Set"}
                </span>
              </button>

              {currentFiles && (
                <button
                  type="button"
                  onClick={() => setThemeConfig((prev) => invertThemeMode(prev))}
                  title={`Switch preview to ${themeConfig.mode === "dark" ? "Light" : "Dark"} mode`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-800 cursor-pointer transition"
                >
                  {themeConfig.mode === "dark" ? (
                    <Sun className="w-3 h-3 text-amber-500" />
                  ) : (
                    <Moon className="w-3 h-3 text-indigo-600" />
                  )}
                </button>
              )}

              {currentFiles && (() => {
                const combined = Object.values(currentFiles).join("\n");
                const detected = new Set<string>(["#/"]);
                for (const m of combined.matchAll(/navigate\(\s*["']([^"']+)["']\s*\)/g)) {
                  const slug = m[1].replace(/^#?\/?/, "");
                  detected.add(slug ? `#/${slug}` : "#/");
                }
                for (const m of combined.matchAll(/activePage\s*===\s*["']([^"']+)["']/g)) {
                  const slug = m[1].replace(/^#?\/?/, "");
                  detected.add(slug && slug !== "home" ? `#/${slug}` : "#/");
                }
                const routeList = Array.from(detected);
                if (routeList.length < 2) return null;
                return (
                  <select
                    aria-label="Preview route switcher"
                    value={routeList.includes(activeRoute) ? activeRoute : "#/"}
                    onChange={(e) => {
                      const r = e.target.value;
                      setActiveRoute(r);
                      setViewMode("preview");
                      visualBridgeRef.current?.({ type: "OPENBOLT_NAVIGATE_ROUTE", route: r });
                    }}
                    className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-700 cursor-pointer"
                  >
                    {routeList.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                );
              })()}

              {/* Viewport Switcher */}
              <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                {(
                  [
                    { id: "desktop", icon: Monitor },
                    { id: "tablet", icon: Tablet },
                    { id: "mobile", icon: Smartphone },
                  ] as const
                ).map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setViewport(id)}
                    title={`${id} viewport`}
                    className={`p-1.5 rounded-md cursor-pointer ${
                      viewport === id
                        ? "bg-white text-blue-600 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>

              {currentFiles && viewMode === "code" && activeVersionIdx > 0 && (
                <button
                  onClick={() => setShowCodeDiff((d) => !d)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition ${
                    showCodeDiff
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                  }`}
                >
                  <span>
                    Diff vs {versions[activeVersionIdx - 1]?.label || "Prev"}
                  </span>
                </button>
              )}

              {currentFiles && (
                <button
                  onClick={() => {
                    setViewMode("preview");
                    setVisualEditMode((v) => !v);
                  }}
                  title="Click elements in preview to edit visually"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition ${
                    visualEditMode
                      ? "bg-blue-600 border-blue-600 text-white shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                  }`}
                >
                  <MousePointerClick className="w-3 h-3" />
                  <span>Visual Edit</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSectionLibrary(true)}
                title="Insert curated UI sections or pick stock photos"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-800 cursor-pointer transition"
              >
                <LayoutGrid className="w-3 h-3 text-indigo-600" />
                <span>Sections</span>
              </button>

              {currentFiles && (
                <button
                  onClick={() => {
                    if (!isGenerating) {
                      void sendPrompt(
                        "Expand this website into a complete multi-page application using clean hash-synced React routing (#/, #/about, #/catalog, #/contact tailored to the brand) sharing the exact same navbar, footer, typography, and active color palette, with rich interactive content on every route."
                      );
                    }
                  }}
                  disabled={isGenerating}
                  title="Expand into a multi-page site with shared navbar & footer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-800 cursor-pointer disabled:opacity-50 transition"
                >
                  <Layers className="w-3 h-3 text-blue-600" />
                  <span>Multi-Page</span>
                </button>
              )}

              {currentFiles && (
                <button
                  onClick={() => setIsFullscreen((f) => !f)}
                  title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Preview"}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5 text-blue-600" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* 1-Click Auto-Fix Banner (only shown if all background retries fail) */}
          {sandboxError && !isAutoRetrying && autoFixAttemptsRef.current >= 3 && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2 text-xs text-amber-900">
              <div className="truncate max-w-xl">
                <span className="font-semibold">Build error:</span>{" "}
                {sandboxError}
              </div>
              <button
                onClick={handleAutoFix}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold px-3 py-1 rounded-lg transition cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" /> Auto-Fix with AI
              </button>
            </div>
          )}

          {/* Live Preview, Code, Quality Inspector OR Pre-Generation Color Studio */}
          {currentFiles && viewMode === "quality" ? (
            <div className="space-y-3 flex-1 min-h-0 overflow-y-auto pr-1">
              {activeVersionIdx > 0 && (() => {
                const prevFiles = versions[activeVersionIdx - 1]?.files || {};
                const changed = Array.from(
                  new Set([...Object.keys(currentFiles), ...Object.keys(prevFiles)])
                ).filter((p) => currentFiles[p] !== prevFiles[p]);
                if (changed.length === 0) return null;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5 text-indigo-950">
                      <span className="font-semibold">
                        Latest Edit ({versions[activeVersionIdx - 1]?.label} → {versions[activeVersionIdx]?.label}):
                      </span>
                      {changed.map((p) => (
                        <span
                          key={p}
                          className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 font-mono text-[10.5px] text-indigo-700"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCodeDiff(true);
                        setViewMode("code");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      View Diff
                    </button>
                  </div>
                );
              })()}
              <QualityInspector
              report={qualityReport}
              status={qualityStatus}
              snapshots={qualitySnapshots}
              browserTestReport={browserTestReport}
              visionCritique={visionCritique}
              isRunningLoop={isRunningQualityLoop}
              isRunningBrowserTest={isRunningBrowserTest}
              isRunningVisionCritique={isRunningVisionCritique}
              onInspect={() => handleInspectWebsite()}
              onRunBrowserTest={() => {
                setIsRunningBrowserTest(true);
                visualBridgeRef.current?.({ type: "OPENBOLT_RUN_BROWSER_TEST" });
                setTimeout(() => setIsRunningBrowserTest(false), 4000);
              }}
              onRunVisionCritique={async () => {
                if (!browserTestReport?.screenshotDataUrl || isRunningVisionCritique) return;
                setIsRunningVisionCritique(true);
                try {
                  const headers: Record<string, string> = { "Content-Type": "application/json" };
                  const activeKey = keys.gemini?.trim();
                  if (activeKey) headers["x-api-key"] = activeKey;
                  const res = await fetch("/api/chat", {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                      critiqueMode: true,
                      model: provider === "gemini" ? model : "gemini-3.5-flash",
                      screenshotDataUrl: browserTestReport.screenshotDataUrl,
                    }),
                  });
                  const j = await res.json();
                  setVisionCritique(j.critique || j.error || "No critique returned.");
                } catch (err) {
                  setVisionCritique(err instanceof Error ? err.message : "Vision critique failed.");
                } finally {
                  setIsRunningVisionCritique(false);
                }
              }}
              onRunLoop={handleRunQualityLoop}
              onFixSelected={handleFixSelectedIssues}
              onRollbackVersion={(idx) => {
                if (idx >= 0 && versions[idx]) {
                  setActiveVersionIdx(idx);
                  if (versions[idx].theme) setThemeConfig(versions[idx].theme!);
                }
              }}
            />
            </div>
          ) : currentFiles && viewMode === "code" && showCodeDiff && activeVersionIdx > 0 ? (
            (() => {
              const prevFiles = versions[activeVersionIdx - 1]?.files || {};
              const allPaths = Array.from(
                new Set([...Object.keys(currentFiles), ...Object.keys(prevFiles)])
              ).filter((p) => currentFiles[p] !== prevFiles[p]);
              const activePath = allPaths.includes(diffFilePath)
                ? diffFilePath
                : allPaths[0] || "/App.tsx";
              const prevLines = (prevFiles[activePath] || "").split("\n");
              const currLines = (currentFiles[activePath] || "").split("\n");
              const prevSet = new Set(prevLines);
              const currSet = new Set(currLines);
              return (
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-800">
                      Changed Files ({versions[activeVersionIdx - 1]?.label} →{" "}
                      {versions[activeVersionIdx]?.label}):{" "}
                      {allPaths.length === 0 ? "No changes" : `${allPaths.length} file(s)`}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {allPaths.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setDiffFilePath(p)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer ${
                            activePath === p
                              ? "bg-slate-900 text-white"
                              : "bg-white border border-slate-200 text-slate-700"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="max-h-[560px] overflow-auto font-mono text-[11px] leading-relaxed p-3 bg-slate-950 text-slate-200 space-y-0.5">
                    {prevLines
                      .filter((l) => !currSet.has(l))
                      .slice(0, 60)
                      .map((l, idx) => (
                        <div key={`rem-${idx}`} className="bg-rose-950/60 text-rose-300 px-2 rounded-xs whitespace-pre-wrap">
                          - {l}
                        </div>
                      ))}
                    {currLines.map((l, idx) => {
                      const isAdded = !prevSet.has(l);
                      return (
                        <div
                          key={`cur-${idx}`}
                          className={`px-2 rounded-xs whitespace-pre-wrap ${
                            isAdded
                              ? "bg-emerald-950/60 text-emerald-300"
                              : "text-slate-400"
                          }`}
                        >
                          {isAdded ? "+ " : "  "}
                          {l}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()
          ) : currentFiles ? (
            <div
              className={
                visualEditMode && viewMode === "preview"
                  ? "flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch"
                  : "flex-1 min-h-0 flex flex-col"
              }
            >
              <div
                className={
                  visualEditMode && viewMode === "preview"
                    ? "xl:col-span-8 h-full min-h-0 flex flex-col gap-2"
                    : "flex-1 min-h-0 flex flex-col gap-2"
                }
              >
                {viewMode === "preview" &&
                  domAudit &&
                  (domAudit.hasHorizontalOverflow ||
                    domAudit.brokenImages > 0 ||
                    domAudit.unlabeledIconButtons > 0) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 shrink-0">
                      <span className="font-medium">
                        Visual Self-QA:{" "}
                        {[
                          domAudit.hasHorizontalOverflow
                            ? `overflow (${domAudit.scrollWidth}px > ${domAudit.viewportWidth}px)`
                            : null,
                          domAudit.brokenImages > 0
                            ? `${domAudit.brokenImages} broken image(s)`
                            : null,
                          domAudit.unlabeledIconButtons > 0
                            ? `${domAudit.unlabeledIconButtons} unlabeled icon button(s)`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          if (isGenerating) return;
                          const issues: string[] = [];
                          if (domAudit.hasHorizontalOverflow)
                            issues.push(
                              `horizontal overflow (${domAudit.scrollWidth}px > ${domAudit.viewportWidth}px)`
                            );
                          if (domAudit.brokenImages > 0)
                            issues.push(`${domAudit.brokenImages} broken image(s)`);
                          if (domAudit.unlabeledIconButtons > 0)
                            issues.push(
                              `${domAudit.unlabeledIconButtons} unlabeled icon button(s)`
                            );
                          void sendPrompt(
                            `Auto-polish ONLY these live rendered DOM issues without removing features: ${issues.join(", ")}. Ensure zero horizontal overflow at 390px mobile, wrap wide tables in overflow-x-auto, use real IMAGE_SEARCH("2-4 words") photos, and add aria-label on icon buttons.`
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Wrench className="w-3 h-3" /> Auto-Polish
                      </button>
                    </div>
                  )}
                <LiveAppPreview
                  files={currentFiles}
                  viewMode={viewMode === "code" ? "code" : "preview"}
                  viewport={viewport}
                  themeConfig={themeConfig}
                  creativeFx={creativeFx}
                  isFullscreen={isFullscreen}
                  uploadedMedia={uploadedMedia}
                  isAutoRetrying={isAutoRetrying || (Boolean(sandboxError) && autoFixAttemptsRef.current < 3)}
                  visualEditMode={visualEditMode && viewMode === "preview"}
                  supabaseConfig={
                    (keys as Record<string, string | undefined>).supabaseUrl?.trim() &&
                    (keys as Record<string, string | undefined>).supabaseAnonKey?.trim()
                      ? {
                          url: (keys as Record<string, string | undefined>).supabaseUrl!.trim(),
                          anonKey: (keys as Record<string, string | undefined>).supabaseAnonKey!.trim(),
                        }
                      : null
                  }
                  onErrorChange={(err) => {
                    if (err === "Script error." || err === "Unknown script error") {
                      setSandboxError(null);
                    } else {
                      setSandboxError(err);
                    }
                  }}
                  onDomAudit={setDomAudit}
                  onBrowserTestReport={(rep) => {
                    setBrowserTestReport(rep);
                    setIsRunningBrowserTest(false);
                  }}
                  onSelectVisualElement={setSelectedVisualElement}
                  onSectionsChange={setPageSections}
                  onElementDragged={handleElementDragged}
                  onInlineTextEdited={(obId, text, originalText) => {
                    setVisualPatches((prev) => ({
                      ...prev,
                      [obId]: {
                        ...prev[obId],
                        obId,
                        text,
                        originalText: prev[obId]?.originalText || originalText,
                      },
                    }));
                    setSelectedVisualElement((prev) =>
                      prev && prev.obId === obId ? { ...prev, text } : prev
                    );
                  }}
                  onRegisterVisualBridge={(fn) => {
                    visualBridgeRef.current = fn;
                  }}
                />
              </div>
              {visualEditMode && viewMode === "preview" && (
                <div className="xl:col-span-4">
                  <VisualEditorPanel
                    selectedElement={selectedVisualElement}
                    sections={pageSections}
                    pendingPatchCount={
                      Object.keys(visualPatches).length +
                      sectionActionsLog.length
                    }
                    uploadedMedia={uploadedMedia}
                    onPatchElement={handlePatchVisualElement}
                    onMoveElement={handleMoveVisualElement}
                    onSectionAction={handleSectionAction}
                    onSaveToSource={handleSaveVisualEditsToCode}
                    isSaving={isSavingVisual}
                    onDiscard={handleDiscardVisualEdits}
                    onClose={() => setVisualEditMode(false)}
                    isGenerating={isGenerating}
                    onRedesignSection={(sectionLabel, instruction) => {
                      setVisualEditMode(false);
                      void sendPrompt(
                        `Redesign ONLY the "${sectionLabel}" section as requested: ${instruction}. Keep all other sections, navbar, footer, and active theme untouched.`
                      );
                    }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white flex-1 min-h-[420px] flex flex-col items-center justify-center p-8 text-center shadow-xs">
              {/* Animated Ambient Background & Grid */}
              <div
                aria-hidden="true"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div
                className="pointer-events-none absolute -top-20 -left-20 w-[440px] h-[440px] rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(59,130,246,0.20) 0%, rgba(99,102,241,0.12) 45%, transparent 72%)",
                }}
              />
              <div
                className="pointer-events-none absolute -bottom-20 -right-20 w-[440px] h-[440px] rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(217,70,239,0.18) 0%, rgba(251,191,36,0.12) 45%, transparent 72%)",
                }}
              />
              <div
                className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 w-[360px] h-[360px] rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(52,211,153,0.16) 0%, rgba(56,189,248,0.10) 45%, transparent 72%)",
                }}
              />

              {/* Polished Minimal Step Feed / Empty Preview Stage (GPU-free) */}
              {isGenerating && generatingProjectId === activeProjectId ? (
                <div className="relative z-10 max-w-lg w-full text-left rounded-2xl border border-slate-200/80 bg-white/85 px-6 py-5 shadow-xs space-y-4">
                  {(() => {
                    const stepLabels = [
                      "Designing architecture & bespoke palette",
                      "Building modular multi-page components",
                      "Resolving curated topic photography",
                      "Running craft & quality gates",
                    ];
                    const activeIdx = Math.min(stepLabels.length - 1, buildStepIdx);
                    const hexes = streamArchitecturalPlan
                      ? Array.from(
                          new Set(streamArchitecturalPlan.match(/#[0-9a-fA-F]{6}\b/g) || [])
                        ).slice(0, 6)
                      : [];
                    return (
                      <>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                            Building Preview
                          </span>
                          {hexes.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              {hexes.map((h) => (
                                <span
                                  key={h}
                                  title={h}
                                  className="w-2.5 h-2.5 rounded-full border border-black/10"
                                  style={{ backgroundColor: h }}
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          {stepLabels.slice(0, activeIdx + 1).map((label, idx) => {
                            const isCurrent = idx === activeIdx;
                            return (
                              <div
                                key={label}
                                className={
                                  isCurrent
                                    ? "text-[14.5px] font-medium text-slate-900 leading-relaxed"
                                    : "text-[13.5px] text-slate-400 leading-relaxed"
                                }
                              >
                                {isCurrent && streamStatusText ? streamStatusText : label}
                              </div>
                            );
                          })}
                          <div className="text-[16px] tracking-[0.24em] text-slate-400 leading-none pt-0.5 select-none">
                            ...
                          </div>
                        </div>

                        {streamingFiles.length > 0 && (
                          <div className="pt-3 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                            {streamingFiles.map((sf) => (
                              <span
                                key={sf.path}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                                  sf.done
                                    ? "bg-emerald-50/90 border-emerald-200/80 text-emerald-700"
                                    : "bg-slate-50 border-slate-200/90 text-slate-700"
                                }`}
                              >
                                <span>{sf.done ? "✓" : "·"}</span>
                                <span>{sf.path}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="relative z-10 max-w-xl w-full space-y-5 text-center">
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                      Ready to Design &amp; Build
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
                      Describe your website on the left, pick a starter concept below, or choose a brand system from DESIGN.md.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                    {[
                      {
                        title: "Artisan Sourdough Bakery",
                        tag: "Editorial · Warm Ivory",
                        prompt: "Build an artisan sourdough bakery website with daily bake menu, fermentation craft story, and pre-order drawer.",
                      },
                      {
                        title: "Flagship Electric Sports Car",
                        tag: "Automotive · Telemetry HUD",
                        prompt: "Build a luxury electric sports car website with performance telemetry, aerodynamic compare slider, and test drive booking.",
                      },
                      {
                        title: "Architectural Furniture House",
                        tag: "Bento · Multi-Page",
                        prompt: "Build an architectural furniture design house website with catalog filters, materials library, and showroom appointments.",
                      },
                      {
                        title: "SaaS Revenue Analytics",
                        tag: "Dashboard · Live Data",
                        prompt: "Build a modern SaaS analytics platform with interactive KPI rings, bento features, pricing tiers, and customer table.",
                      },
                    ].map((starter) => (
                      <button
                        key={starter.title}
                        type="button"
                        onClick={() => void sendPrompt(starter.prompt)}
                        className="p-3.5 rounded-xl border border-slate-200/90 bg-white/90 hover:bg-slate-50 hover:border-indigo-300 transition text-left cursor-pointer space-y-1 shadow-2xs"
                      >
                        <div className="text-xs font-semibold text-slate-900">{starter.title}</div>
                        <div className="text-[10.5px] font-medium text-indigo-600">{starter.tag}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
      )}
        </div>
      </div>

      <SectionLibraryModal
        open={showSectionLibrary}
        onClose={() => setShowSectionLibrary(false)}
        hasProject={Boolean(currentFiles)}
        isGenerating={isGenerating}
        onInsertSection={(sectionPrompt) => {
          void sendPrompt(sectionPrompt);
        }}
        onAddImageAsset={(url, label) => {
          setUploadedMedia((prev) => [
            ...prev,
            {
              id: `stock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              key: label,
              kind: "image",
              dataUrl: url,
            },
          ]);
        }}
      />

      <PublishModal
        open={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        projectName={projectName || "orriv-site"}
        files={currentFiles}
        themeConfig={themeConfig}
        vercelToken={(keys as Record<string, string | undefined>).vercel || ""}
        githubToken={(keys as Record<string, string | undefined>).github || ""}
        onSaveTokens={({ vercel, github }) => {
          const next = {
            ...keys,
            ...(vercel !== undefined ? { vercel } : {}),
            ...(github !== undefined ? { github } : {}),
          };
          setKeys(next);
          void saveKeysToVault(next, rememberKeysEncrypted);
        }}
      />

      {/* Studio Engineering & Creative Suite Modal */}
      <StudioSuiteModal
        open={showSuiteModal}
        initialTab={suiteTab}
        versions={versions}
        activeVersionIdx={activeVersionIdx}
        currentFiles={currentFiles}
        themeConfig={themeConfig}
        creativeFx={creativeFx}
        domAudit={domAudit}
        seoConfig={seoConfig}
        pendingAiDiff={
          pendingAiDiff
            ? { summary: pendingAiDiff.summary, files: pendingAiDiff.files }
            : null
        }
        onChangeCreativeFx={setCreativeFx}
        onExportZip={handleExportZip}
        onChangeSeo={setSeoConfig}
        onApplyPendingAiDiff={() => {
          if (!pendingAiDiff) return;
          const merged = { ...(currentFiles || {}), ...pendingAiDiff.files };
          const nextVer: ProjectVersion = {
            id: `v-${Date.now()}`,
            label: `v${versions.length + 1}`,
            prompt: pendingAiDiff.promptText,
            files: merged,
            theme: pendingAiDiff.nextTheme,
            designBlueprint:
              pendingAiDiff.blueprint || currentVersion?.designBlueprint,
            createdAt: Date.now(),
          };
          const nextVers = [...versions, nextVer];
          setVersions(nextVers);
          setActiveVersionIdx(nextVers.length - 1);
          setThemeConfig(pendingAiDiff.nextTheme);
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content: pendingAiDiff.summary,
              filesChanged: Object.keys(pendingAiDiff.files),
              timestamp: Date.now(),
            },
          ]);
          setPendingAiDiff(null);
        }}
        onDiscardPendingAiDiff={() => setPendingAiDiff(null)}
        onUndoToVersion={(idx) => {
          if (idx >= 0 && versions[idx]) {
            setActiveVersionIdx(idx);
            if (versions[idx].theme) setThemeConfig(versions[idx].theme!);
          }
        }}
        onInjectFiles={(injected, summary) => {
          const merged = { ...(currentFiles || {}), ...injected };
          const nextVer: ProjectVersion = {
            id: `v-${Date.now()}`,
            label: `v${versions.length + 1}`,
            prompt: summary,
            files: merged,
            theme: themeConfig,
            designBlueprint: currentVersion?.designBlueprint,
            createdAt: Date.now(),
          };
          const nextVers = [...versions, nextVer];
          setVersions(nextVers);
          setActiveVersionIdx(nextVers.length - 1);
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content: summary,
              filesChanged: Object.keys(injected),
              timestamp: Date.now(),
            },
          ]);
        }}
        onApplyTheme={handleApplyTheme}
        onRunPrompt={(p) => {
          void sendPrompt(p);
        }}
        onClose={() => setShowSuiteModal(false)}
      />

      {/* Lovable-Style Template Preview Modal */}
      {previewingTemplate && (() => {
        const meta = getTemplateShowcaseMeta(previewingTemplate);
        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPreviewingTemplate(null)}
          >
            <div
              className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-950">
                    {meta.cleanTitle}
                  </h3>
                  <div className="text-xs text-slate-500 font-medium">
                    Orriv · {previewingTemplate.group} ·{" "}
                    {previewingTemplate.font.split("+")[0].replace(/'/g, "").trim()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => launchTemplateInstant(previewingTemplate)}
                    className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    Use template
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewingTemplate(null)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 2-Column Preview + Details */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Real Visual Hero Preview */}
                <div
                  className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 shadow-sm flex flex-col"
                  style={{ backgroundColor: meta.bg }}
                >
                  {/* Simulated Browser Site Header */}
                  <div className="bg-white/95 backdrop-blur px-5 py-3 flex items-center justify-between border-b border-slate-100">
                    <div className="hidden sm:flex items-center gap-4 text-[11px] font-medium text-slate-700">
                      {meta.navLinks.slice(0, 3).map((lnk) => (
                        <span key={lnk}>{lnk}</span>
                      ))}
                    </div>
                    <div
                      className="text-base font-bold tracking-tight text-slate-950"
                      style={{ fontFamily: meta.fontFamily }}
                    >
                      {meta.cleanTitle}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-700">
                      <span>Search</span>
                      <span
                        className="px-2.5 py-1 rounded-full text-white"
                        style={{ backgroundColor: meta.accent }}
                      >
                        Get Started
                      </span>
                    </div>
                  </div>

                  {/* Simulated Full-Bleed Hero Stage */}
                  <div className="relative h-72 sm:h-80 flex items-end p-6 text-white">
                    <img
                      src={meta.imageUrl}
                      alt={meta.cleanTitle}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.28) 45%, rgba(0,0,0,0.82) 100%)",
                      }}
                    />
                    <span className="absolute top-4 right-4 z-10 text-[10px] font-semibold px-2.5 py-1 rounded-md bg-slate-950/75 text-white border border-white/15">
                      Template preview
                    </span>
                    <div className="relative z-10 max-w-lg space-y-2">
                      <div className="text-[10px] uppercase tracking-widest font-semibold opacity-80">
                        {previewingTemplate.group} COLLECTION
                      </div>
                      <h4
                        className="text-2xl sm:text-3xl font-bold leading-tight"
                        style={{ fontFamily: meta.fontFamily }}
                      >
                        {meta.headline}
                      </h4>
                    </div>
                  </div>
                </div>

                {/* Right: Designed For & Key Highlights */}
                <div className="lg:col-span-4 space-y-5 text-xs">
                  <p className="text-slate-700 leading-relaxed font-medium">
                    Launch a production-ready{" "}
                    <span className="font-semibold text-slate-950">
                      {meta.cleanTitle}
                    </span>{" "}
                    experience with {previewingTemplate.palette} and{" "}
                    {previewingTemplate.font.split("+")[0].replace(/'/g, "").trim()}.
                  </p>

                  <div className="space-y-2">
                    <div className="font-bold text-slate-950">Designed for</div>
                    <ul className="space-y-1.5 text-slate-700">
                      {meta.designedFor.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className="font-bold text-slate-950">Key highlights</div>
                    <div className="flex flex-wrap gap-1.5">
                      {meta.highlights.map((hl) => (
                        <span
                          key={hl}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-[11px] font-medium text-slate-800"
                        >
                          {hl}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Project Name Popup Modal */}
      {pendingProjectStart && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const chosen = modalProjectNameInput.trim();
              const promptToRun = pendingProjectStart.prompt;
              const newProjId = `proj-${Date.now()}`;
              activeProjectIdRef.current = newProjId;
              setActiveProjectId(newProjId);
              handleResetProject(true);
              if (chosen) setProjectName(chosen);
              setPendingProjectStart(null);
              if (promptToRun) {
                void sendPrompt(promptToRun, undefined, undefined, chosen, newProjId);
              } else {
                setActiveScreen("builder");
              }
            }}
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Sparkles className="w-4 h-4 text-indigo-600" /> Name Your Project
              </div>
              <button
                type="button"
                onClick={() => setPendingProjectStart(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800">
                Project Name
              </label>
              <input
                type="text"
                autoFocus
                value={modalProjectNameInput}
                onChange={(e) => setModalProjectNameInput(e.target.value)}
                placeholder="e.g. sonara-audio"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <p className="text-[11px] text-slate-600">
                This name is saved to Recent Chats and automatically used as your exported <span className="font-mono">.zip</span> filename.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const promptToRun = pendingProjectStart.prompt;
                  const newProjId = `proj-${Date.now()}`;
                  activeProjectIdRef.current = newProjId;
                  setActiveProjectId(newProjId);
                  handleResetProject(true);
                  setPendingProjectStart(null);
                  if (promptToRun) {
                    void sendPrompt(promptToRun, undefined, undefined, undefined, newProjId);
                  } else {
                    setActiveScreen("builder");
                  }
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Skip
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Continue →
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Chat & Website Warning Modal */}
      {deleteConfirmProj && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-rose-200 rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-950">
                  Delete chat &amp; website?
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-slate-950">
                    &ldquo;{deleteConfirmProj.name}&rdquo;
                  </span>
                  ? This will permanently remove the chat history and its generated website from Orriv.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmProj(null)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = deleteConfirmProj.id;
                  const targetProj = savedProjects.find((p) => p.id === targetId);
                  const isActiveWebsite =
                    targetId === activeProjectId ||
                    Boolean(
                      targetProj?.versions?.[0]?.id &&
                        versions[0]?.id &&
                        targetProj.versions[0].id === versions[0].id
                    );
                  const next = savedProjects.filter((p) => p.id !== targetId);
                  setSavedProjects(next);
                  try {
                    localStorage.setItem(
                      "openbolt_projects_v1",
                      JSON.stringify(next)
                    );
                  } catch {}
                  if (isActiveWebsite) {
                    setActiveProjectId(`proj-${Date.now()}`);
                    handleResetProject();
                    setIsFullscreen(false);
                  }
                  setDeleteConfirmProj(null);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Provider & Key Settings Modal */}
      {showAiSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <KeyRound className="w-4 h-4 text-blue-600" /> AI Provider &amp; Preferences
              </div>
              <button
                type="button"
                onClick={() => setShowAiSettings(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {pendingBuildAfterKey && (
                <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                  Paste an API key (Gemini, OpenAI, Claude, Groq, OpenRouter) or Ollama URL first, then click <strong>Save &amp; Continue</strong> to build your site.
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  API Key or Ollama URL
                </label>
                <input
                  type="password"
                  value={keys[provider] || ""}
                  onChange={(e) => updateKey(e.target.value)}
                  placeholder="AIza... / sk-... / sk-ant-... / gsk_... / sk-or-... or http://localhost:11434"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Model ({activeProviderCfg.label})
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 cursor-pointer"
                >
                  {provider === "ollama" && ollamaModels.length > 0
                    ? ollamaModels.map((om) => (
                        <option key={om} value={om}>
                          {om} (Installed)
                        </option>
                      ))
                    : Array.from(
                        new Set([
                          ...activeProviderCfg.models.map((m) => m.id),
                          ...discoveredModels,
                        ])
                      ).map((id) => {
                        const preset = activeProviderCfg.models.find((m) => m.id === id);
                        return (
                          <option key={id} value={id}>
                            {preset ? `${preset.label} (${id})` : id}
                          </option>
                        );
                      })}
                  {!(provider === "ollama" && ollamaModels.length > 0
                    ? ollamaModels.includes(model)
                    : activeProviderCfg.models.some((m) => m.id === model) ||
                      discoveredModels.includes(model)) &&
                    model && <option value={model}>{model}</option>}
                </select>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Or type any custom model ID (e.g. opus, astra, fable, hydrogen...)"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-[11px] font-mono text-slate-700"
                />
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 divide-y divide-slate-200/70">
                <label className="flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Review AI code diff before applying edits</span>
                  <input
                    type="checkbox"
                    checked={reviewDiffBeforeApply}
                    onChange={(e) => setReviewDiffBeforeApply(e.target.checked)}
                    className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Remember encrypted key in browser</span>
                  <input
                    type="checkbox"
                    checked={rememberKeysEncrypted}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRememberKeysEncrypted(checked);
                      void saveKeysToVault(keys, checked);
                    }}
                    className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
                  />
                </label>
              </div>
              <div className="pt-1 space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  Stock Photography Keys · Optional
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="password"
                    value={(keys as Record<string, string | undefined>).unsplash || ""}
                    onChange={(e) => {
                      const next = { ...keys, unsplash: e.target.value };
                      setKeys(next);
                      void saveKeysToVault(next, rememberKeysEncrypted);
                    }}
                    placeholder="Unsplash Access Key"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-700"
                  />
                  <input
                    type="password"
                    value={(keys as Record<string, string | undefined>).pexels || ""}
                    onChange={(e) => {
                      const next = { ...keys, pexels: e.target.value };
                      setKeys(next);
                      void saveKeysToVault(next, rememberKeysEncrypted);
                    }}
                    placeholder="Pexels API Key"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-700"
                  />
                </div>
              </div>
              <div className="pt-1 space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  Supabase BYOK Backend (Real Auth &amp; Postgres) · Optional
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={(keys as Record<string, string | undefined>).supabaseUrl || ""}
                    onChange={(e) => {
                      const next = { ...keys, supabaseUrl: e.target.value };
                      setKeys(next);
                      void saveKeysToVault(next, rememberKeysEncrypted);
                    }}
                    placeholder="https://xyz.supabase.co"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-700"
                  />
                  <input
                    type="password"
                    value={(keys as Record<string, string | undefined>).supabaseAnonKey || ""}
                    onChange={(e) => {
                      const next = { ...keys, supabaseAnonKey: e.target.value };
                      setKeys(next);
                      void saveKeysToVault(next, rememberKeysEncrypted);
                    }}
                    placeholder="Supabase Anon Key"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-700"
                  />
                </div>
              </div>
            </div>
            {connTestMsg && (
              <div
                className={`px-3 py-2 rounded-xl text-xs border ${
                  connTestMsg.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {connTestMsg.text}
              </div>
            )}
            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  setConnTestMsg(null);
                  try {
                    if (provider === "ollama") {
                      const rawOllama = keys.ollama?.trim() || "";
                      const base = (
                        /^https?:\/\//i.test(rawOllama)
                          ? rawOllama
                          : /^(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawOllama)
                            ? `http://${rawOllama}`
                            : "http://localhost:11434"
                      ).replace(/\/$/, "");
                      const r = await fetch(`${base}/api/tags`);
                      if (!r.ok) throw new Error(`HTTP ${r.status}`);
                      const j = (await r.json()) as { models?: { name: string }[] };
                      const pulled = (j.models || []).map((m) => m.name);
                      setOllamaModels(pulled);
                      const best = pickBestOllamaModel(pulled);
                      if (best) setModel(best);
                      setConnTestMsg({
                        ok: true,
                        text: best
                          ? `Detected OLLAMA · Ready with ${best} (${pulled.length} installed)`
                          : "Ollama connected (no models pulled yet).",
                      });
                    } else {
                      const headers: Record<string, string> = { "Content-Type": "application/json" };
                      if (keys[provider]?.trim()) headers["x-api-key"] = keys[provider]!.trim();
                      const r = await fetch("/api/chat", {
                        method: "POST",
                        headers,
                        body: JSON.stringify({ testConnection: true, provider: "auto" }),
                      });
                      const j = await r.json();
                      if (j.ok && j.provider) {
                        const usedKey = keys[provider]?.trim() || "";
                        setProvider(j.provider);
                        if (usedKey) {
                          setKeys((prev) => ({ ...prev, [j.provider]: usedKey }));
                        }
                      }
                      if (j.ok && Array.isArray(j.models)) {
                        setDiscoveredModels(j.models);
                      }
                      if (j.ok && j.model) setModel(j.model);
                      setConnTestMsg({
                        ok: Boolean(j.ok),
                        text: j.message || j.error || `HTTP ${r.status}`,
                      });
                    }
                  } catch (err) {
                    setConnTestMsg({
                      ok: false,
                      text: err instanceof Error ? err.message : "Connection failed",
                    });
                  }
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
              >
                Test Connection
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAiSettings(false);
                  if (
                    pendingBuildAfterKey &&
                    (provider === "ollama" || Boolean(keys[provider]?.trim()))
                  ) {
                    const queued = pendingBuildAfterKey;
                    setPendingBuildAfterKey(null);
                    setModalProjectNameInput(projectName);
                    setPendingProjectStart({ prompt: queued });
                  }
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                {pendingBuildAfterKey ? "Save & Continue →" : "Done"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DESIGN.md Selector & Custom Paste Modal (awesome-design-md) */}
      {showDesignMdModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    DESIGN.md System Library
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pick a curated brand DESIGN.md or paste your own from VoltAgent/awesome-design-md
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDesignMdModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDesignMdId("auto");
                    setSelectedDesignMdLabel("Auto");
                    setShowDesignMdModal(false);
                  }}
                  className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold cursor-pointer transition ${
                    selectedDesignMdId === "auto"
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                  }`}
                >
                  Auto (AI Creates /DESIGN.md)
                </button>
                <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-sm">
                  <input
                    type="text"
                    value={designMdSearch}
                    onChange={(e) => setDesignMdSearch(e.target.value)}
                    placeholder={`Search ${designMdCatalog.length || 134}+ brand DESIGN.md systems...`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Upload .md File</span>
                  <input
                    type="file"
                    accept=".md,.txt,text/markdown,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === "string") {
                          setCustomDesignMd(reader.result);
                          setSelectedDesignMdId("custom");
                          setSelectedDesignMdLabel("Custom");
                        }
                      };
                      reader.readAsText(file);
                    }}
                  />
                </label>
              </div>

              {designMdCatalog.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                      Live VoltAgent/awesome-design-md Catalog ({designMdCatalog.length} Brands)
                    </span>
                    {loadingDesignMdSlug && (
                      <span className="text-[11px] text-slate-500">
                        Loading {loadingDesignMdSlug}/DESIGN.md...
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2 rounded-xl border border-slate-200 bg-slate-50/70">
                    {designMdCatalog
                      .filter((b) => {
                        const q = designMdSearch.trim().toLowerCase();
                        return !q || b.slug.includes(q) || b.name.toLowerCase().includes(q);
                      })
                      .map((b) => {
                        const active = selectedDesignMdId === `gh:${b.slug}`;
                        return (
                          <button
                            key={b.slug}
                            type="button"
                            disabled={loadingDesignMdSlug !== null}
                            onClick={() => void handleSelectRemoteDesignMd(b.slug, b.name)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition ${
                              active
                                ? "bg-indigo-600 border-indigo-600 text-white"
                                : "bg-white hover:bg-indigo-50 border-slate-200 text-slate-800"
                            }`}
                          >
                            {loadingDesignMdSlug === b.slug ? "..." : b.name}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Instant Built-In Presets
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {DESIGN_MD_PRESETS.filter((preset) => {
                    const q = designMdSearch.trim().toLowerCase();
                    return (
                      !q ||
                      preset.name.toLowerCase().includes(q) ||
                      preset.category.toLowerCase().includes(q) ||
                      preset.tagline.toLowerCase().includes(q)
                    );
                  }).map((preset) => {
                    const active = selectedDesignMdId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          applyDesignMdChoice(preset.id, preset.name, preset.markdown);
                        }}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer space-y-1.5 ${
                          active
                            ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {preset.name}
                          </span>
                          <span className="flex -space-x-1 shrink-0">
                            {preset.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-3 h-3 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </div>
                        <div className="text-[10px] font-medium text-indigo-700">
                          {preset.category} · {preset.mode}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                          {preset.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Or Paste Custom DESIGN.md
                  </span>
                  {selectedDesignMdId === "custom" && (
                    <span className="text-[10.5px] font-semibold text-indigo-700">
                      Active Custom Spec
                    </span>
                  )}
                </div>
                <textarea
                  rows={5}
                  value={customDesignMd}
                  onChange={(e) => setCustomDesignMd(e.target.value)}
                  placeholder="# DESIGN.md&#10;Paste any DESIGN.md from VoltAgent/awesome-design-md..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={!customDesignMd.trim()}
                    onClick={() => {
                      applyDesignMdChoice("custom", "Custom", customDesignMd.trim());
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                  >
                    Use Custom DESIGN.md
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Live Color Studio Modal (Post-Generation) */}
      {showColorModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-5xl">
            <ColorStudio
              theme={themeConfig}
              onApplyTheme={(t) => {
                handleApplyTheme(t);
                setShowColorModal(false);
              }}
              onApplyAndUpgrade={(t) => {
                handleApplyTheme(t);
                setShowColorModal(false);
                if (
                  currentFiles &&
                  !isGenerating &&
                  !t.isAuto &&
                  (provider === "ollama" || Boolean(keys[provider]?.trim()))
                ) {
                  void sendPrompt(
                    `Apply and upgrade my newly selected Color Studio palette ("${t.name}", ${t.mode} mode: primary ${t.tokens.primary}, bg ${t.tokens.bg}, surface ${t.tokens.surface}, accent ${t.tokens.accent}, text ${t.tokens.text}) across the entire website—replacing any hardcoded color classes, gradients, or Three.js 3D scene colors with semantic CSS variables (bg-[var(--bg)], bg-[var(--surface)], text-[var(--text)], bg-[var(--primary)], text-[var(--primary-fg)], border-[var(--border)]) while upgrading contrast and preserving layout & features.`,
                    t
                  );
                }
              }}
              onAutoPick={() => {
                if (currentFiles && !isGenerating) {
                  sendPrompt(
                    "Auto-select a fresh, category-authentic color palette and mode (light or dark) tailored to this website's industry—different from the current one—and output <theme>{\"mode\":\"light\"|\"dark\",\"name\":\"...\",\"tokens\":{...}}</theme> along with updating any hardcoded colors to CSS variables."
                  );
                }
              }}
              savedPalettes={savedPalettes}
              onSavePalette={handleSavePalette}
              onClose={() => setShowColorModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
