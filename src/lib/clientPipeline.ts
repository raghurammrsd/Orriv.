"use client";

import { transform } from "sucrase";
import type {
  AestheticId,
  ButtonStyleId,
  GeneratedFiles,
  LlmProvider,
  SitePlanBrief,
  ThemeConfig,
} from "./types";
import type { DeviceTarget } from "./blueprints";
import {
  buildArchitecturalPlannerPrompt,
  buildSystemPrompt,
  KIT_PATHS,
  parseLlmResponse,
  validateAndPatchArchitecturalPlan,
  type LlmResponse,
} from "./prompts";
import {
  selectModelsForProviderTask,
  shouldUseCompactContext,
  type DyadTaskTier,
} from "./dyadEngine";
import { generateDesignBlueprint } from "./designIntelligence";
import {
  deriveImageMoodProfile,
  resolveImageSearchCallsInFiles,
  resolveTopicImages,
} from "./imageResolver";
import { extractImageDesignDNA } from "./imageProcessor";

const yieldToMain = () => new Promise<void>((r) => setTimeout(r, 0));

function detectClientProvider(rawKey: string): LlmProvider {
  const k = rawKey.trim();
  if (k.startsWith("AIza")) return "gemini";
  if (k.startsWith("gsk_")) return "groq";
  if (k.startsWith("sk-or-")) return "openrouter";
  if (k.startsWith("sk-ant-")) return "anthropic";
  if (k.startsWith("sk-")) return "openai";
  return "gemini";
}

function healFilesClient(files: GeneratedFiles): GeneratedFiles {
  const healed: GeneratedFiles = {};
  const hooks = ["useState", "useEffect", "useRef", "useMemo", "useCallback"];
  for (const [rawPath, content] of Object.entries(files)) {
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    let source = content;
    if (/\.(tsx|jsx)$/.test(path)) {
      const missingHooks = hooks.filter(
        (h) =>
          new RegExp(`\\b${h}\\s*\\(`).test(source) &&
          !new RegExp(`import\\s+[^;]*\\b${h}\\b`).test(source)
      );
      if (missingHooks.length > 0 && !/import\s+.*from\s+["']react["']/.test(source)) {
        source = `import React, { ${missingHooks.join(", ")} } from "react";\n${source}`;
      }
      source = source
        .replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"')
        .replace(/\b(bg-white\b[^"\n>]*?)\btext-zinc-(?:300|400)\b/g, "$1text-[var(--muted)]")
        .replace(/\b(bg-zinc-950\b[^"\n>]*?)\btext-zinc-(?:600|700)\b/g, "$1text-[var(--muted)]");
    }
    healed[path] = source;
  }
  return healed;
}

function findFirstCompileErrorClient(
  files: GeneratedFiles
): { path: string; message: string; snippet: string } | null {
  const keys = Object.keys(files);
  if (keys.length > 0 && !keys.some((k) => /^\/?(?:App|app\/page)\.(?:tsx?|jsx?)$/i.test(k))) {
    return {
      path: "/App.tsx",
      message: "Missing required entry file /App.tsx (export default function App()).",
      snippet: "",
    };
  }
  for (const [rawPath, source] of Object.entries(files)) {
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    if (KIT_PATHS.has(path) || !/\.(tsx?|jsx?)$/.test(path)) continue;
    try {
      transform(source, {
        transforms: ["typescript", "jsx", "imports"],
        jsxRuntime: "classic",
        filePath: path,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const snippet = source.split("\n").slice(0, 25).join("\n");
      return { path, message: `${path}: ${msg}`, snippet };
    }
  }
  return null;
}

async function callProviderDirect(opts: {
  provider: LlmProvider;
  apiKey: string;
  model: string;
  prompt: string;
  temperature: number;
  maxTokens?: number;
  referenceImageDataUrl?: string | null;
  onChunk?: (accumulatedText: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const { provider, apiKey, model, prompt, temperature, maxTokens, referenceImageDataUrl, onChunk, signal } =
    opts;
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");

  if (provider === "gemini") {
    const refMatch = referenceImageDataUrl?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const parts: Record<string, unknown>[] = [];
    if (refMatch) {
      parts.push({ inlineData: { mimeType: refMatch[1], data: refMatch[2] } });
    }
    parts.push({ text: prompt });
    const bodyPayload = {
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature,
        ...(maxTokens ? { maxOutputTokens: maxTokens } : {}),
      },
    };

    if (onChunk) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
        signal: signal
          ? typeof AbortSignal !== "undefined" && "any" in AbortSignal
            ? AbortSignal.any([signal, AbortSignal.timeout(300000)])
            : signal
          : AbortSignal.timeout(300000),
      });
      if (!r.ok || !r.body) {
        const errJson = (await r.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(errJson?.error?.message || `Gemini HTTP ${r.status}`);
      }
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let rawText = "";
      let lastEmit = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() || "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          try {
            const j = JSON.parse(line.slice(5).trim()) as {
              candidates?: { content?: { parts?: { text?: string }[] } }[];
            };
            const piece = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
            if (piece) rawText += piece;
          } catch {
            // ignore partial SSE event
          }
        }
        const now = performance.now();
        if (now - lastEmit >= 250) {
          lastEmit = now;
          onChunk(rawText);
        }
      }
      if (buf.trim().startsWith("data:")) {
        try {
          const j = JSON.parse(buf.trim().slice(5).trim()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const piece = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
          if (piece) rawText += piece;
        } catch {
          // ignore
        }
      }
      onChunk(rawText);
      if (rawText.trim()) return rawText;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyPayload),
      signal: signal
        ? typeof AbortSignal !== "undefined" && "any" in AbortSignal
          ? AbortSignal.any([signal, AbortSignal.timeout(45000)])
          : signal
        : AbortSignal.timeout(45000),
    });
    const j = (await r.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      error?: { message?: string };
    };
    if (!r.ok) {
      throw new Error(j?.error?.message || `Gemini HTTP ${r.status}`);
    }
    return j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  }

  if (provider === "openai" || provider === "groq" || provider === "openrouter") {
    const endpoint =
      provider === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : provider === "openrouter"
          ? "https://openrouter.ai/api/v1/chat/completions"
          : "https://api.openai.com/v1/chat/completions";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = typeof window !== "undefined" ? window.location.origin : "https://orriv.msriraghuram.workers.dev";
      headers["X-Title"] = "Orriv";
    }
    const content = referenceImageDataUrl
      ? [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: referenceImageDataUrl } },
        ]
      : prompt;
    const useStream = Boolean(onChunk);
    const r = await fetch(endpoint, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        model,
        temperature,
        ...(maxTokens ? { max_tokens: maxTokens } : {}),
        stream: useStream,
        messages: [{ role: "user", content }],
      }),
    });
    if (!r.ok) {
      const errJson = (await r.json().catch(() => ({}))) as { error?: { message?: string } };
      throw new Error(errJson?.error?.message || `${provider} HTTP ${r.status}`);
    }
    if (useStream && r.body) {
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let rawText = "";
      let lastEmit = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:") || line === "data: [DONE]") continue;
          try {
            const j = JSON.parse(line.slice(5).trim()) as {
              choices?: { delta?: { content?: string } }[];
            };
            const piece = j.choices?.[0]?.delta?.content || "";
            if (piece) rawText += piece;
          } catch {
            // ignore
          }
        }
        const now = performance.now();
        if (now - lastEmit >= 250) {
          lastEmit = now;
          onChunk?.(rawText);
        }
      }
      onChunk?.(rawText);
      return rawText;
    }
    const j = (await r.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return j.choices?.[0]?.message?.content || "";
  }

  if (provider === "anthropic") {
    const refMatch = referenceImageDataUrl?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const content = refMatch
      ? [
          { type: "image", source: { type: "base64", media_type: refMatch[1], data: refMatch[2] } },
          { type: "text", text: prompt },
        ]
      : prompt;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens || 8192,
        temperature,
        messages: [{ role: "user", content }],
      }),
    });
    const j = (await r.json()) as {
      content?: { type: string; text?: string }[];
      error?: { message?: string };
    };
    if (!r.ok) {
      throw new Error(j?.error?.message || `Anthropic HTTP ${r.status}`);
    }
    return j.content?.find((c) => c.type === "text")?.text || "";
  }

  throw new Error(`Unsupported direct browser provider: ${provider}`);
}

export interface ClientPipelineParams {
  apiKey: string;
  provider?: LlmProvider | "auto";
  model?: string | null;
  aesthetic?: AestheticId;
  buttonStyle?: ButtonStyleId;
  blueprintId?: string | null;
  deviceTarget?: DeviceTarget;
  mediaAssets?: { key: string; kind: "image" | "video" }[];
  themeConfig?: ThemeConfig | null;
  sitePlan?: SitePlanBrief | null;
  referenceImageDataUrl?: string | null;
  videoKeyframes?: string[];
  prompt: string;
  currentFiles: GeneratedFiles | null;
  conversationHistory?: { role: "user" | "assistant"; content: string }[];
  unsplashKey?: string;
  pexelsKey?: string;
  onStatus: (msg: string) => void;
  onPlan?: (plan: string) => void;
  onStreamProgress?: (accumulatedRaw: string) => void;
  signal?: AbortSignal;
  designMd?: string | null;
  supabaseConfig?: { url: string; anonKey: string } | null;
}

export async function runClientDirectPipeline(
  params: ClientPipelineParams
): Promise<
  LlmResponse & {
    usedProvider: LlmProvider;
    usedModel: string;
    architecturalPlan?: string;
  }
> {
  const key = params.apiKey.trim();
  const rawProvider: LlmProvider =
    !params.provider || params.provider === "auto"
      ? detectClientProvider(key)
      : params.provider;
  if (rawProvider === "ollama") {
    throw new Error("Ollama runs via local endpoint, not browser-direct pipeline.");
  }
  const provider = rawProvider;
  const isInitial = !params.currentFiles || Object.keys(params.currentFiles).length === 0;
  const useCompact = shouldUseCompactContext(provider, params.model);
  const rawTrimmedPrompt = params.prompt.trim();
  const isShortNudge =
    rawTrimmedPrompt.length <= 28 &&
    /^(continue|go on|keep going|finish|proceed|try again|retry|bro\b|why\b|do it|build it)/i.test(
      rawTrimmedPrompt
    );
  const lastSubstantiveUserMsg =
    isInitial && isShortNudge && params.conversationHistory?.length
      ? [...params.conversationHistory]
          .reverse()
          .find((m) => m.role === "user" && m.content.trim().length > 28)?.content
      : undefined;
  const trimmedPrompt = lastSubstantiveUserMsg
    ? `${lastSubstantiveUserMsg.trim()} (Follow-up: ${rawTrimmedPrompt})`
    : rawTrimmedPrompt;
  const hasRefImage = Boolean(params.referenceImageDataUrl?.startsWith("data:image/"));
  const wantsExactReplication =
    hasRefImage &&
    /\b(same|exact|similar|replicate|clone|copy|match|like this|look like|this design|this ui|follow this|in image|from image|pasted|attached|reference|ss|screenshot)\b/i.test(
      trimmedPrompt
    ) &&
    !/\b(change only|swap photo|replace image|use this photo|as hero image)\b/i.test(
      trimmedPrompt
    );
  const referenceImageIntent = hasRefImage
    ? wantsExactReplication
      ? "exact-replication"
      : "selective-edit"
    : null;

  let imageDnaSummary = "";
  if (hasRefImage && params.referenceImageDataUrl) {
    params.onStatus("Analyzing reference screenshot colors & layout...");
    const dna = await extractImageDesignDNA(params.referenceImageDataUrl);
    if (dna?.summary) imageDnaSummary = dna.summary;
  }

  const initialMood = deriveImageMoodProfile({
    aesthetic: params.aesthetic || "auto",
    themeMode: params.themeConfig?.mode,
    prompt: trimmedPrompt,
  });

  // 1. Pre-fetch topic images + Stage 1 Architectural Plan in parallel where possible
  const dynamicImagesPromise = isInitial
    ? resolveTopicImages(trimmedPrompt, 4, {
        unsplashKey: params.unsplashKey,
        pexelsKey: params.pexelsKey,
        mood: initialMood,
      }).catch(() => [])
    : Promise.resolve<string[]>([]);

  let architecturalPlan = "";
  const isTrivialChat =
    trimmedPrompt.length < 12 &&
    /^(hi|hello|hey|yo|sup|thanks|thank you|ok|okay|yes|no|test)\b/i.test(trimmedPrompt);

  if (isInitial && !hasRefImage && !isTrivialChat) {
    params.onStatus("Orriv Architect: Planning brand, pages & motion choreography...");
    const plannerPrompt = buildArchitecturalPlannerPrompt({
      userPrompt: trimmedPrompt,
      compactMode: useCompact,
      aesthetic: params.aesthetic || "auto",
      buttonStyle: params.buttonStyle || "auto",
      deviceTarget: params.deviceTarget || "desktop",
      mediaAssets: params.mediaAssets || [],
      themeConfig: params.themeConfig || null,
      sitePlan: params.sitePlan || null,
      conversationHistory: params.conversationHistory,
      designMd: params.designMd || null,
    });
    const planModels = selectModelsForProviderTask(provider, "architect-plan", params.model);
    for (const m of planModels.slice(0, 2)) {
      if (params.signal?.aborted) throw new DOMException("Aborted", "AbortError");
      try {
        const rawPlan = await callProviderDirect({
          provider,
          apiKey: key,
          model: m,
          prompt: plannerPrompt,
          temperature: 0.7,
          signal: params.signal,
          maxTokens: 2048,
        });
        if (rawPlan.trim()) {
          architecturalPlan = validateAndPatchArchitecturalPlan(rawPlan, {
            themeConfig: params.themeConfig || null,
            sitePlan: params.sitePlan || null,
          });
          break;
        }
      } catch {
        continue;
      }
    }
    if (architecturalPlan) {
      params.onPlan?.(architecturalPlan);
      params.onStatus("Pre-Code UI/UX Gate: Validating routes, contrast & motion...");
      await yieldToMain();
    }
  }

  const dynamicImageUrls = await dynamicImagesPromise;
  params.onStatus(
    architecturalPlan
      ? "Orriv Builder: Executing architectural plan..."
      : "Planning architecture & resolving media..."
  );

  const designBlueprint = isInitial
    ? generateDesignBlueprint(
        trimmedPrompt,
        params.themeConfig,
        params.deviceTarget || "desktop"
      )
    : undefined;
  const keyframes = (params.videoKeyframes || [])
    .filter((k) => k.startsWith("data:image/"))
    .slice(0, 4);

  const fullPrompt = buildSystemPrompt(
    params.currentFiles,
    imageDnaSummary ? `${trimmedPrompt}\n\n${imageDnaSummary}` : trimmedPrompt,
    useCompact,
    params.aesthetic || "auto",
    params.buttonStyle || "auto",
    params.blueprintId,
    params.deviceTarget || "desktop",
    params.mediaAssets || [],
    params.themeConfig,
    params.sitePlan,
    referenceImageIntent,
    dynamicImageUrls,
    keyframes.length > 0,
    null,
    architecturalPlan || null,
    params.conversationHistory,
    params.designMd || null,
    params.supabaseConfig || null
  );

  const isAutoFix = /^Fix ONLY this/i.test(trimmedPrompt);
  const taskTier: DyadTaskTier = isAutoFix
    ? "auto-fix"
    : referenceImageIntent === "exact-replication"
      ? "exact-replication"
      : isInitial
        ? "initial-build"
        : "turbo-edit";
  const temperature =
    referenceImageIntent === "exact-replication" ? 0.2 : isInitial ? 0.95 : 0.4;

  const buildModels = selectModelsForProviderTask(provider, taskTier, params.model);
  let usedModel = buildModels[0] || "auto";
  let parsed: LlmResponse | null = null;
  let lastErr: unknown;

  for (const m of buildModels) {
    if (params.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    try {
      usedModel = m;
      const rawBuildText = await callProviderDirect({
        provider,
        apiKey: key,
        model: m,
        prompt: fullPrompt,
        temperature,
        referenceImageDataUrl: params.referenceImageDataUrl,
        onChunk: params.onStreamProgress,
        signal: params.signal,
      });
      if (!rawBuildText.trim()) continue;
      try {
        parsed = parseLlmResponse(rawBuildText, params.currentFiles);
        break;
      } catch (parseErr) {
        const pm = parseErr instanceof Error ? parseErr.message : String(parseErr);
        if (/did not include any <file>|files object/i.test(pm)) {
          // Model stopped at <plan> or had an unmatched <search-replace> — nudge once for complete <file> blocks
          const nudgeRaw = await callProviderDirect({
            provider,
            apiKey: key,
            model: m,
            prompt: `${fullPrompt}\n\nIMPORTANT: Your previous attempt did not produce valid <file> blocks (or <search-replace> did not match verbatim). Output <summary> and complete <file path="/App.tsx"> (keeping existing brand & untouched sections intact) NOW.`,
            temperature: 0.35,
            referenceImageDataUrl: params.referenceImageDataUrl,
            onChunk: params.onStreamProgress,
          });
          if (nudgeRaw.trim()) {
            parsed = parseLlmResponse(nudgeRaw, params.currentFiles);
            break;
          }
        }
        throw parseErr;
      }
    } catch (err) {
      if (params.signal?.aborted || (err as { name?: string })?.name === "AbortError") {
        throw err;
      }
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (/404|not found|unsupported/i.test(msg)) continue;
      if (/429|500|502|503|504|524|UNAVAILABLE|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|timed out/i.test(msg)) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      throw err;
    }
  }

  if (!parsed) {
    const rawMsg = lastErr instanceof Error ? lastErr.message : String(lastErr || "");
    if (/\b(402|429)\b|insufficient_quota|exceeded.*quota|credit.*low|RESOURCE_EXHAUSTED|billing/i.test(rawMsg)) {
      throw new Error(
        `Your ${provider.toUpperCase()} API key is out of credits or reached its quota limit. Please top up billing, switch provider/model, or paste another API key in AI Settings.`
      );
    }
    throw lastErr instanceof Error ? lastErr : new Error("Model returned empty response.");
  }

  if (parsed.isChatOnly) {
    return {
      ...parsed,
      designBlueprint,
      usedProvider: provider,
      usedModel,
      architecturalPlan: architecturalPlan || undefined,
    };
  }

  params.onStatus("Validating TypeScript & live preview...");
  await yieldToMain();

  let files = healFilesClient(parsed.files);
  for (let fixPass = 0; fixPass < 2; fixPass++) {
    const fullProject = { ...(params.currentFiles || {}), ...files };
    const compileErr = findFirstCompileErrorClient(fullProject);
    if (!compileErr) break;
    params.onStatus(`Auto-repairing ${compileErr.path}...`);
    await yieldToMain();
    try {
      const repairPrompt = buildSystemPrompt(
        fullProject,
        `Fix ONLY this exact TypeScript/JSX compile error without removing any features: ${compileErr.message}\n\nTop of ${compileErr.path}:\n\`\`\`tsx\n${compileErr.snippet}\n\`\`\`\nReturn the complete fixed <file path="${compileErr.path}"> with valid TypeScript/JSX syntax and balanced tags.`,
        useCompact,
        params.aesthetic || "auto",
        params.buttonStyle || "auto",
        params.blueprintId,
        params.deviceTarget || "desktop",
        params.mediaAssets || [],
        params.themeConfig
      );
      const repairRaw = await callProviderDirect({
        provider,
        apiKey: key,
        model: usedModel,
        prompt: repairPrompt,
        temperature: 0.2,
        onChunk: () => {},
      });
      const repairParsed = parseLlmResponse(repairRaw, fullProject);
      files = healFilesClient({ ...files, ...repairParsed.files });
    } catch {
      break;
    }
  }

  // Post-Code UI/UX & Motion Gate (lightweight client check)
  if (isInitial) {
    const appCode = files["/App.tsx"] || "";
    const combined = Object.values(files).join("\n");
    const appLines = appCode.split("\n").length;
    const usesGenericHero = /<HeroSplit\b|<HeroCentered\b|<Hero3DParallax\b/i.test(appCode);
    const missingMotion =
      !/<Reveal\b|<ScrollProgressBar\b|<ParallaxSection\b|<StaggerGrid\b|<HorizontalStoryTrack\b|anime\(/i.test(
        combined
      );
    const navMatch = appCode.match(/links\s*=\s*\{\[([\s\S]*?)\]\}/);
    const customNavItems =
      appCode.match(/<(?:a|button)\b[^>]*>[^<]{1,24}<\/(?:a|button)>/gi)?.length || 0;
    const hasManyNav =
      (navMatch?.[1]?.match(/label\s*:/g)?.length || 0) >= 3 || customNavItems >= 3;
    const hasConditionalPages =
      (combined.match(/(?:activePage|currentPage|activeView|route|page)\s*===/g)?.length || 0) >= 2 ||
      /switch\s*\(\s*(?:activePage|currentPage|activeView|route|page)\s*\)/i.test(combined);
    const hasStubPages =
      /\b(coming soon|under construction|page content goes here|placeholder page)\b/i.test(
        combined
      );
    const missingRoutes = (hasManyNav && !hasConditionalPages) || hasStubPages;
    const usesEditorialOrBento =
      /EditorialSplitHero|BentoGrid|InteractiveIndexRows|CaseStudyShowcase|HorizontalStoryTrack|ShaderImagePlane|CompareSlider|Product3DStage/.test(
        combined
      );
    const missingDisplayFont = !/fontFamily\s*:/i.test(combined);
    const hasAiCliches =
      /\b(elevate your|unleash the power|unlock the power|crafted with passion|john doe|jane smith)\b/i.test(
        combined
      );

    if (
      !appCode ||
      appLines < 60 ||
      usesGenericHero ||
      missingMotion ||
      missingRoutes ||
      !usesEditorialOrBento ||
      missingDisplayFont ||
      hasAiCliches
    ) {
      params.onStatus("Post-Code UI/UX Gate: Auditing routing, motion & accessibility...");
      await yieldToMain();
      try {
        const gatePrompt = buildSystemPrompt(
          files,
          `Polish and upgrade this website for "${trimmedPrompt}" using Orriv's UI/UX Pro Max & Motion Gate:
1. Ensure <theme>{"mode":"light"|"dark","name":"...","tokens":{"bg":"#...","surface":"#...","primary":"#...","primaryFg":"#...","accent":"#...","text":"#...","muted":"#...","border":"#..."}}</theme> is emitted with brand-authentic colors.
2. Include <ScrollProgressBar />, wrap sections in <Reveal>, apply domain-matched display typography via style={{ fontFamily: ... }}, remove any generic AI clichés ("Elevate your", "John Doe"), and compose at least 3 interactive/motion primitives from "./components/ui" (e.g., EditorialSplitHero, CaseStudyShowcase, InteractiveIndexRows, StaggerGrid, NumberTicker, Marquee, ParallaxSection, BentoGrid, Choreographed3DStage).
3. If navbar has 3+ links, sync activePage state with window.location.hash (#/, #/services, #/work, #/about, #/contact) so clicking nav links switches dedicated views, and ensure EVERY page has unique sections, layout, and copy (never reuse Home blocks or render "Coming soon" stubs).`,
          useCompact,
          params.aesthetic || "auto",
          params.buttonStyle || "auto",
          params.blueprintId,
          params.deviceTarget || "desktop",
          params.mediaAssets || [],
          params.themeConfig,
          null,
          null,
          undefined,
          false,
          null,
          architecturalPlan || null,
          params.conversationHistory,
          params.designMd || null
        );
        const gateRaw = await callProviderDirect({
          provider,
          apiKey: key,
          model: usedModel,
          prompt: gatePrompt,
          temperature: 0.4,
          onChunk: () => {},
        });
        const gateParsed = parseLlmResponse(gateRaw, files);
        const merged = healFilesClient({ ...files, ...gateParsed.files });
        if (!findFirstCompileErrorClient(merged)) {
          files = merged;
          if (gateParsed.themePatch) parsed.themePatch = gateParsed.themePatch;
          if (gateParsed.summary) parsed.summary = gateParsed.summary;
        }
      } catch {
        // keep compiled files
      }
    }
  }

  // Two-Pass Page Depth: enrich shallow HomePage (< 95 lines) and secondary /pages/*.tsx (< 80 lines) in parallel
  if (isInitial && parsed && !params.signal?.aborted) {
    const shallowPages = Object.entries(parsed.files)
      .filter(([p, src]) => {
        if (!/^\/pages\/.+\.tsx$/i.test(p)) return false;
        const lines = src.split("\n").length;
        return /HomePage\.tsx$/i.test(p) ? lines < 95 : lines < 80;
      })
      .slice(0, 4);
    if (shallowPages.length > 0) {
      params.onStatus(`Enriching ${shallowPages.length} page(s) to flagship depth...`);
      const enrichResults = await Promise.all(
        shallowPages.map(async ([pagePath, pageSrc]) => {
          const isHome = /HomePage\.tsx$/i.test(pagePath);
          try {
            const raw = await callProviderDirect({
              provider,
              apiKey: key,
              model: usedModel,
              temperature: 0.45,
              signal: params.signal,
              prompt: isHome
                ? `Expand ONLY ${pagePath} into a complete flagship Home page (6–7 distinct sections: EditorialSplitHero/ShaderImagePlane + Marquee + NumberTicker Metrics + Asymmetric BentoGrid with MagicCard/BorderBeam + CaseStudyShowcase/HorizontalStoryTrack + InteractiveIndexRows + CTA) with generous py-20 sm:py-28 spacing, p-6/gap-6 cards, and curated IMAGE_SEARCH("2-3 words") photos. Preserve its exact exported name, props, and imports from "../components/ui" / "../mockData" / "../types".${params.designMd ? `\n\nStrictly follow this DESIGN.md:\n${params.designMd.slice(0, 2800)}` : ""}\n\nCurrent ${pagePath}:\n\`\`\`tsx\n${pageSrc}\n\`\`\`\nReturn ONLY <file path="${pagePath}">...</file>.`
                : `Expand ONLY ${pagePath} into a rich, flagship-depth page (3–5 unique sections with interactive state/filters/cards/forms, py-20 spacing, p-6/gap-6 cards, Reveal/StaggerGrid scroll motion, and domain-authentic IMAGE_SEARCH("2-3 words") photos). Preserve its exact exported component name, props, and imports from "../components/ui" / "../mockData" / "../types".${params.designMd ? `\n\nStrictly follow this DESIGN.md:\n${params.designMd.slice(0, 2800)}` : ""}\n\nCurrent ${pagePath}:\n\`\`\`tsx\n${pageSrc}\n\`\`\`\nReturn ONLY <file path="${pagePath}">...</file>.`,
            });
            const p = parseLlmResponse(raw, parsed!.files);
            return p.files[pagePath] ? ([pagePath, p.files[pagePath]] as const) : null;
          } catch {
            return null;
          }
        })
      );
      for (const item of enrichResults) {
        if (item) parsed.files[item[0]] = item[1];
      }
    }
  }

  // If AI omitted <theme> on an initial build, synthesize themePatch from the locked Architectural Plan hex tokens
  if (isInitial && !parsed.themePatch && architecturalPlan) {
    const grabHex = (tokenName: string) =>
      architecturalPlan.match(
        new RegExp(`\\b${tokenName}\\b[^#\\n]{0,20}(#[0-9a-fA-F]{6})`, "i")
      )?.[1];
    const bg = grabHex("bg");
    const primary = grabHex("primary");
    if (bg || primary) {
      const isDark = bg
        ? parseInt(bg.slice(1, 3), 16) * 0.299 +
            parseInt(bg.slice(3, 5), 16) * 0.587 +
            parseInt(bg.slice(5, 7), 16) * 0.114 <
          128
        : false;
      parsed.themePatch = {
        mode: isDark ? "dark" : "light",
        tokens: {
          ...(bg ? { bg } : {}),
          ...(grabHex("surface") ? { surface: grabHex("surface") } : {}),
          ...(primary ? { primary } : {}),
          ...(grabHex("primaryFg") ? { primaryFg: grabHex("primaryFg") } : {}),
          ...(grabHex("accent") ? { accent: grabHex("accent") } : {}),
          ...(grabHex("text") ? { text: grabHex("text") } : {}),
          ...(grabHex("muted") ? { muted: grabHex("muted") } : {}),
          ...(grabHex("border") ? { border: grabHex("border") } : {}),
        },
      };
    }
  }

  params.onStatus("Orriv Media Engine: Resolving palette-matched photography...");
  await yieldToMain();
  files = await resolveImageSearchCallsInFiles(files, trimmedPrompt, {
    unsplashKey: params.unsplashKey,
    pexelsKey: params.pexelsKey,
    aesthetic: params.aesthetic || "auto",
    themeMode: params.themeConfig?.mode,
  });

  return {
    ...parsed,
    files,
    designBlueprint,
    usedProvider: provider,
    usedModel,
    architecturalPlan: architecturalPlan || undefined,
  };
}
