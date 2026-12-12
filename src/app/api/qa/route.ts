import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);

export const maxDuration = 60;

let activeQaRuns = 0;

function isAllowedLocalQaUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    return (host === "localhost" || host === "127.0.0.1") && (u.port === "3000" || u.port === "");
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (activeQaRuns >= 2) {
    return NextResponse.json(
      { ok: false, error: "Visual QA busy. Please wait a moment and retry." },
      { status: 429 }
    );
  }

  activeQaRuns += 1;
  try {
    const body = (await req.json()) as {
      url?: string;
      html?: string;
    };

    const qaId = `qa-${Date.now()}`;
    const outDir = path.join("/tmp", "orriv-qa", qaId);
    await fs.mkdir(outDir, { recursive: true });

    let target = "";
    const rawUrl = body.url?.trim() || "";
    if (rawUrl) {
      if (!isAllowedLocalQaUrl(rawUrl)) {
        return NextResponse.json(
          { ok: false, error: "Blocked URL: /api/qa only permits same-origin http://localhost:3000 or inline HTML." },
          { status: 403 }
        );
      }
      target = rawUrl;
    } else if (body.html) {
      if (body.html.length > 500_000) {
        return NextResponse.json(
          { ok: false, error: "HTML payload exceeds 500KB limit." },
          { status: 413 }
        );
      }
      const htmlPath = path.join(outDir, "index.html");
      await fs.writeFile(htmlPath, body.html, "utf-8");
      target = htmlPath;
    }

    if (!target) {
      return NextResponse.json(
        { ok: false, error: "Provide a valid local url or html for Visual QA." },
        { status: 400 }
      );
    }

    const scriptPath = path.join(process.cwd(), "scripts", "visual-qa.py");
    const { stdout } = await execFileAsync(
      "python3",
      [scriptPath, target, outDir],
      { timeout: 55000 }
    );
    const parsed = JSON.parse(stdout);
    return NextResponse.json(parsed);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Visual QA runner failed or Playwright is unavailable.",
      },
      { status: 500 }
    );
  } finally {
    activeQaRuns = Math.max(0, activeQaRuns - 1);
  }
}
