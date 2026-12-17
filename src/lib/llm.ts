import { GoogleGenAI } from "@google/genai";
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
  parseLlmResponse,
  validateAndPatchArchitecturalPlan,
  type LlmResponse,
} from "./prompts";
import { generateDesignBlueprint } from "./designIntelligence";
import {
  selectModelsForProviderTask,
  shouldUseCompactContext,
  type DyadTaskTier,
} from "./dyadEngine";
import type { ClonedSiteContext } from "./urlCloner";

const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
];

export function detectProviderFromKey(rawKey?: string | null): LlmProvider {
  const k = (rawKey || "").trim();
  if (
    /^ollama$/i.test(k) ||
    /^https?:\/\//i.test(k) ||
    /^(localhost|127\.0\.0\.1)(:\d+)?/i.test(k)
  ) {
    return "ollama";
  }
  if (/^sk-ant-/i.test(k)) return "anthropic";
  if (/^gsk_/i.test(k)) return "groq";
  if (/^sk-or-/i.test(k)) return "openrouter";
  if (/^sk-/i.test(k)) return "openai";
  return "gemini";
}

export function isUnsupportedThirdPartyKey(_rawKey?: string | null): boolean {
  return false;
}

export async function listAccessibleModels(
  provider: LlmProvider,
  key: string
): Promise<string[]> {
  try {
    if (provider === "gemini") {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
        { signal: AbortSignal.timeout(15000) }
      );
      if (!r.ok) return [];
      const j = (await r.json()) as {
        models?: { name: string; supportedGenerationMethods?: string[] }[];
      };
      return (j.models || [])
        .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m) => m.name.replace(/^models\//, ""))
        .filter(
          (id) =>
            /gemini/i.test(id) &&
            !/tts|audio|image|embedding|aqa|imagen|veo|robotics|computer-use/i.test(id)
        );
    }
    if (provider === "groq" || provider === "openai" || provider === "openrouter") {
      const endpoint =
        provider === "groq"
          ? "https://api.groq.com/openai/v1/models"
          : provider === "openrouter"
            ? "https://openrouter.ai/api/v1/models"
            : "https://api.openai.com/v1/models";
      const r = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) return [];
      const j = (await r.json()) as { data?: { id: string }[] };
      return (j.data || [])
        .map((m) => m.id)
        .filter(
          (id) =>
            !/allam|whisper|tts|guard|orpheus|canopylabs|playai|embed|moderation|audio|image|dall-e/i.test(id)
        );
    }
    if (provider === "anthropic") {
      const r = await fetch("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) return [];
      const j = (await r.json()) as { data?: { id: string }[] };
      return (j.data || []).map((m) => m.id);
    }
  } catch {
    return [];
  }
  return [];
}

export async function discoverAccessibleModel(
  provider: LlmProvider,
  key: string,
  failedModel: string | string[] = ""
): Promise<string | null> {
  const excluded = new Set(
    Array.isArray(failedModel) ? failedModel : failedModel ? [failedModel] : []
  );
  try {
    const ids = (await listAccessibleModels(provider, key)).filter(
      (id) => !excluded.has(id)
    );
    if (provider === "gemini") {
      return (
        ids.find((id) => /^gemini-2\.5-pro$/i.test(id)) ||
        ids.find((id) => /^gemini-3\.5-flash$/i.test(id)) ||
        ids.find((id) => /^gemini-3-flash/i.test(id)) ||
        ids.find((id) => /^gemini-2\.5-flash$/i.test(id)) ||
        ids.find((id) => /^gemini-3\.5-flash-lite$/i.test(id)) ||
        ids.find((id) => /pro/i.test(id)) ||
        ids.find((id) => /flash/i.test(id)) ||
        ids[0] ||
        null
      );
    }
    if (provider === "groq" || provider === "openai" || provider === "openrouter") {
      const preferred: RegExp[] =
        provider === "groq"
          ? [
              /^openai\/gpt-oss-120b$/i,
              /^llama-3\.3-70b-versatile$/i,
              /llama-4-maverick/i,
              /llama-3\.3-70b/i,
              /llama-4/i,
              /qwen\/qwen3/i,
            ]
          : provider === "openrouter"
            ? [
                /anthropic\/claude-opus-4/i,
                /anthropic\/claude-sonnet-4/i,
                /openai\/gpt-4\.1$/i,
                /google\/gemini-2\.5-pro/i,
                /google\/gemini-2\.5-flash/i,
                /openai\/gpt-4o$/i,
                /deepseek\/deepseek-r1/i,
                /claude-3\.5-sonnet/i,
                /llama-3\.3-70b.*:free/i,
              ]
            : [/^gpt-5$/i, /^gpt-4\.1$/i, /^gpt-4o$/i, /^o4-mini$/i, /^gpt-4\.1-mini$/i, /^gpt-4o-mini$/i];
      for (const rx of preferred) {
        const match = ids.find((id) => rx.test(id));
        if (match) return match;
      }
      return ids[0] || null;
    }
    if (provider === "anthropic") {
      for (const rx of [
        /claude-opus-4/i,
        /claude-sonnet-4/i,
        /claude-3-7-sonnet/i,
        /claude-3-5-sonnet/i,
        /claude-3-5-haiku/i,
      ]) {
        const match = ids.find((id) => rx.test(id));
        if (match) return match;
      }
      if (ids[0]) return ids[0];
      return excluded.has("claude-sonnet-4-20250514")
        ? "claude-3-5-haiku-20241022"
        : "claude-sonnet-4-20250514";
    }
  } catch {
    return null;
  }
  return null;
}

export async function runVisionCritique(params: {
  apiKey?: string | null;
  model?: string | null;
  screenshotDataUrl: string;
  prompt: string;
}): Promise<string> {
  const key = params.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || "";
  if (!key) {
    throw new Error("Missing Google Gemini API key for Vision AI Critique.");
  }
  const base64 = params.screenshotDataUrl.split(",")[1];
  if (!base64) throw new Error("Invalid screenshot data URL.");
  const ai = new GoogleGenAI({ apiKey: key });
  const res = await ai.models.generateContent({
    model: params.model || "gemini-3.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: "image/png", data: base64 } },
          { text: params.prompt },
        ],
      },
    ],
  });
  return res.text || "No visual critique returned.";
}

export async function runArchitecturalPlanPass(params: {
  provider?: LlmProvider | "auto";
  apiKey?: string | null;
  model?: string | null;
  aesthetic?: AestheticId;
  buttonStyle?: ButtonStyleId;
  deviceTarget?: DeviceTarget;
  mediaAssets?: { key: string; kind: "image" | "video" }[];
  themeConfig?: ThemeConfig | null;
  sitePlan?: SitePlanBrief | null;
  conversationHistory?: { role: "user" | "assistant"; content: string }[];
  designMd?: string | null;
  prompt: string;
}): Promise<string> {
  const trimmed = params.prompt.trim();
  // Skip pre-code planning for trivial conversational greetings/questions
  if (
    trimmed.length < 12 &&
    /^(hi|hello|hey|yo|sup|thanks|thank you|ok|okay|yes|no|test)\b/i.test(trimmed)
  ) {
    return "";
  }

  const key = params.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || "";
  if (!key) return "";

  const provider: LlmProvider =
    !params.provider || params.provider === "auto"
      ? detectProviderFromKey(key)
      : params.provider;
  const compactMode = shouldUseCompactContext(provider, params.model);
  const plannerPrompt = buildArchitecturalPlannerPrompt({
    userPrompt: trimmed,
    compactMode,
    aesthetic: params.aesthetic || "auto",
    buttonStyle: params.buttonStyle || "auto",
    deviceTarget: params.deviceTarget || "desktop",
    mediaAssets: params.mediaAssets || [],
    themeConfig: params.themeConfig || null,
    sitePlan: params.sitePlan || null,
    conversationHistory: params.conversationHistory,
    designMd: params.designMd || null,
  });

  try {
    let rawPlan = "";
    if (provider === "gemini") {
      const ai = new GoogleGenAI({ apiKey: key });
      const models = selectModelsForProviderTask("gemini", "architect-plan", params.model);
      for (const m of models.slice(0, 2)) {
        try {
          const res = await ai.models.generateContent({
            model: m,
            contents: [{ role: "user", parts: [{ text: plannerPrompt }] }],
            config: { temperature: 0.7, maxOutputTokens: 2048 },
          });
          if (res.text?.trim()) {
            rawPlan = res.text.trim();
            break;
          }
        } catch {
          continue;
        }
      }
    } else if (provider === "openai" || provider === "groq" || provider === "openrouter") {
      const baseUrl =
        provider === "groq"
          ? "https://api.groq.com/openai/v1/chat/completions"
          : provider === "openrouter"
            ? "https://openrouter.ai/api/v1/chat/completions"
            : "https://api.openai.com/v1/chat/completions";
      const models = selectModelsForProviderTask(provider, "initial-build", params.model);
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      };
      if (provider === "openrouter") {
        headers["HTTP-Referer"] = "https://orriv.msriraghuram.workers.dev";
        headers["X-Title"] = "Orriv";
      }
      for (const m of models.slice(0, 2)) {
        try {
          const r = await fetch(baseUrl, {
            method: "POST",
            headers,
            body: JSON.stringify({
              model: m,
              temperature: 0.7,
              max_tokens: 2048,
              messages: [{ role: "user", content: plannerPrompt }],
            }),
          });
          if (!r.ok) continue;
          const j = (await r.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          const txt = j.choices?.[0]?.message?.content?.trim();
          if (txt) {
            rawPlan = txt;
            break;
          }
        } catch {
          continue;
        }
      }
    } else if (provider === "anthropic") {
      const models = selectModelsForProviderTask("anthropic", "initial-build", params.model);
      for (const m of models.slice(0, 2)) {
        try {
          const r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": key,
              "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
              model: m,
              max_tokens: 2048,
              temperature: 0.7,
              messages: [{ role: "user", content: plannerPrompt }],
            }),
          });
          if (!r.ok) continue;
          const j = (await r.json()) as {
            content?: { type: string; text?: string }[];
          };
          const txt = j.content?.find((c) => c.type === "text")?.text?.trim();
          if (txt) {
            rawPlan = txt;
            break;
          }
        } catch {
          continue;
        }
      }
    }

    return validateAndPatchArchitecturalPlan(rawPlan, {
      themeConfig: params.themeConfig || null,
      sitePlan: params.sitePlan || null,
    });
  } catch {
    return "";
  }
}

export async function runByokLlm(params: {
  provider?: LlmProvider | "auto";
  apiKey?: string | null;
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
  dynamicImageUrls?: string[];
  clonedSiteContext?: ClonedSiteContext | null;
  architecturalPlan?: string | null;
  conversationHistory?: { role: "user" | "assistant"; content: string }[];
  onChunk?: (chunk: string) => void;
  designMd?: string | null;
  supabaseConfig?: { url: string; anonKey: string } | null;
  prompt: string;
  currentFiles: GeneratedFiles | null;
}): Promise<LlmResponse & { usedProvider?: LlmProvider; usedModel?: string }> {
  const key =
    params.apiKey?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    "";
  const provider: LlmProvider =
    !params.provider || params.provider === "auto"
      ? detectProviderFromKey(key)
      : params.provider;

  const isInitial = !params.currentFiles || Object.keys(params.currentFiles).length === 0;
  const designBlueprint = isInitial
    ? generateDesignBlueprint(
        params.prompt,
        params.themeConfig,
        params.deviceTarget || "desktop"
      )
    : undefined;
  const useCompact = shouldUseCompactContext(provider, params.model);
  const hasRefImage = Boolean(params.referenceImageDataUrl?.startsWith("data:image/"));
  const wantsExactReplication =
    hasRefImage &&
    /\b(same|exact|similar|replicate|clone|copy|match|like this|look like|this design|this ui|follow this|in image|from image|pasted|attached|reference|ss|screenshot)\b/i.test(
      params.prompt
    ) &&
    !/\b(change only|swap photo|replace image|use this photo|as hero image)\b/i.test(
      params.prompt
    );
  const referenceImageIntent = hasRefImage
    ? wantsExactReplication
      ? "exact-replication"
      : "selective-edit"
    : null;

  const keyframes = (params.videoKeyframes || [])
    .filter((k) => k.startsWith("data:image/"))
    .slice(0, 4);

  const fullPrompt = buildSystemPrompt(
    params.currentFiles,
    params.prompt,
    useCompact,
    params.aesthetic || "auto",
    params.buttonStyle || "auto",
    params.blueprintId,
    params.deviceTarget || "desktop",
    params.mediaAssets || [],
    params.themeConfig,
    params.sitePlan,
    referenceImageIntent,
    params.dynamicImageUrls,
    keyframes.length > 0,
    params.clonedSiteContext,
    params.architecturalPlan,
    params.conversationHistory,
    params.designMd,
    params.supabaseConfig
  );

  if (!key) {
    throw new Error(
      `Missing API key. Paste your Gemini, OpenAI, Anthropic, Groq, OpenRouter key or Ollama URL in AI Settings.`
    );
  }

  const isAutoFix = /^Fix ONLY this/i.test(params.prompt.trim());
  const taskTier: DyadTaskTier = isAutoFix
    ? "auto-fix"
    : referenceImageIntent === "exact-replication"
      ? "exact-replication"
      : isInitial
        ? "initial-build"
        : "turbo-edit";
  const temperature =
    referenceImageIntent === "exact-replication"
      ? 0.2
      : isInitial
        ? 0.95
        : 0.4;

  /* 1. Google Gemini */
  if (provider === "gemini") {
    const ai = new GoogleGenAI({ apiKey: key });
    const models = selectModelsForProviderTask("gemini", taskTier, params.model);

    let lastErr: unknown;
    for (const m of models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const refMatch = params.referenceImageDataUrl?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
          const keyframeParts = keyframes
            .map((kf) => kf.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/))
            .filter((m): m is RegExpMatchArray => Boolean(m))
            .map((m) => ({ inlineData: { mimeType: m[1], data: m[2] } }));
          const allImageParts = [
            ...(refMatch ? [{ inlineData: { mimeType: refMatch[1], data: refMatch[2] } }] : []),
            ...keyframeParts,
          ];
          const contentsPayload =
            allImageParts.length > 0
              ? [
                  {
                    role: "user" as const,
                    parts: [...allImageParts, { text: fullPrompt }],
                  },
                ]
              : fullPrompt;
          const genConfig =
            referenceImageIntent === "exact-replication"
              ? { temperature: 0.2 }
              : isInitial
                ? { temperature: 0.95 }
                : { temperature: 0.4 };

          let rawText = "";
          if (params.onChunk) {
            try {
              const streamRes = await ai.models.generateContentStream({
                model: m,
                contents: contentsPayload,
                config: genConfig,
              });
              for await (const chunk of streamRes) {
                const partText = chunk.text || "";
                if (partText) {
                  rawText += partText;
                  params.onChunk(partText);
                }
              }
            } catch (streamErr) {
              const sm = streamErr instanceof Error ? streamErr.message : String(streamErr);
              if (/Incomplete JSON|chunk|stream|Unexpected end/i.test(sm)) {
                const res = await ai.models.generateContent({
                  model: m,
                  contents: contentsPayload,
                  config: genConfig,
                });
                rawText = res.text || "";
              } else {
                throw streamErr;
              }
            }
          } else {
            const res = await ai.models.generateContent({
              model: m,
              contents: contentsPayload,
              config: genConfig,
            });
            rawText = res.text || "";
          }
          const parsed = parseLlmResponse(rawText, params.currentFiles);
          return { ...parsed, designBlueprint, usedProvider: "gemini", usedModel: m };
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const transient =
            msg.includes("503") ||
            msg.includes("502") ||
            msg.includes("504") ||
            msg.includes("524") ||
            msg.includes("429") ||
            msg.includes("UNAVAILABLE") ||
            msg.includes("RESOURCE_EXHAUSTED");
          const notFound =
            /not found|NOT_FOUND|no longer available|does not exist|404|unsupported/i.test(
              msg
            );
          if (notFound) {
            if (m === models[models.length - 1]) {
              const discovered = await discoverAccessibleModel("gemini", key, models);
              if (discovered && !models.includes(discovered)) {
                models.push(discovered);
              }
            }
            break;
          }
          if (!transient) throw err;
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        }
      }
    }
    if (lastErr) {
      const m = lastErr instanceof Error ? lastErr.message : String(lastErr);
      if (/\b(402|429)\b|insufficient_quota|exceeded.*quota|credit.*low|RESOURCE_EXHAUSTED|billing/i.test(m)) {
        throw new Error(
          `Your ${provider.toUpperCase()} API key is out of credits or reached its quota limit. Please top up billing, switch provider/model, or paste another API key in AI Settings.`
        );
      }
    }
    throw lastErr;
  }

  /* 2. OpenAI / Groq / OpenRouter (OpenAI-compatible Chat Completions + TPM fallback) */
  if (provider === "openai" || provider === "groq" || provider === "openrouter") {
    const endpoint =
      provider === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : provider === "openrouter"
          ? "https://openrouter.ai/api/v1/chat/completions"
          : "https://api.openai.com/v1/chat/completions";
    const models = selectModelsForProviderTask(provider, taskTier, params.model);
    let lastErr: unknown;

    for (const m of models) {
      try {
        const supportsVision = provider !== "groq" || /llama-4|vision/i.test(m);
        const userContent =
          supportsVision && params.referenceImageDataUrl?.startsWith("data:image/")
            ? [
                { type: "image_url", image_url: { url: params.referenceImageDataUrl } },
                { type: "text", text: fullPrompt },
              ]
            : fullPrompt;
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        };
        if (provider === "openrouter") {
          headers["HTTP-Referer"] = "https://orriv.studio";
          headers["X-Title"] = "Orriv Studio";
        }
        const r = await fetch(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: m,
            temperature,
            max_tokens: 8192,
            ...(provider === "groq" && /qwen/i.test(m) ? { reasoning_format: "hidden" } : {}),
            messages: [{ role: "user", content: userContent }],
          }),
          signal: AbortSignal.timeout(55000),
        });
        const json = (await r.json()) as {
          choices?: { message?: { content?: string } }[];
          error?: { message?: string };
        };
        if (!r.ok) {
          throw new Error(json?.error?.message || `${provider} returned HTTP ${r.status}`);
        }
        const text = json.choices?.[0]?.message?.content;
        const parsed = parseLlmResponse(text, params.currentFiles);
        return { ...parsed, designBlueprint, usedProvider: provider, usedModel: m };
      } catch (err) {
        lastErr = err;
        if (m === models[models.length - 1]) {
          const discovered = await discoverAccessibleModel(provider, key, models);
          if (discovered && !models.includes(discovered)) {
            models.push(discovered);
          }
        }
        continue;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error(`${provider} generation failed.`);
  }

  /* 3. Anthropic Claude */
  if (provider === "anthropic") {
    const models = selectModelsForProviderTask("anthropic", taskTier, params.model);
    let lastErr: unknown;
    const refMatch = params.referenceImageDataUrl?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);

    for (const m of models) {
      try {
        const contentBlocks = refMatch
          ? [
              {
                type: "image",
                source: { type: "base64", media_type: refMatch[1], data: refMatch[2] },
              },
              { type: "text", text: fullPrompt },
            ]
          : fullPrompt;
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: m,
            max_tokens: 8192,
            temperature,
            messages: [{ role: "user", content: contentBlocks }],
          }),
          signal: AbortSignal.timeout(55000),
        });
        const json = (await r.json()) as {
          content?: { type: string; text?: string }[];
          error?: { message?: string };
        };
        if (!r.ok) {
          throw new Error(json?.error?.message || `Anthropic returned HTTP ${r.status}`);
        }
        const text = json.content?.find((c) => c.type === "text")?.text;
        const parsed = parseLlmResponse(text, params.currentFiles);
        return { ...parsed, designBlueprint, usedProvider: "anthropic", usedModel: m };
      } catch (err) {
        lastErr = err;
        if (m === models[models.length - 1]) {
          const discovered = await discoverAccessibleModel(provider, key, models);
          if (discovered && !models.includes(discovered)) {
            models.push(discovered);
          }
        }
        continue;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("Anthropic generation failed.");
  }

  throw new Error(
    `Unsupported provider "${provider}".`
  );
}
