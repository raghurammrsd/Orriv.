import { NextRequest, NextResponse } from "next/server";
import { runArchitecturalPlanPass } from "@/lib/llm";
import type {
  AestheticId,
  ButtonStyleId,
  LlmProvider,
  SitePlanBrief,
  ThemeConfig,
} from "@/lib/types";
import type { DeviceTarget } from "@/lib/blueprints";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      provider?: LlmProvider | "auto";
      apiKey?: string | null;
      model?: string | null;
      aesthetic?: AestheticId;
      buttonStyle?: ButtonStyleId;
      deviceTarget?: DeviceTarget;
      mediaAssets?: { key: string; kind: "image" | "video" }[];
      themeConfig?: ThemeConfig | null;
      sitePlan?: SitePlanBrief | null;
      designMd?: string | null;
      prompt?: string;
    };

    const headerKey = req.headers.get("x-api-key")?.trim() || null;
    const apiKey = headerKey || body.apiKey?.trim() || null;
    const prompt = (body.prompt || "").trim();
    if (!prompt) {
      return NextResponse.json({ architecturalPlan: "" });
    }

    const architecturalPlan = await runArchitecturalPlanPass({
      provider: body.provider || "auto",
      apiKey,
      model: body.model || null,
      aesthetic: body.aesthetic || "auto",
      buttonStyle: body.buttonStyle || "auto",
      deviceTarget: body.deviceTarget || "desktop",
      mediaAssets: body.mediaAssets || [],
      themeConfig: body.themeConfig || null,
      sitePlan: body.sitePlan || null,
      designMd: body.designMd || null,
      prompt,
    });

    return NextResponse.json({ architecturalPlan });
  } catch {
    return NextResponse.json({ architecturalPlan: "" });
  }
}
