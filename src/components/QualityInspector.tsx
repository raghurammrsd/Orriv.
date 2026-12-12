"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import type {
  BrowserTestReport,
  QualityIssue,
  QualityIterationSnapshot,
  QualityReport,
  QualityStatus,
} from "@/lib/quality/quality-types";

interface Props {
  report: QualityReport | null;
  status: QualityStatus;
  snapshots: QualityIterationSnapshot[];
  browserTestReport: BrowserTestReport | null;
  visionCritique: string | null;
  isRunningLoop: boolean;
  isRunningBrowserTest: boolean;
  isRunningVisionCritique: boolean;
  onInspect: () => void;
  onRunBrowserTest: () => void;
  onRunVisionCritique: () => void;
  onRunLoop: () => void;
  onFixSelected: (issues: QualityIssue[]) => void;
  onRollbackVersion: (versionIdx: number) => void;
}

const SEVERITY_BADGE: Record<string, string> = {
  CRITICAL: "bg-rose-100 text-rose-800 border-rose-200",
  HIGH: "bg-amber-100 text-amber-800 border-amber-200",
  MEDIUM: "bg-blue-100 text-blue-800 border-blue-200",
  LOW: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function QualityInspector({
  report,
  status,
  snapshots,
  browserTestReport,
  visionCritique,
  isRunningLoop,
  isRunningBrowserTest,
  isRunningVisionCritique,
  onInspect,
  onRunBrowserTest,
  onRunVisionCritique,
  onRunLoop,
  onFixSelected,
  onRollbackVersion,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  const toggleIssue = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectedIssues =
    report?.issues.filter((i) => selectedIds[i.id]) || [];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-xs">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                AI Website Quality Inspector
              </h2>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  status === "Passed"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : status === "Issues detected" || status === "Needs attention"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                {status}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {report?.visionStatus ||
                "Multi-layer compilation, responsive, interaction & DOM geometry inspection"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onInspect}
            disabled={isRunningLoop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" /> Inspect Code
          </button>
          <button
            type="button"
            onClick={onRunBrowserTest}
            disabled={isRunningLoop || isRunningBrowserTest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50 text-xs font-medium text-slate-800 transition cursor-pointer"
          >
            {isRunningBrowserTest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            ) : (
              <Play className="w-3.5 h-3.5 text-emerald-600" />
            )}
            {isRunningBrowserTest ? "Testing DOM..." : "Run Browser Test"}
          </button>
          {browserTestReport?.screenshotDataUrl && (
            <button
              type="button"
              onClick={onRunVisionCritique}
              disabled={isRunningVisionCritique}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 disabled:opacity-50 text-xs font-medium text-purple-800 transition cursor-pointer"
            >
              {isRunningVisionCritique ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {isRunningVisionCritique ? "Critiquing..." : "Vision AI Critique"}
            </button>
          )}
          <button
            type="button"
            onClick={onRunLoop}
            disabled={isRunningLoop || !report || report.issues.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-semibold text-white transition cursor-pointer shadow-xs"
          >
            {isRunningLoop ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            {isRunningLoop ? "Running Quality Loop..." : "Run Quality Loop (Max 3)"}
          </button>
        </div>
      </div>

      {report ? (
        <>
          {/* Score + Live DOM Telemetry */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Overall Quality Score
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-slate-900 tabular-nums">
                  {report.overallScore}
                </span>
                <span className="text-sm text-slate-500">/ 100</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                  {report.criticalCount} Critical
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                  {report.highCount} High
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  {report.mediumCount} Medium
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                  {report.lowCount} Low
                </span>
              </div>
            </div>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span>9-Dimension Weighted Audit</span>
                {report.domAudit && (
                  <span className="text-slate-600 font-mono normal-case">
                    DOM: {report.domAudit.viewportWidth}px ·{" "}
                    {report.domAudit.hasHorizontalOverflow
                      ? `OVERFLOW (${report.domAudit.scrollWidth}px)`
                      : "0 overflow"}{" "}
                    · {report.domAudit.interactiveControls} controls
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {report.dimensions.map((d) => {
                  const pct = Math.round((d.score / d.weight) * 100);
                  return (
                    <div
                      key={d.key}
                      className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-800 truncate">
                          {d.label}
                        </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {d.score}/{d.weight}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 85
                              ? "bg-emerald-500"
                              : pct >= 65
                                ? "bg-blue-500"
                                : "bg-amber-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {d.notes}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detected Issues */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">
                Detected Issues ({report.issues.length})
              </h3>
              {selectedIssues.length > 0 && (
                <button
                  type="button"
                  onClick={() => onFixSelected(selectedIssues)}
                  disabled={isRunningLoop}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                >
                  <Wrench className="w-3 h-3" /> Apply Selected Fixes (
                  {selectedIssues.length})
                </button>
              )}
            </div>

            {report.issues.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  All deterministic compilation, responsive, interaction, and DOM
                  geometry checks passed with zero issues detected.
                </span>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {report.issues.map((issue) => (
                  <label
                    key={issue.id}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selectedIds[issue.id])}
                      onChange={() => toggleIssue(issue.id)}
                      className="mt-1 rounded border-slate-300"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            SEVERITY_BADGE[issue.severity]
                          }`}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                          {issue.category}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {issue.affectedFile} · {issue.viewport}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ({issue.confidence})
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-900">
                        {issue.description}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        <span className="font-semibold">Fix:</span>{" "}
                        {issue.recommendedFix}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Real Browser Test Results & Screenshot */}
          {browserTestReport && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  Real Browser Test Report ({browserTestReport.viewportWidth}px)
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    Links: {browserTestReport.linksTested}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    Buttons clicked: {browserTestReport.buttonsClicked} ({browserTestReport.interactiveChanges} state changes)
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border ${
                      browserTestReport.brokenLinks.length === 0 &&
                      browserTestReport.jsErrors.length === 0
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                  >
                    {browserTestReport.brokenLinks.length} broken links ·{" "}
                    {browserTestReport.jsErrors.length} JS errors
                  </span>
                </div>
              </div>
              {(browserTestReport.brokenLinks.length > 0 ||
                browserTestReport.jsErrors.length > 0) && (
                <ul className="text-[11px] text-rose-700 list-disc pl-4 space-y-0.5">
                  {browserTestReport.brokenLinks.map((b, i) => (
                    <li key={`bl-${i}`}>{b}</li>
                  ))}
                  {browserTestReport.jsErrors.map((e, i) => (
                    <li key={`je-${i}`}>JS Error: {e}</li>
                  ))}
                </ul>
              )}
              {browserTestReport.screenshotDataUrl && (
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    Captured Rendered Screenshot
                  </div>
                  <img
                    src={browserTestReport.screenshotDataUrl}
                    alt="Captured browser test screenshot"
                    className="w-full max-h-60 object-contain rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              )}
              {visionCritique && (
                <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-xs text-purple-950 whitespace-pre-wrap leading-relaxed">
                  <div className="font-bold text-purple-900 mb-1">
                    Vision AI Visual Critique
                  </div>
                  {visionCritique}
                </div>
              )}
            </div>
          )}

          {/* Before & After Comparison History */}
          {snapshots.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Before &amp; After Quality Iterations
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {snapshots.map((snap) => (
                  <div
                    key={snap.timestamp}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        <span>Pass #{snap.iteration}</span>
                        <span className="font-mono text-emerald-700">
                          {snap.beforeScore} → {snap.afterScore}/100
                        </span>
                        {snap.regressionDetected && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                            <AlertTriangle className="w-3 h-3" /> Reverted
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Resolved {snap.resolvedCount} issue(s) · Modified:{" "}
                        {snap.modifiedFiles.join(", ")}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRollbackVersion(snap.preVersionIdx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-medium text-slate-700 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Rollback
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="p-6 text-center text-xs text-slate-500">
          Click <strong>Inspect Website</strong> to run a full multi-layer audit
          on the active version.
        </div>
      )}
    </div>
  );
}
