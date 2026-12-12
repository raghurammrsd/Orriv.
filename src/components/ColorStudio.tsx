"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Lock,
  Palette,
  Redo2,
  Search,
  Sparkles,
  Sun,
  Moon,
  Undo2,
  Unlock,
  Wand2,
  X,
} from "lucide-react";
import ColorPicker from "./ColorPicker";
import {
  generateHarmonyTheme,
  getContrastRatio,
  suggestAccessibleForeground,
  type HarmonyType,
} from "@/lib/colorMath";
import {
  CURATED_PALETTES,
  DEFAULT_AUTO_THEME,
  PALETTE_COLLECTIONS,
} from "@/lib/palettes";
import type { SemanticColorRole, ThemeConfig } from "@/lib/types";

const ROLE_LABELS: { role: SemanticColorRole; label: string; group: string }[] = [
  { role: "primary", label: "Primary Brand", group: "Brand" },
  { role: "primaryFg", label: "Primary Foreground", group: "Brand" },
  { role: "primaryHover", label: "Primary Hover", group: "Brand" },
  { role: "secondary", label: "Secondary", group: "Brand" },
  { role: "secondaryFg", label: "Secondary Foreground", group: "Brand" },
  { role: "accent", label: "Accent", group: "Brand" },
  { role: "accentFg", label: "Accent Foreground", group: "Brand" },
  { role: "bg", label: "Background", group: "Surfaces" },
  { role: "surface", label: "Surface", group: "Surfaces" },
  { role: "elevatedSurface", label: "Elevated Surface", group: "Surfaces" },
  { role: "text", label: "Primary Text", group: "Typography" },
  { role: "muted", label: "Muted Text", group: "Typography" },
  { role: "border", label: "Border", group: "Inputs & Borders" },
  { role: "inputBg", label: "Input Background", group: "Inputs & Borders" },
  { role: "focusRing", label: "Focus Ring", group: "Inputs & Borders" },
  { role: "success", label: "Success", group: "Status" },
  { role: "warning", label: "Warning", group: "Status" },
  { role: "danger", label: "Danger", group: "Status" },
  { role: "info", label: "Info", group: "Status" },
  { role: "gradientFrom", label: "Gradient Start", group: "Effects" },
  { role: "gradientTo", label: "Gradient End", group: "Effects" },
  { role: "shadowColor", label: "Shadow Color", group: "Effects" },
  { role: "overlayColor", label: "Overlay Color", group: "Effects" },
];

interface ColorStudioProps {
  theme: ThemeConfig;
  onApplyTheme: (next: ThemeConfig) => void;
  onApplyAndUpgrade?: (next: ThemeConfig) => void;
  onAutoPick?: () => void;
  savedPalettes: ThemeConfig[];
  onSavePalette: (theme: ThemeConfig) => void;
  onClose?: () => void;
  isPreGeneration?: boolean;
}

export default function ColorStudio({
  theme,
  onApplyTheme,
  onApplyAndUpgrade,
  onAutoPick,
  savedPalettes,
  onSavePalette,
  onClose,
  isPreGeneration = false,
}: ColorStudioProps) {
  const [draft, setDraft] = useState<ThemeConfig>(theme);
  const [undoStack, setUndoStack] = useState<ThemeConfig[]>([]);
  const [redoStack, setRedoStack] = useState<ThemeConfig[]>([]);

  const [tab, setTab] = useState<"library" | "tokens" | "harmony" | "contrast">(
    "library"
  );
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState<string>("All");
  const [activeRole, setActiveRole] = useState<SemanticColorRole>("primary");
  const [harmonyType, setHarmonyType] = useState<HarmonyType>("complementary");
  const [harmonyBase, setHarmonyBase] = useState(theme.tokens.primary);
  const [saveName, setSaveName] = useState("");
  const [recentColors, setRecentColors] = useState<string[]>([
    "#2563eb",
    "#0f172a",
    "#10b981",
    "#f59e0b",
    "#d4af37",
  ]);

  const commitDraft = (next: ThemeConfig) => {
    setUndoStack((u) => [...u.slice(-19), draft]);
    setRedoStack([]);
    setDraft(next);
  };

  const handleUndo = () => {
    if (!undoStack.length) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [draft, ...r]);
    setDraft(prev);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const next = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setUndoStack((u) => [...u, draft]);
    setDraft(next);
  };

  const updateToken = (role: SemanticColorRole, value: string) => {
    commitDraft({
      ...draft,
      isAuto: false,
      tokens: { ...draft.tokens, [role]: value },
    });
  };

  const toggleLock = (role: SemanticColorRole) => {
    commitDraft({
      ...draft,
      lockedRoles: {
        ...draft.lockedRoles,
        [role]: !draft.lockedRoles?.[role],
      },
    });
  };

  const filteredPalettes = useMemo(() => {
    return CURATED_PALETTES.filter((p) => {
      const matchCol =
        collectionFilter === "All" || p.collection === collectionFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCol && matchSearch;
    });
  }, [search, collectionFilter]);

  const contrastChecks = useMemo(() => {
    const t = draft.tokens;
    return [
      {
        label: "Body Text on Background",
        fgRole: "text" as SemanticColorRole,
        fg: t.text,
        bg: t.bg,
        ratio: getContrastRatio(t.text, t.bg),
        suggestion: suggestAccessibleForeground(t.bg),
      },
      {
        label: "Body Text on Surface",
        fgRole: "text" as SemanticColorRole,
        fg: t.text,
        bg: t.surface,
        ratio: getContrastRatio(t.text, t.surface),
        suggestion: suggestAccessibleForeground(t.surface),
      },
      {
        label: "Muted Text on Background",
        fgRole: "muted" as SemanticColorRole,
        fg: t.muted,
        bg: t.bg,
        ratio: getContrastRatio(t.muted, t.bg),
        suggestion: suggestAccessibleForeground(t.bg),
      },
      {
        label: "Primary Button Text",
        fgRole: "primaryFg" as SemanticColorRole,
        fg: t.primaryFg,
        bg: t.primary,
        ratio: getContrastRatio(t.primaryFg, t.primary),
        suggestion: suggestAccessibleForeground(t.primary),
      },
      {
        label: "Accent Text on Accent",
        fgRole: "accentFg" as SemanticColorRole,
        fg: t.accentFg,
        bg: t.accent,
        ratio: getContrastRatio(t.accentFg, t.accent),
        suggestion: suggestAccessibleForeground(t.accent),
      },
    ];
  }, [draft.tokens]);

  const t = draft.tokens;
  const activeRoleMeta =
    ROLE_LABELS.find((r) => r.role === activeRole) || ROLE_LABELS[0];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-lg overflow-hidden">
      {/* Studio Top Bar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-blue-600 text-white">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
              Color Palette Studio
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                {draft.isAuto ? "Auto (AI Picks)" : draft.name}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Define your semantic color system before or after generation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!undoStack.length}
            title="Undo color edit"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!redoStack.length}
            title="Redo color edit"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              commitDraft(
                generateHarmonyTheme(
                  t.primary,
                  "monochromatic",
                  draft.mode === "dark" ? "light" : "dark",
                  draft
                )
              )
            }
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {draft.mode === "dark" ? (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-700" />
            )}
            {draft.mode === "dark" ? "Switch to Light" : "Switch to Dark"}
          </button>

          <button
            type="button"
            onClick={() => {
              commitDraft(DEFAULT_AUTO_THEME);
              onApplyTheme(DEFAULT_AUTO_THEME);
              if (!isPreGeneration) {
                onAutoPick?.();
                onClose?.();
              }
            }}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Skip / Auto
          </button>

          {!isPreGeneration && (
            <>
              <button
                type="button"
                onClick={() => {
                  onApplyTheme(draft);
                  onClose?.();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Apply CSS
              </button>
              {onApplyAndUpgrade && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyAndUpgrade(draft);
                    onClose?.();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Apply &amp; Upgrade AI
                </button>
              )}
            </>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Controls (Left) + Live Component Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 space-y-4">
          {/* Sub-Tabs */}
          <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
            {(
              [
                { id: "library", label: `Palettes (${CURATED_PALETTES.length})` },
                { id: "tokens", label: "Custom Picker & Tokens" },
                { id: "harmony", label: "Harmony Generator" },
                { id: "contrast", label: "WCAG Contrast & Save" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  tab === item.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* TAB 1: PALETTE LIBRARY */}
          {tab === "library" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search palettes (e.g. Minimalist, Luxury, Finance)..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <select
                  value={collectionFilter}
                  onChange={(e) => setCollectionFilter(e.target.value)}
                  className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
                >
                  <option value="All">All 25 Collections</option>
                  {PALETTE_COLLECTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {savedPalettes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">
                    Saved Custom Palettes
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {savedPalettes.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => commitDraft({ ...sp, isAuto: false })}
                        className="text-left p-2.5 rounded-xl border border-blue-200 bg-blue-50/40 hover:border-blue-400 transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900">
                            {sp.name}
                          </span>
                          <div className="flex -space-x-1">
                            {[sp.tokens.bg, sp.tokens.primary, sp.tokens.accent].map(
                              (c, i) => (
                                <span
                                  key={i}
                                  style={{ backgroundColor: c }}
                                  className="w-3.5 h-3.5 rounded-full border border-white"
                                />
                              )
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredPalettes.map((p) => {
                  const selected = !draft.isAuto && draft.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        commitDraft({
                          id: p.id,
                          name: p.name,
                          mode: p.mode,
                          isAuto: false,
                          tokens: p.tokens,
                          lockedRoles: draft.lockedRoles,
                          gradientAngle: draft.gradientAngle ?? 135,
                        })
                      }
                      className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                        selected
                          ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {p.name}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {p.collection}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {p.description}
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        {[
                          p.tokens.bg,
                          p.tokens.surface,
                          p.tokens.primary,
                          p.tokens.secondary,
                          p.tokens.accent,
                          p.tokens.text,
                        ].map((sw, idx) => (
                          <span
                            key={idx}
                            style={{ backgroundColor: sw }}
                            className="w-4 h-4 rounded-md border border-slate-300/80"
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CUSTOM PICKER & ALL 23 SEMANTIC TOKENS */}
          {tab === "tokens" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 space-y-1 max-h-[360px] overflow-y-auto pr-1">
                {ROLE_LABELS.map((r) => {
                  const isLocked = Boolean(draft.lockedRoles?.[r.role]);
                  return (
                    <button
                      key={r.role}
                      type="button"
                      onClick={() => setActiveRole(r.role)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                        activeRole === r.role
                          ? "border-blue-600 bg-blue-50 text-slate-900 font-semibold"
                          : "border-transparent hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          style={{ backgroundColor: t[r.role] }}
                          className="w-3.5 h-3.5 rounded border border-slate-300 shrink-0"
                        />
                        <span className="truncate">{r.label}</span>
                      </span>
                      {isLocked && (
                        <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-7 space-y-3">
                <ColorPicker
                  label={activeRoleMeta.label}
                  value={t[activeRole]}
                  locked={Boolean(draft.lockedRoles?.[activeRole])}
                  onToggleLock={() => toggleLock(activeRole)}
                  onChange={(val) => updateToken(activeRole, val)}
                  recentColors={recentColors}
                  onRecordRecent={(hex) =>
                    setRecentColors((prev) => [
                      hex,
                      ...prev.filter((c) => c !== hex),
                    ].slice(0, 8))
                  }
                />

                {/* Gradient Editor */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>Gradient Editor</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {draft.gradientAngle ?? 135}°
                    </span>
                  </div>
                  <div
                    style={{
                      background: `linear-gradient(${draft.gradientAngle ?? 135}deg, ${t.gradientFrom}, ${t.gradientTo})`,
                    }}
                    className="h-7 rounded-lg border border-slate-200"
                  />
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={draft.gradientAngle ?? 135}
                    onChange={(e) =>
                      commitDraft({
                        ...draft,
                        gradientAngle: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COLOR HARMONY GENERATOR */}
          {tab === "harmony" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ColorPicker
                  label="Base Brand Color"
                  value={harmonyBase}
                  onChange={setHarmonyBase}
                  recentColors={recentColors}
                  onRecordRecent={(hex) =>
                    setRecentColors((prev) => [
                      hex,
                      ...prev.filter((c) => c !== hex),
                    ].slice(0, 8))
                  }
                />
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-800">
                    Harmony Rule
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "complementary", label: "Complementary" },
                        { id: "analogous", label: "Analogous" },
                        { id: "triadic", label: "Triadic" },
                        { id: "split_complementary", label: "Split Comp." },
                        { id: "tetradic", label: "Tetradic" },
                        { id: "monochromatic", label: "Monochromatic" },
                      ] as const
                    ).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setHarmonyType(h.id)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                          harmonyType === h.id
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>

                  <div className="text-[11px] text-slate-500">
                    Locked roles (
                    {
                      Object.values(draft.lockedRoles || {}).filter(Boolean)
                        .length
                    }
                    ) are preserved automatically.
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      commitDraft(
                        generateHarmonyTheme(
                          harmonyBase,
                          harmonyType,
                          draft.mode === "dark" ? "dark" : "light",
                          draft
                        )
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4" /> Generate Harmonious Palette
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: WCAG CONTRAST & SAVE */}
          {tab === "contrast" && (
            <div className="space-y-3">
              <div className="space-y-2">
                {contrastChecks.map((c, idx) => {
                  const passAA = c.ratio >= 4.5;
                  const passLarge = c.ratio >= 3;
                  return (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: c.bg, color: c.fg }}
                          className="px-2 py-0.5 rounded font-bold border border-slate-300 text-[11px]"
                        >
                          Aa
                        </span>
                        <span className="font-medium text-slate-800">
                          {c.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-600">
                          {c.ratio}:1
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            passAA
                              ? "bg-emerald-100 text-emerald-800"
                              : passLarge
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {passAA ? "AA Pass" : passLarge ? "AA Large" : "Fail"}
                        </span>
                        {!passAA && (
                          <button
                            type="button"
                            onClick={() => updateToken(c.fgRole, c.suggestion)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                            Use {c.suggestion}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200 flex gap-2">
                <input
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Custom palette name (e.g. My Brand Light)"
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!saveName.trim()) return;
                    onSavePalette({
                      ...draft,
                      id: `saved-${Date.now()}`,
                      name: saveName.trim(),
                      isAuto: false,
                    });
                    setSaveName("");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> Save Palette
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Interactive Component Sample Preview */}
        <div
          style={{ backgroundColor: t.bg, color: t.text }}
          className="lg:col-span-5 p-4 flex flex-col justify-between gap-4 transition-colors"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: t.muted }}>LIVE THEME PREVIEW</span>
              <span
                style={{ backgroundColor: t.secondary, color: t.secondaryFg }}
                className="px-2 py-0.5 rounded-full font-medium"
              >
                {draft.mode.toUpperCase()}
              </span>
            </div>

            {/* Mini Navbar */}
            <div
              style={{
                backgroundColor: t.surface,
                borderColor: t.border,
              }}
              className="rounded-xl border px-3 py-2 flex items-center justify-between"
            >
              <span className="text-xs font-bold">BrandKit</span>
              <div className="flex items-center gap-3 text-[11px]" style={{ color: t.muted }}>
                <span>Features</span>
                <span>Pricing</span>
                <span
                  style={{ backgroundColor: t.primary, color: t.primaryFg }}
                  className="px-2.5 py-1 rounded-lg font-semibold"
                >
                  Get Started
                </span>
              </div>
            </div>

            {/* Mini Heading & Card */}
            <div
              style={{
                backgroundColor: t.surface,
                borderColor: t.border,
              }}
              className="rounded-xl border p-4 space-y-3"
            >
              <div className="space-y-1">
                <h4 className="text-base font-bold tracking-tight">
                  Design System Ready
                </h4>
                <p style={{ color: t.muted }} className="text-xs leading-relaxed">
                  Headings, surfaces, forms, and interactive states update live.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  style={{ backgroundColor: t.primary, color: t.primaryFg }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Primary CTA
                </button>
                <button
                  type="button"
                  style={{
                    backgroundColor: t.secondary,
                    color: t.secondaryFg,
                    borderColor: t.border,
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border"
                >
                  Secondary
                </button>
                <span
                  style={{ backgroundColor: t.accent, color: t.accentFg }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Accent
                </span>
              </div>

              <input
                readOnly
                value="Input preview (focus ring & border)"
                style={{
                  backgroundColor: t.inputBg,
                  borderColor: t.border,
                  color: t.text,
                }}
                className="w-full px-3 py-1.5 rounded-lg border text-xs"
              />

              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-white">
                <span style={{ backgroundColor: t.success }} className="px-2 py-0.5 rounded-full">
                  Success
                </span>
                <span style={{ backgroundColor: t.warning }} className="px-2 py-0.5 rounded-full">
                  Warning
                </span>
                <span style={{ backgroundColor: t.danger }} className="px-2 py-0.5 rounded-full">
                  Danger
                </span>
                <span style={{ backgroundColor: t.info }} className="px-2 py-0.5 rounded-full">
                  Info
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              background: `linear-gradient(${draft.gradientAngle ?? 135}deg, ${t.gradientFrom}, ${t.gradientTo})`,
              color: t.primaryFg,
            }}
            className="rounded-xl p-3 text-xs font-semibold flex items-center justify-between"
          >
            <span>Gradient Token Preview</span>
            <span className="font-mono text-[10px] opacity-90">
              {t.gradientFrom} → {t.gradientTo}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
