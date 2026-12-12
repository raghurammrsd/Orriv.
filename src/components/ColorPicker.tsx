"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Lock, RotateCcw, Unlock } from "lucide-react";
import {
  clamp,
  hslaToRgba,
  parseColorToRgba,
  rgbaToCss,
  rgbaToHex,
  rgbaToHsla,
} from "@/lib/colorMath";

interface ColorPickerProps {
  label: string;
  value: string;
  defaultValue?: string;
  locked?: boolean;
  onToggleLock?: () => void;
  onChange: (nextCssColor: string) => void;
  recentColors: string[];
  onRecordRecent: (hex: string) => void;
}

export default function ColorPicker({
  label,
  value,
  defaultValue = "#2563eb",
  locked = false,
  onToggleLock,
  onChange,
  recentColors,
  onRecordRecent,
}: ColorPickerProps) {
  const parsed = parseColorToRgba(value) || { r: 37, g: 99, b: 235, a: 1 };
  const hsla = rgbaToHsla(parsed);
  const hexValue = rgbaToHex({ ...parsed, a: 1 });

  const [hexInput, setHexInput] = useState(hexValue);
  const [rgbInput, setRgbInput] = useState(`${parsed.r}, ${parsed.g}, ${parsed.b}`);
  const [hslInput, setHslInput] = useState(`${hsla.h}, ${hsla.s}%, ${hsla.l}%`);
  const [inputError, setInputError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const wheelRef = useRef<HTMLDivElement | null>(null);
  const svRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const p = parseColorToRgba(value);
    if (!p) return;
    const h = rgbaToHsla(p);
    setHexInput(rgbaToHex({ ...p, a: 1 }));
    setRgbInput(`${p.r}, ${p.g}, ${p.b}`);
    setHslInput(`${h.h}, ${h.s}%, ${h.l}%`);
    setInputError(null);
  }, [value]);

  const emitHsla = (nextH: number, nextS: number, nextL: number, nextA = parsed.a) => {
    const rgba = hslaToRgba({
      h: clamp(nextH, 0, 360),
      s: clamp(nextS, 0, 100),
      l: clamp(nextL, 0, 100),
      a: clamp(nextA, 0, 1),
    });
    const css = rgbaToCss(rgba);
    onChange(css);
    onRecordRecent(rgbaToHex({ ...rgba, a: 1 }));
  };

  const handleWheelPick = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const angle = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
    const hue = Math.round((angle + 450) % 360);
    emitHsla(hue, hsla.s || 75, hsla.l === 0 || hsla.l === 100 ? 50 : hsla.l);
  };

  const handleSvPick = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const s = Math.round(clamp((clientX - r.left) / r.width, 0, 1) * 100);
    const l = Math.round((1 - clamp((clientY - r.top) / r.height, 0, 1)) * 100);
    emitHsla(hsla.h, s, l);
  };

  const commitHex = (raw: string) => {
    setHexInput(raw);
    const p = parseColorToRgba(raw);
    if (!p) {
      setInputError("Invalid HEX (use #RGB or #RRGGBB)");
      return;
    }
    setInputError(null);
    const css = rgbaToCss({ ...p, a: parsed.a });
    onChange(css);
    onRecordRecent(rgbaToHex({ ...p, a: 1 }));
  };

  const commitRgb = (raw: string) => {
    setRgbInput(raw);
    const parts = raw.split(",").map((x) => Number(x.trim()));
    if (
      parts.length !== 3 ||
      parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)
    ) {
      setInputError("Invalid RGB (e.g. 37, 99, 235)");
      return;
    }
    setInputError(null);
    const css = rgbaToCss({ r: parts[0], g: parts[1], b: parts[2], a: parsed.a });
    onChange(css);
    onRecordRecent(rgbaToHex({ r: parts[0], g: parts[1], b: parts[2], a: 1 }));
  };

  const commitHsl = (raw: string) => {
    setHslInput(raw);
    const parts = raw.replace(/%/g, "").split(",").map((x) => Number(x.trim()));
    if (
      parts.length !== 3 ||
      parts.some((n) => Number.isNaN(n)) ||
      parts[0] < 0 ||
      parts[0] > 360 ||
      parts[1] < 0 ||
      parts[1] > 100 ||
      parts[2] < 0 ||
      parts[2] > 100
    ) {
      setInputError("Invalid HSL (e.g. 221, 83%, 53%)");
      return;
    }
    setInputError(null);
    emitHsla(parts[0], parts[1], parts[2]);
  };

  const copyHex = () => {
    navigator.clipboard?.writeText(hexValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: value }}
            className="w-5 h-5 rounded-md border border-slate-300 shadow-xs"
          />
          <span className="text-xs font-semibold text-slate-900">{label}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={copyHex}
            title="Copy HEX"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            title="Reset color"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {onToggleLock && (
            <button
              type="button"
              onClick={onToggleLock}
              title={locked ? "Unlock color" : "Lock color during harmony generation"}
              className={`p-1.5 rounded-lg cursor-pointer ${
                locked
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Hue Wheel + Saturation/Lightness Plane */}
      <div className="flex items-center gap-3">
        <div
          ref={wheelRef}
          onClick={(e) => handleWheelPick(e.clientX, e.clientY)}
          onMouseMove={(e) => e.buttons === 1 && handleWheelPick(e.clientX, e.clientY)}
          title="Click or drag Hue Wheel"
          style={{
            background:
              "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)",
          }}
          className="relative w-24 h-24 rounded-full shrink-0 cursor-crosshair shadow-inner border border-slate-200 flex items-center justify-center"
        >
          <div className="w-14 h-14 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[10px] font-mono text-slate-700">
            {hsla.h}°
          </div>
        </div>

        <div
          ref={svRef}
          onClick={(e) => handleSvPick(e.clientX, e.clientY)}
          onMouseMove={(e) => e.buttons === 1 && handleSvPick(e.clientX, e.clientY)}
          title="Click or drag Saturation / Lightness"
          style={{
            background: `linear-gradient(to top, #000, transparent, #fff), linear-gradient(to right, #808080, hsl(${hsla.h}, 100%, 50%))`,
          }}
          className="relative flex-1 h-24 rounded-xl border border-slate-200 cursor-crosshair overflow-hidden"
        >
          <div
            style={{
              left: `${hsla.s}%`,
              top: `${100 - hsla.l}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-md pointer-events-none"
          />
        </div>
      </div>

      {/* Sliders: Saturation, Lightness, Alpha */}
      <div className="space-y-1.5 text-[11px] text-slate-600">
        <label className="flex items-center gap-2">
          <span className="w-14">Sat {hsla.s}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={hsla.s}
            onChange={(e) => emitHsla(hsla.h, Number(e.target.value), hsla.l)}
            className="flex-1 accent-blue-600"
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-14">Light {hsla.l}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={hsla.l}
            onChange={(e) => emitHsla(hsla.h, hsla.s, Number(e.target.value))}
            className="flex-1 accent-blue-600"
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-14">Alpha {Math.round(parsed.a * 100)}%</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(parsed.a * 100)}
            onChange={(e) =>
              emitHsla(hsla.h, hsla.s, hsla.l, Number(e.target.value) / 100)
            }
            className="flex-1 accent-blue-600"
          />
        </label>
      </div>

      {/* Validated HEX, RGB, HSL Inputs */}
      <div className="grid grid-cols-3 gap-1.5">
        <div>
          <div className="text-[10px] text-slate-500 mb-0.5">HEX</div>
          <input
            value={hexInput}
            onChange={(e) => commitHex(e.target.value)}
            className="w-full px-2 py-1 text-[11px] font-mono border border-slate-200 rounded-lg bg-slate-50 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
        <div>
          <div className="text-[10px] text-slate-500 mb-0.5">RGB</div>
          <input
            value={rgbInput}
            onChange={(e) => commitRgb(e.target.value)}
            className="w-full px-2 py-1 text-[11px] font-mono border border-slate-200 rounded-lg bg-slate-50 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
        <div>
          <div className="text-[10px] text-slate-500 mb-0.5">HSL</div>
          <input
            value={hslInput}
            onChange={(e) => commitHsl(e.target.value)}
            className="w-full px-2 py-1 text-[11px] font-mono border border-slate-200 rounded-lg bg-slate-50 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      {inputError && (
        <div className="text-[11px] text-rose-600 font-medium">{inputError}</div>
      )}

      {/* Recently Selected Colors */}
      {recentColors.length > 0 && (
        <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
          <span className="text-[10px] text-slate-500 mr-1">Recent:</span>
          {recentColors.slice(0, 8).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => commitHex(c)}
              style={{ backgroundColor: c }}
              title={c}
              className="w-4 h-4 rounded-full border border-slate-300 hover:scale-110 transition cursor-pointer"
            />
          ))}
        </div>
      )}
    </div>
  );
}
