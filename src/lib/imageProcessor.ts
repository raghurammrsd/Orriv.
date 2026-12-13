"use client";

export interface ImageDesignDNA {
  mode: "light" | "dark";
  bgHex: string;
  surfaceHex: string;
  textHex: string;
  accentHex: string;
  headerBgHex: string;
  width: number;
  height: number;
  summary: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function luminance(r: number, g: number, b: number): number {
  const [sr, sg, sb] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * sr + 0.7152 * sg + 0.0722 * sb;
}

function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
}

/**
 * Extracts exact hex palette, light/dark mode, and header tone from an uploaded
 * or pasted screenshot using a tiny 64x64 offscreen canvas (<3ms CPU, zero server cost).
 */
export async function extractImageDesignDNA(
  dataUrl: string
): Promise<ImageDesignDNA | null> {
  if (typeof window === "undefined" || !dataUrl.startsWith("data:image/")) {
    return null;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = 64;
        const h = 64;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        // Quantize colors into coarse buckets to find dominant background, surface, text & accent
        const buckets = new Map<
          string,
          { count: number; rSum: number; gSum: number; bSum: number }
        >();
        let headerR = 0,
          headerG = 0,
          headerB = 0,
          headerCount = 0;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            if (a < 128) continue;

            if (y < 6) {
              headerR += r;
              headerG += g;
              headerB += b;
              headerCount += 1;
            }

            const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
            const cur = buckets.get(key) || { count: 0, rSum: 0, gSum: 0, bSum: 0 };
            cur.count += 1;
            cur.rSum += r;
            cur.gSum += g;
            cur.bSum += b;
            buckets.set(key, cur);
          }
        }

        const sorted = Array.from(buckets.values())
          .map((b) => {
            const r = b.rSum / b.count;
            const g = b.gSum / b.count;
            const bVal = b.bSum / b.count;
            return {
              count: b.count,
              r,
              g,
              b: bVal,
              hex: rgbToHex(r, g, bVal),
              lum: luminance(r, g, bVal),
              sat: saturation(r, g, bVal),
            };
          })
          .sort((a, b) => b.count - a.count);

        if (sorted.length === 0) {
          resolve(null);
          return;
        }

        const bg = sorted[0];
        const mode: "light" | "dark" = bg.lum >= 0.4 ? "light" : "dark";
        const surface =
          sorted.find(
            (c) =>
              c.hex !== bg.hex &&
              Math.abs(c.lum - bg.lum) > 0.03 &&
              Math.abs(c.lum - bg.lum) < 0.25
          ) || bg;
        const text =
          sorted.find((c) =>
            mode === "light" ? c.lum < 0.2 : c.lum > 0.72
          ) || { hex: mode === "light" ? "#18181B" : "#F4F4F5" };
        const accent =
          [...sorted]
            .filter((c) => c.count >= 4 && c.sat > 0.25 && Math.abs(c.lum - bg.lum) > 0.12)
            .sort((a, b) => b.sat - a.sat)[0] ||
          sorted.find((c) => Math.abs(c.lum - bg.lum) > 0.28) ||
          text;

        const headerBgHex =
          headerCount > 0
            ? rgbToHex(headerR / headerCount, headerG / headerCount, headerB / headerCount)
            : bg.hex;

        const summary = `EXTRACTED SCREENSHOT DESIGN DNA (pixel-sampled from user's image):
- Mode: ${mode.toUpperCase()}
- Dominant Background: ${bg.hex} | Secondary Surface: ${surface.hex} | Header Tone: ${headerBgHex}
- Primary Text: ${text.hex} | Accent/CTA: ${accent.hex}
- Image Aspect: ${img.naturalWidth}x${img.naturalHeight}
- STRICT INSTRUCTION: Match these exact measured colors, contrast mode, header structure, and layout composition.`;

        resolve({
          mode,
          bgHex: bg.hex,
          surfaceHex: surface.hex,
          textHex: text.hex,
          accentHex: accent.hex,
          headerBgHex,
          width: img.naturalWidth,
          height: img.naturalHeight,
          summary,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
