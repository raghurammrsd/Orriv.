"use client";

import React, { useMemo, useState } from "react";
import {
  Box,
  Cpu,
  FileDiff,
  GitBranch,
  Globe,
  Layers,
  Palette,
  Plug,
  Rocket,
  RotateCcw,
  Sparkles,
  Type,
  Waves,
  X,
} from "lucide-react";
import type { GeneratedFiles, ProjectVersion, ThemeConfig } from "@/lib/types";
import type { LiveDomAudit } from "@/lib/quality/quality-types";
import { creativeFxToCss, type CreativeFxConfig } from "@/components/SandpackPreview";
import { themeToCssVariables } from "@/lib/colorMath";
import {
  auditSeoPerfA11y,
  buildDependencyGraph,
  buildSitemapXml,
  buildStructuredDataJson,
  computeSimpleDiff,
  fetchGithubRepoFiles,
  generateApiClientCode,
  parseFigmaTokensToTheme,
  pushFilesToGithub,
  type ApiEndpointConfig,
  type SeoConfig,
} from "@/lib/studioTools";

export type SuiteTab = "diff" | "graph" | "seo" | "integrations" | "creative" | "deploy";

interface Props {
  open: boolean;
  initialTab?: SuiteTab;
  versions: ProjectVersion[];
  activeVersionIdx: number;
  currentFiles: GeneratedFiles | null;
  themeConfig: ThemeConfig;
  creativeFx: CreativeFxConfig;
  domAudit: LiveDomAudit | null;
  seoConfig: SeoConfig;
  pendingAiDiff: {
    summary: string;
    files: GeneratedFiles;
  } | null;
  onChangeCreativeFx: (next: CreativeFxConfig) => void;
  onExportZip: () => void;
  onChangeSeo: (next: SeoConfig) => void;
  onApplyPendingAiDiff: () => void;
  onDiscardPendingAiDiff: () => void;
  onUndoToVersion: (idx: number) => void;
  onInjectFiles: (files: GeneratedFiles, summary: string) => void;
  onApplyTheme: (theme: ThemeConfig) => void;
  onRunPrompt: (prompt: string) => void;
  onClose: () => void;
}

export default function StudioSuiteModal({
  open,
  initialTab = "diff",
  versions,
  activeVersionIdx,
  currentFiles,
  themeConfig,
  creativeFx,
  domAudit,
  seoConfig,
  pendingAiDiff,
  onChangeCreativeFx,
  onExportZip,
  onChangeSeo,
  onApplyPendingAiDiff,
  onDiscardPendingAiDiff,
  onUndoToVersion,
  onInjectFiles,
  onApplyTheme,
  onRunPrompt,
  onClose,
}: Props) {
  const [tab, setTab] = useState<SuiteTab>(pendingAiDiff ? "diff" : initialTab);
  const [cmpA, setCmpA] = useState(Math.max(0, activeVersionIdx - 1));
  const [cmpB, setCmpB] = useState(Math.max(0, activeVersionIdx));
  const [endpoints, setEndpoints] = useState<ApiEndpointConfig[]>([
    {
      id: "1",
      name: "fetchUsers",
      method: "GET",
      url: "https://jsonplaceholder.typicode.com/users",
    },
  ]);
  const [figmaJson, setFigmaJson] = useState(
    '{\n  "name": "Figma Brand System",\n  "primary": "#2563eb",\n  "bg": "#ffffff",\n  "surface": "#f8fafc",\n  "accent": "#0ea5e9"\n}'
  );
  const [ghRepo, setGhRepo] = useState("");
  const [ghBranch, setGhBranch] = useState("main");
  const [ghToken, setGhToken] = useState("");
  const [ghMsg, setGhMsg] = useState("feat: update from Orriv");
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    if (pendingAiDiff) setTab("diff");
  }, [pendingAiDiff]);

  const graphNodes = useMemo(
    () => (currentFiles ? buildDependencyGraph(currentFiles) : []),
    [currentFiles]
  );

  const audit = useMemo(
    () =>
      currentFiles
        ? auditSeoPerfA11y(currentFiles, seoConfig, themeConfig, domAudit)
        : null,
    [currentFiles, seoConfig, themeConfig, domAudit]
  );

  const diffPreviewFile = useMemo(() => {
    if (pendingAiDiff) {
      const firstKey = Object.keys(pendingAiDiff.files)[0];
      if (!firstKey) return null;
      return {
        path: firstKey,
        lines: computeSimpleDiff(
          currentFiles?.[firstKey] || "",
          pendingAiDiff.files[firstKey] || ""
        ),
      };
    }
    const verA = versions[cmpA];
    const verB = versions[cmpB];
    if (!verA || !verB) return null;
    const firstKey =
      Object.keys(verB.files).find((k) => verA.files[k] !== verB.files[k]) ||
      Object.keys(verB.files)[0];
    if (!firstKey) return null;
    return {
      path: firstKey,
      lines: computeSimpleDiff(verA.files[firstKey] || "", verB.files[firstKey] || ""),
    };
  }, [pendingAiDiff, currentFiles, versions, cmpA, cmpB]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-bold text-slate-900">
              Orriv Engineering &amp; Creative Suite
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2 border-b border-slate-100 bg-slate-50 flex flex-wrap gap-1.5">
          {(
            [
              { id: "diff", label: "Diff & Versions", icon: FileDiff },
              { id: "graph", label: "Dependency Graph", icon: Layers },
              { id: "seo", label: "SEO / Perf / A11y", icon: Globe },
              { id: "integrations", label: "APIs, Figma & GitHub", icon: Plug },
              { id: "creative", label: "3D & Creative FX", icon: Box },
              { id: "deploy", label: "Deploy", icon: Rocket },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition ${
                tab === id
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {statusNote && (
            <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-center justify-between">
              <span>{statusNote}</span>
              <button
                type="button"
                onClick={() => setStatusNote(null)}
                className="text-blue-600 font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {tab === "diff" && (
            <div className="space-y-4">
              {pendingAiDiff && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-amber-900">
                      AI Change Preview Ready (Review Before Applying)
                    </div>
                    <div className="text-xs text-amber-800">
                      {pendingAiDiff.summary} — Modified:{" "}
                      {Object.keys(pendingAiDiff.files).join(", ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onDiscardPendingAiDiff}
                      className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-medium text-amber-900 cursor-pointer"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPendingAiDiff();
                        onClose();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer"
                    >
                      Apply Changes
                    </button>
                  </div>
                </div>
              )}

              {/* Design Version Comparison + Undo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Compare Versions
                    </span>
                    {activeVersionIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => onUndoToVersion(activeVersionIdx - 1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Undo Last AI Change
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={cmpA}
                      onChange={(e) => setCmpA(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {versions.map((v, i) => (
                        <option key={v.id} value={i}>
                          {v.label}: {v.prompt.slice(0, 28)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={cmpB}
                      onChange={(e) => setCmpB(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {versions.map((v, i) => (
                        <option key={v.id} value={i}>
                          {v.label}: {v.prompt.slice(0, 28)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {versions[cmpA] && versions[cmpB] && (
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-2 gap-3 text-xs">
                    {[versions[cmpA], versions[cmpB]].map((ver, idx) => (
                      <div key={ver.id} className="space-y-1">
                        <div className="font-bold text-slate-900">
                          {idx === 0 ? "Baseline" : "Target"} ({ver.label})
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {Object.keys(ver.files).length} files ·{" "}
                          {ver.theme?.name || "Auto"}
                        </div>
                        {ver.theme?.tokens && (
                          <div className="flex gap-1 pt-1">
                            {[
                              ver.theme.tokens.bg,
                              ver.theme.tokens.surface,
                              ver.theme.tokens.primary,
                              ver.theme.tokens.accent,
                            ].map((c, j) => (
                              <span
                                key={j}
                                style={{ backgroundColor: c }}
                                className="w-4 h-4 rounded border border-slate-300"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Code Diff Viewer */}
              {diffPreviewFile ? (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 font-mono text-xs font-semibold text-slate-800">
                    Code Diff: {diffPreviewFile.path}
                  </div>
                  <div className="max-h-72 overflow-y-auto font-mono text-[11px] bg-slate-950 text-slate-200 p-3 space-y-0.5">
                    {diffPreviewFile.lines.map((l, idx) => (
                      <div
                        key={idx}
                        className={
                          l.type === "add"
                            ? "bg-emerald-950/60 text-emerald-300 px-1.5"
                            : l.type === "del"
                              ? "bg-rose-950/60 text-rose-300 px-1.5"
                              : "text-slate-400 px-1.5"
                        }
                      >
                        {l.type === "add" ? "+ " : l.type === "del" ? "- " : "  "}
                        {l.text}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                  Generate at least one version to inspect diffs or compare versions.
                </div>
              )}
            </div>
          )}

          {tab === "graph" && (
            <div className="space-y-3">
              <div className="text-xs text-slate-600">
                Visualizes module relationships and imports across your active project files.
              </div>
              {graphNodes.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                  No project files yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {graphNodes.map((n) => (
                    <div
                      key={n.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-blue-700">
                          {n.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {n.lines} lines
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Imports ({n.imports.length}):
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {n.imports.length > 0 ? (
                          n.imports.map((imp) => (
                            <span
                              key={imp}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-700"
                            >
                              → {imp.replace(/^\//, "")}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            Leaf module
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "seo" && (
            <div className="space-y-4">
              {audit && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: "SEO Score", score: audit.seoScore, findings: audit.seoFindings },
                    { label: "Performance", score: audit.perfScore, findings: audit.perfFindings },
                    { label: "Accessibility", score: audit.a11yScore, findings: audit.a11yFindings },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                        <span>{card.label}</span>
                        <span className="font-mono text-blue-600">
                          {card.score}/100
                        </span>
                      </div>
                      {card.findings.length === 0 ? (
                        <div className="text-[11px] text-emerald-700">
                          All checks passed cleanly.
                        </div>
                      ) : (
                        <ul className="text-[11px] text-amber-800 space-y-0.5 list-disc pl-4">
                          {card.findings.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    SEO Page Title
                  </label>
                  <input
                    type="text"
                    value={seoConfig.title}
                    onChange={(e) =>
                      onChangeSeo({ ...seoConfig, title: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Canonical Site URL
                  </label>
                  <input
                    type="text"
                    value={seoConfig.siteUrl}
                    onChange={(e) =>
                      onChangeSeo({ ...seoConfig, siteUrl: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Meta Description
                </label>
                <textarea
                  rows={2}
                  value={seoConfig.description}
                  onChange={(e) =>
                    onChangeSeo({ ...seoConfig, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50">
                  <div className="text-[11px] font-bold text-slate-700 mb-1">
                    sitemap.xml (Included in Export ZIP)
                  </div>
                  <pre className="text-[10px] font-mono text-slate-600 overflow-x-auto">
                    {buildSitemapXml(seoConfig)}
                  </pre>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50">
                  <div className="text-[11px] font-bold text-slate-700 mb-1">
                    JSON-LD Structured Data
                  </div>
                  <pre className="text-[10px] font-mono text-slate-600 overflow-x-auto">
                    {buildStructuredDataJson(seoConfig)}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === "integrations" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Live API Integration */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Plug className="w-4 h-4 text-blue-600" /> Live API Integration
                </div>
                {endpoints.map((ep, idx) => (
                  <div key={ep.id} className="space-y-1.5 p-2 rounded-lg bg-white border border-slate-200">
                    <div className="flex gap-1.5">
                      <select
                        value={ep.method}
                        onChange={(e) =>
                          setEndpoints((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, method: e.target.value as "GET" | "POST" }
                                : x
                            )
                          )
                        }
                        className="rounded border border-slate-200 px-1.5 py-1 text-[11px] font-mono"
                      >
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                      </select>
                      <input
                        type="text"
                        value={ep.name}
                        onChange={(e) =>
                          setEndpoints((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, name: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Function name"
                        className="flex-1 rounded border border-slate-200 px-2 py-1 text-[11px]"
                      />
                    </div>
                    <input
                      type="text"
                      value={ep.url}
                      onChange={(e) =>
                        setEndpoints((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, url: e.target.value } : x
                          )
                        )
                      }
                      placeholder="https://api.example.com/data"
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] font-mono"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const code = generateApiClientCode(endpoints);
                    onInjectFiles({ "/apiClient.ts": code }, "Added /apiClient.ts REST integration");
                    setStatusNote("Injected /apiClient.ts into your active project.");
                  }}
                  disabled={!currentFiles}
                  className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  Inject /apiClient.ts
                </button>
              </div>

              {/* Figma Design Import */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Palette className="w-4 h-4 text-purple-600" /> Design Import (Figma Tokens)
                </div>
                <textarea
                  rows={6}
                  value={figmaJson}
                  onChange={(e) => setFigmaJson(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const { theme, summary } = parseFigmaTokensToTheme(
                        figmaJson,
                        themeConfig
                      );
                      onApplyTheme(theme);
                      setStatusNote(summary);
                    } catch (err) {
                      setStatusNote(
                        err instanceof Error ? err.message : "Invalid Figma JSON"
                      );
                    }
                  }}
                  className="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Import Figma Tokens to Color Studio
                </button>
              </div>

              {/* GitHub Sync */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <GitBranch className="w-4 h-4 text-slate-800" /> GitHub Sync
                </div>
                <input
                  type="text"
                  value={ghRepo}
                  onChange={(e) => setGhRepo(e.target.value)}
                  placeholder="owner/repo (e.g. vercel/commerce)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={ghBranch}
                    onChange={(e) => setGhBranch(e.target.value)}
                    placeholder="main"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
                  />
                  <input
                    type="password"
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                    placeholder="GitHub PAT (for push)"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={ghMsg}
                  onChange={(e) => setGhMsg(e.target.value)}
                  placeholder="Commit message"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={busy || !ghRepo.trim()}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const imported = await fetchGithubRepoFiles(
                          ghRepo,
                          ghBranch,
                          ghToken
                        );
                        onInjectFiles(
                          imported,
                          `Imported ${Object.keys(imported).length} files from ${ghRepo}`
                        );
                        setStatusNote(
                          `Imported ${Object.keys(imported).length} files from ${ghRepo}`
                        );
                      } catch (err) {
                        setStatusNote(
                          err instanceof Error ? err.message : "Import failed"
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium cursor-pointer"
                  >
                    Import Repo
                  </button>
                  <button
                    type="button"
                    disabled={
                      busy || !ghRepo.trim() || !ghToken.trim() || !currentFiles
                    }
                    onClick={async () => {
                      if (!currentFiles) return;
                      setBusy(true);
                      try {
                        const extraFiles: Record<string, string> = {
                          "src/main.tsx": `import React from "react";\nimport { createRoot } from "react-dom/client";\nimport "./theme.css";\nimport App from "./App";\n\ncreateRoot(document.getElementById("root")!).render(<App />);\n`,
                          "src/theme.css": `${themeToCssVariables(themeConfig)}\n${creativeFxToCss(creativeFx)}`,
                          "src/assets.ts": `export const ASSETS: Record<string, string> = {};\n`,
                          "index.html": `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${(seoConfig.title || "Orriv App").replace(/</g, "&lt;")}</title>\n    <script src="https://cdn.tailwindcss.com"></script>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`,
                          "vite.config.ts": `import { defineConfig } from "vite";\nimport react from "@vitejs/plugin-react";\n\nexport default defineConfig({ plugins: [react()] });\n`,
                          "vercel.json": JSON.stringify({ rewrites: [{ source: "/(.*)", destination: "/index.html" }] }, null, 2),
                          "tsconfig.json": JSON.stringify({ compilerOptions: { target: "ES2020", lib: ["ES2020", "DOM", "DOM.Iterable"], module: "ESNext", skipLibCheck: true, moduleResolution: "bundler", allowImportingTsExtensions: true, resolveJsonModule: true, isolatedModules: true, noEmit: true, jsx: "react-jsx", strict: true }, include: ["src"] }, null, 2),
                          "package.json": JSON.stringify({ name: "orriv-app", version: "0.1.0", private: true, type: "module", scripts: { dev: "vite", build: "tsc && vite build", preview: "vite preview" }, dependencies: { react: "^18.3.1", "react-dom": "^18.3.1", "lucide-react": "^0.453.0", three: "^0.170.0", animejs: "^3.2.2", "react-aria-components": "^1.5.0" }, devDependencies: { "@types/react": "^18.3.12", "@types/react-dom": "^18.3.1", "@types/three": "^0.170.0", "@types/animejs": "^3.1.13", "@vitejs/plugin-react": "^4.3.4", typescript: "^5.6.3", vite: "^5.4.11" } }, null, 2),
                        };
                        const count = await pushFilesToGithub({
                          repo: ghRepo,
                          branch: ghBranch,
                          token: ghToken,
                          commitMessage: ghMsg,
                          files: currentFiles,
                          extraFiles,
                        });
                        setStatusNote(
                          `Committed & pushed ${count} file(s) to ${ghRepo}@${ghBranch}`
                        );
                      } catch (err) {
                        setStatusNote(
                          err instanceof Error ? err.message : "Push failed"
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                  >
                    Commit &amp; Push
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "creative" && (
            <div className="space-y-4">
              {/* Instant 0ms Live Creative FX Controls (Zero Tokens) */}
              <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Instant Zero-Prompt Background FX (0ms Live Preview + Export ZIP)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Toggle atmospheric effects instantly without spending AI tokens
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600 font-medium">Intensity</span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={creativeFx.intensity}
                      onChange={(e) =>
                        onChangeCreativeFx({
                          ...creativeFx,
                          intensity: Number(e.target.value),
                        })
                      }
                      className="w-24"
                    />
                    <span className="font-mono text-[11px] text-slate-700">
                      {creativeFx.intensity}%
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "meshGlow", label: "Mesh Gradient Glow" },
                      { key: "cyberGrid", label: "Architectural Cyber Grid" },
                      { key: "filmGrain", label: "Editorial Film Grain" },
                    ] as const
                  ).map((fxItem) => (
                    <button
                      key={fxItem.key}
                      type="button"
                      onClick={() =>
                        onChangeCreativeFx({
                          ...creativeFx,
                          [fxItem.key]: !creativeFx[fxItem.key],
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition ${
                        creativeFx[fxItem.key]
                          ? "bg-blue-600 border-blue-600 text-white shadow-xs"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {creativeFx[fxItem.key] ? "✓ " : ""}
                      {fxItem.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    title: "3D Web Studio",
                    icon: Box,
                    desc: "Interactive Particle3DCanvas, Orbiting3DRings, spatial lighting & camera tilt showcase.",
                    prompt:
                      "Add a prominent interactive 3D visual showcase section at the top of the active view using <Particle3DCanvas />, <Orbiting3DRings />, and <Floating3DCard> with interactive hover tilt while preserving all existing data and Color Studio tokens.",
                  },
                  {
                    title: "Scroll Storytelling",
                    icon: Waves,
                    desc: "ScrollProgressBar, ParallaxSection layers, and staggered Reveal transitions.",
                    prompt:
                      "Add <ScrollProgressBar /> at the top, wrap major sections in <ParallaxSection> and staggered <Reveal variant=\"fade-up\" | \"blur-in\"> transitions, and add generous vertical breathing room (py-8 space-y-8) so scroll storytelling is clearly visible.",
                  },
                  {
                    title: "Typography Playground",
                    icon: Type,
                    desc: "Dramatic variable display type ('Syne' / 'Oswald' / 'Playfair Display') with AnimatedGradientText.",
                    prompt:
                      "Upgrade all primary headings to dramatic oversized display typography ('Syne' or 'Playfair Display') with tight tracking and <AnimatedGradientText> focal highlights on key metrics/titles.",
                  },
                  {
                    title: "Background Effects Studio",
                    icon: Cpu,
                    desc: "MeshGradientBg, AuroraHero, CyberGridBg, MeteorsBg, and subtle GrainOverlay textures.",
                    prompt:
                      "Wrap the main workspace in <MeshGradientBg> + <CyberGridBg> + <GrainOverlay /> and make cards slightly translucent (bg-[var(--surface)]/80 backdrop-blur-md) instead of opaque solid backgrounds so the atmospheric mesh and grid effects are clearly visible.",
                  },
                ].map(({ title, icon: Icon, desc, prompt }) => (
                  <div
                    key={title}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <Icon className="w-4 h-4 text-blue-600" />
                        {title}
                      </div>
                      <p className="text-[11px] text-slate-600">{desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onRunPrompt(prompt);
                        onClose();
                      }}
                      className="py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer self-start"
                    >
                      Apply {title}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "deploy" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Production-Ready Export &amp; 1-Command Deploy
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Your Export ZIP includes Vite, React 18, TypeScript, Tailwind CSS, vercel.json, netlify.toml, sitemap.xml, and structured-data.json.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onExportZip}
                  disabled={!currentFiles}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  Download Production ZIP
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    host: "Vercel (Recommended)",
                    cmd: "npm install && npx vercel --prod",
                    note: "Pre-configured via included vercel.json SPA rewrite.",
                  },
                  {
                    host: "Netlify",
                    cmd: "npm install && npm run build && npx netlify deploy --prod --dir=dist",
                    note: "Pre-configured via included netlify.toml.",
                  },
                  {
                    host: "Cloudflare Pages",
                    cmd: "npm install && npm run build && npx wrangler pages deploy dist",
                    note: "Static Vite output ready for edge CDN.",
                  },
                ].map((d) => (
                  <div
                    key={d.host}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2"
                  >
                    <div className="font-bold text-slate-900">{d.host}</div>
                    <p className="text-[11px] text-slate-500">{d.note}</p>
                    <pre className="p-2 rounded-lg bg-slate-950 text-emerald-300 font-mono text-[10px] overflow-x-auto">
                      {d.cmd}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
