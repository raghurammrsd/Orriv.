import { NextRequest, NextResponse } from "next/server";
import { resolveTopicImages } from "@/lib/imageResolver";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!q) {
    return NextResponse.json({ images: [] });
  }
  try {
    const images = await resolveTopicImages(q, 6);
    return NextResponse.json({ images });
  } catch {
    return NextResponse.json({ images: [] });
  }
}
