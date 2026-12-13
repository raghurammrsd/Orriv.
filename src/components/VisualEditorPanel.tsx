"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  MousePointerClick,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  PageSectionInfo,
  VisualEditPatch,
  VisualElementInfo,
} from "@/lib/visualEditorSync";
import type { UploadedMediaAsset } from "@/lib/types";
import { resolveTopicImages } from "@/lib/imageResolver";

interface Props {
  selectedElement: VisualElementInfo | null;
  sections: PageSectionInfo[];
  pendingPatchCount: number;
  uploadedMedia: UploadedMediaAsset[];
  onPatchElement: (obId: string, patch: Partial<VisualEditPatch>) => void;
  onMoveElement: (obId: string, direction: "up" | "down") => void;
  onSectionAction: (
    obId: string,
    action: "up" | "down" | "toggle" | "scroll"
  ) => void;
  onSaveToSource: () => void;
  isSaving?: boolean;
  onDiscard: () => void;
  onClose: () => void;
  onRedesignSection?: (sectionLabel: string, instruction: string) => void;
  isGenerating?: boolean;
}

export default function VisualEditorPanel({
  selectedElement,
  sections,
  pendingPatchCount,
  uploadedMedia,
  onPatchElement,
  onMoveElement,
  onSectionAction,
  onSaveToSource,
  isSaving = false,
  onDiscard,
  onClose,
  onRedesignSection,
  isGenerating = false,
}: Props) {
  const [tab, setTab] = useState<"element" | "sections">(
    selectedElement ? "element" : "sections"
  );
  const [imgQuery, setImgQuery] = useState("");
  const [imgResults, setImgResults] = useState<string[]>([]);
  const [imgSearching, setImgSearching] = useState(false);
  const [aiSectionTarget, setAiSectionTarget] = useState<string | null>(null);
  const [aiSectionInstruction, setAiSectionInstruction] = useState("");

  const handleSearchImages = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? imgQuery).trim();
    if (!q || imgSearching) return;
    setImgSearching(true);
    try {
      const urls = await resolveTopicImages(q, 6);
      setImgResults(urls);
    } catch {
      setImgResults([]);
    } finally {
      setImgSearching(false);
    }
  };

  React.useEffect(() => {
    if (selectedElement) {
      setTab("element");
      if (selectedElement.tagName === "img" || Boolean(selectedElement.src)) {
        const cleanQuery =
          selectedElement.text?.trim() || "modern interior architecture";
        setImgQuery(cleanQuery);
        void handleSearchImages(cleanQuery);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedElement?.obId, selectedElement]);

  return (
    <aside className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-3 shadow-xs h-full max-h-[calc(100vh-150px)] overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-1.5">
          <MousePointerClick className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold text-slate-900">
            Visual Editor
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Exit Visual Edit Mode"
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setTab("element")}
          className={`py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === "element"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600"
          }`}
        >
          <MousePointerClick className="w-3.5 h-3.5" /> Element
        </button>
        <button
          type="button"
          onClick={() => setTab("sections")}
          className={`py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
            tab === "sections"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600"
          }`}
        >
          <Layers className="w-3.5 h-3.5" /> Sections ({sections.length})
        </button>
      </div>

      {tab === "element" ? (
        selectedElement ? (
          <div className="space-y-3 flex-1">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 font-mono text-[11px] font-semibold text-blue-700">
                &lt;{selectedElement.tagName}&gt;
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {selectedElement.obId}
              </span>
            </div>

            {selectedElement.tagName !== "img" && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Text Content
                </label>
                <textarea
                  rows={3}
                  value={selectedElement.text}
                  onChange={(e) =>
                    onPatchElement(selectedElement.obId, {
                      text: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            {selectedElement.tagName === "img" && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-700">
                  Image Source URL
                </label>
                <input
                  type="text"
                  value={selectedElement.src || ""}
                  onChange={(e) =>
                    onPatchElement(selectedElement.obId, {
                      src: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
                {uploadedMedia.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {uploadedMedia.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onPatchElement(selectedElement.obId, {
                            src: m.dataUrl,
                          })
                        }
                        className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 cursor-pointer"
                      >
                        Use {m.key}
                      </button>
                    ))}
                  </div>
                )}
                <div className="pt-1.5 space-y-1.5 border-t border-slate-100">
                  <label className="text-[10px] font-semibold text-slate-600 uppercase">
                    Search Topic Photos (Openverse)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={imgQuery}
                      onChange={(e) => setImgQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleSearchImages();
                        }
                      }}
                      placeholder="e.g. artisan croissant, submarine..."
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSearchImages()}
                      disabled={imgSearching}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      {imgSearching ? "..." : "Find"}
                    </button>
                  </div>
                  {imgResults.length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {imgResults.map((url) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() =>
                            onPatchElement(selectedElement.obId, { src: url })
                          }
                          title="Click to swap image"
                          className="relative aspect-video rounded-md overflow-hidden border border-slate-200 hover:border-blue-600 cursor-pointer"
                        >
                          <img
                            src={url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Text Color
                </label>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-f]{6}$/i.test(selectedElement.color)
                        ? selectedElement.color
                        : "#0f172a"
                    }
                    onChange={(e) =>
                      onPatchElement(selectedElement.obId, {
                        color: e.target.value,
                      })
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <input
                    type="text"
                    value={selectedElement.color}
                    onChange={(e) =>
                      onPatchElement(selectedElement.obId, {
                        color: e.target.value,
                      })
                    }
                    className="w-full text-[11px] font-mono bg-transparent focus:outline-none text-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Background
                </label>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-f]{6}$/i.test(selectedElement.backgroundColor)
                        ? selectedElement.backgroundColor
                        : "#ffffff"
                    }
                    onChange={(e) =>
                      onPatchElement(selectedElement.obId, {
                        backgroundColor: e.target.value,
                      })
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <input
                    type="text"
                    placeholder="transparent"
                    value={selectedElement.backgroundColor}
                    onChange={(e) =>
                      onPatchElement(selectedElement.obId, {
                        backgroundColor: e.target.value,
                      })
                    }
                    className="w-full text-[11px] font-mono bg-transparent focus:outline-none text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Font Size
                </label>
                <input
                  type="text"
                  value={selectedElement.fontSize}
                  onChange={(e) =>
                    onPatchElement(selectedElement.obId, {
                      fontSize: e.target.value,
                    })
                  }
                  placeholder="e.g. 24px"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Font Weight
                </label>
                <select
                  value={selectedElement.fontWeight}
                  onChange={(e) =>
                    onPatchElement(selectedElement.obId, {
                      fontWeight: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-900"
                >
                  <option value="400">Regular (400)</option>
                  <option value="500">Medium (500)</option>
                  <option value="600">Semibold (600)</option>
                  <option value="700">Bold (700)</option>
                  <option value="800">Extrabold (800)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Padding
                </label>
                <input
                  type="text"
                  value={selectedElement.padding}
                  onChange={(e) =>
                    onPatchElement(selectedElement.obId, {
                      padding: e.target.value,
                    })
                  }
                  placeholder="e.g. 12px 24px"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Border Radius
                </label>
                <input
                  type="text"
                  value={selectedElement.borderRadius}
                  onChange={(e) =>
                    onPatchElement(selectedElement.obId, {
                      borderRadius: e.target.value,
                    })
                  }
                  placeholder="e.g. 12px"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700">
                Alignment
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
                {(["left", "center", "right"] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() =>
                      onPatchElement(selectedElement.obId, { textAlign: align })
                    }
                    className={`py-1 rounded-md text-[11px] capitalize cursor-pointer ${
                      selectedElement.textAlign === align
                        ? "bg-white text-slate-900 font-semibold shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>

            {/* Figma-Style Free Position (Drag or Nudge) & Sibling Order */}
            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">
                  Position (Drag in preview or nudge)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onPatchElement(selectedElement.obId, {
                      translateX: 0,
                      translateY: 0,
                    })
                  }
                  className="text-[10px] text-blue-600 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50">
                  <span className="text-[10px] font-mono text-slate-400">X</span>
                  <input
                    type="number"
                    value={selectedElement.translateX || 0}
                    onChange={(e) =>
                      onPatchElement(selectedElement.obId, {
                        translateX: Number(e.target.value || 0),
                      })
                    }
                    className="w-full text-xs font-mono bg-transparent focus:outline-none text-slate-900"
                  />
                </div>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50">
                  <span className="text-[10px] font-mono text-slate-400">Y</span>
                  <input
                    type="number"
                    value={selectedElement.translateY || 0}
                    onChange={(e) =>
                      onPatchElement(selectedElement.obId, {
                        translateY: Number(e.target.value || 0),
                      })
                    }
                    className="w-full text-xs font-mono bg-transparent focus:outline-none text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onMoveElement(selectedElement.obId, "up")}
                  className="py-1 px-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" /> Move Earlier
                </button>
                <button
                  type="button"
                  onClick={() => onMoveElement(selectedElement.obId, "down")}
                  className="py-1 px-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" /> Move Later
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
            <MousePointerClick className="w-6 h-6 text-blue-500" />
            <div className="text-xs font-semibold text-slate-800">
              Click any element in the preview
            </div>
            <p className="text-[11px] text-slate-500">
              Select a heading, paragraph, button, card, or image to edit its
              text, colors, spacing, and typography live.
            </p>
          </div>
        )
      ) : (
        <div className="space-y-1.5 flex-1">
          {sections.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              No sections detected yet.
            </div>
          ) : (
            sections.map((sec, idx) => (
              <div
                key={sec.obId}
                className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs ${
                  sec.hidden
                    ? "bg-slate-50 border-slate-200 opacity-60"
                    : "bg-white border-slate-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSectionAction(sec.obId, "scroll")}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="font-semibold text-slate-900 truncate">
                    {sec.label}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    &lt;{sec.tagName}&gt; · #{idx + 1}
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {onRedesignSection && (
                    <button
                      type="button"
                      onClick={() => {
                        setAiSectionTarget((prev) =>
                          prev === sec.label ? null : sec.label
                        );
                        setAiSectionInstruction("");
                      }}
                      title="AI Redesign This Section"
                      className="p-1 rounded hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSectionAction(sec.obId, "up")}
                    disabled={idx === 0}
                    title="Move Up"
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSectionAction(sec.obId, "down")}
                    disabled={idx === sections.length - 1}
                    title="Move Down"
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSectionAction(sec.obId, "toggle")}
                    title={sec.hidden ? "Show Section" : "Hide Section"}
                    className="p-1 rounded hover:bg-slate-100 cursor-pointer"
                  >
                    {sec.hidden ? (
                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-slate-600" />
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
          {aiSectionTarget && onRedesignSection && (
            <div className="mt-2 p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-950">
                <span className="flex items-center gap-1 truncate">
                  <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
                  Redesign: {aiSectionTarget}
                </span>
                <button
                  type="button"
                  onClick={() => setAiSectionTarget(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  {
                    label: "Add scroll reveal",
                    prompt:
                      "Wrap cards and headings in Reveal and StaggerGrid with smooth scroll-triggered motion.",
                  },
                  {
                    label: "Switch to Bento grid",
                    prompt:
                      "Redesign this section using BentoGrid and BentoCard with asymmetric spans and crisp spacing.",
                  },
                  {
                    label: "Refine typography",
                    prompt:
                      "Upgrade typography hierarchy with editorial sans + italic serif accent and generous whitespace.",
                  },
                  {
                    label: "Interactive rows",
                    prompt:
                      "Convert this section into InteractiveIndexRows with hairline borders and hover accent motion.",
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => {
                      onRedesignSection(aiSectionTarget, preset.prompt);
                      setAiSectionTarget(null);
                      setAiSectionInstruction("");
                    }}
                    className="px-2 py-0.5 rounded-full border border-indigo-200 bg-white hover:bg-indigo-100 text-[10px] font-medium text-indigo-700 transition cursor-pointer disabled:opacity-40"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={aiSectionInstruction}
                onChange={(e) => setAiSectionInstruction(e.target.value)}
                placeholder="e.g. Make this section 3D with a dark surface and interactive tabs..."
                className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={!aiSectionInstruction.trim() || isGenerating}
                onClick={() => {
                  if (!aiSectionInstruction.trim()) return;
                  onRedesignSection(aiSectionTarget, aiSectionInstruction.trim());
                  setAiSectionTarget(null);
                  setAiSectionInstruction("");
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                {isGenerating ? "Redesigning..." : "Redesign Section with AI"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Save / Discard Bar */}
      <div className="sticky bottom-0 bg-white pt-2.5 pb-1 border-t border-slate-100 flex items-center gap-2">
        <button
          type="button"
          onClick={onDiscard}
          disabled={pendingPatchCount === 0}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-xs font-medium text-slate-700 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" /> Discard
        </button>
        <button
          type="button"
          onClick={onSaveToSource}
          disabled={pendingPatchCount === 0 || isSaving}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-xs font-semibold text-white shadow-xs cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />{" "}
          {isSaving ? "Syncing Code..." : `Save to Code (${pendingPatchCount})`}
        </button>
      </div>
    </aside>
  );
}
