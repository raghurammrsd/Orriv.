"use client";

import React, { useState } from "react";
import { LayoutGrid, Image as ImageIcon, Search, Plus, Check, Copy, X } from "lucide-react";

interface SectionTemplate {
  id: string;
  title: string;
  primitives: string;
  description: string;
  prompt: string;
}

const SECTION_TEMPLATES: SectionTemplate[] = [
  {
    id: "marquee-metrics",
    title: "Marquee + Animated Metrics",
    primitives: "Marquee · NumberTicker · Reveal",
    description: "Infinite editorial ticker strip paired with a 4-column animated KPI bar.",
    prompt:
      "Add a sleek Marquee strip followed by a 4-column NumberTicker metrics bar tailored to this brand on the Home page. Keep all existing sections, navbar, footer, and active theme untouched.",
  },
  {
    id: "bento-showcase",
    title: "Bento Feature Grid",
    primitives: "BentoGrid · BentoCard · MagicCard",
    description: "Asymmetric multi-span bento grid with subtle hover illumination and crisp photography.",
    prompt:
      "Add an asymmetric BentoGrid showcase section with BentoCard items and domain-matched IMAGE_SEARCH(\"2-3 words\") photos on the Home page. Preserve all existing sections and active theme.",
  },
  {
    id: "pricing-tiers",
    title: "Interactive Pricing Tiers",
    primitives: "PricingCard · AriaTabs · ShimmerButton",
    description: "Monthly/Annual toggle with 3 balanced tiers and highlighted recommended plan.",
    prompt:
      "Add an interactive Pricing section with a Monthly/Annual toggle and 3 PricingCard tiers tailored to this brand. Preserve all existing sections, navbar, footer, and active theme.",
  },
  {
    id: "case-study",
    title: "Alternating Case Study Split",
    primitives: "CaseStudyShowcase · Reveal",
    description: "Editorial 50/50 split highlighting craft details, client story, and key outcomes.",
    prompt:
      "Add an editorial CaseStudyShowcase split section with domain photography and structured highlights. Preserve all existing sections, navbar, footer, and active theme.",
  },
  {
    id: "story-track",
    title: "Horizontal Story Track",
    primitives: "HorizontalStoryTrack · Reveal",
    description: "Scroll-linked horizontal chapter cards showcasing process, craft, or milestones.",
    prompt:
      "Add a HorizontalStoryTrack storytelling section with 4 chronological chapters tailored to this brand. Preserve all existing sections, navbar, footer, and active theme.",
  },
  {
    id: "faq-accordion",
    title: "Interactive FAQ Accordion",
    primitives: "AccordionFAQ · Reveal",
    description: "Accessible keyboard-navigable FAQ section answering common customer questions.",
    prompt:
      "Add an AccordionFAQ section with 5 realistic, domain-specific questions and answers. Preserve all existing sections, navbar, footer, and active theme.",
  },
  {
    id: "compare-slider",
    title: "Before / After Compare Slider",
    primitives: "CompareSlider · Reveal",
    description: "Full-bleed interactive drag slider comparing two states, finishes, or editions.",
    prompt:
      "Add a CompareSlider section comparing two states or editions with matched IMAGE_SEARCH(\"2-3 words\") photos. Preserve all existing sections, navbar, footer, and active theme.",
  },
  {
    id: "booking-cta",
    title: "Consultation & Booking Form",
    primitives: "CTASection · Modal / Form",
    description: "Validated inquiry or appointment form with clear confirmation feedback.",
    prompt:
      "Add a clean validated consultation/booking form section with date, service selector, and instant confirmation feedback. Preserve all existing sections, navbar, footer, and active theme.",
  },
];

interface Props {
  open: boolean;
  onClose: () => void;
  hasProject: boolean;
  isGenerating: boolean;
  onInsertSection: (prompt: string) => void;
  onAddImageAsset: (url: string, label: string) => void;
}

export default function SectionLibraryModal({
  open,
  onClose,
  hasProject,
  isGenerating,
  onInsertSection,
  onAddImageAsset,
}: Props) {
  const [tab, setTab] = useState<"sections" | "images">("sections");
  const [query, setQuery] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [addedUrl, setAddedUrl] = useState<string | null>(null);

  if (!open) return null;

  const handleSearchImages = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/images?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const j = (await res.json()) as { images?: string[] };
        setImages(Array.isArray(j.images) ? j.images : []);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                Visual Section Library &amp; Image Picker
              </h3>
              <p className="text-[11px] text-slate-500">
                Insert curated UI sections or search verified stock photos (zero LLM tokens)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("sections")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer transition ${
              tab === "sections"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Sections ({SECTION_TEMPLATES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("images")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 cursor-pointer transition ${
              tab === "images"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Stock Image Picker</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {tab === "sections" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SECTION_TEMPLATES.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3 hover:border-slate-300 transition"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-900">{sec.title}</div>
                    <div className="text-[10px] font-mono text-indigo-700">{sec.primitives}</div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{sec.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!hasProject || isGenerating}
                    onClick={() => {
                      onInsertSection(sec.prompt);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{hasProject ? "Insert Section" : "Build a site first"}</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleSearchImages} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search topic photos (e.g. sourdough bakery, luxury watch, modern villa)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  {loading ? "Searching..." : "Search"}
                </button>
              </form>

              {images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {images.map((url, idx) => (
                    <div
                      key={url + idx}
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200">
                        <img
                          src={url}
                          alt={`${query} ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1.5 bg-white">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(url);
                            setCopiedUrl(url);
                            setTimeout(() => setCopiedUrl(null), 1800);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[10.5px] font-medium text-slate-700 cursor-pointer"
                        >
                          {copiedUrl === url ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedUrl === url ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onAddImageAsset(url, `${query.trim().replace(/\s+/g, "-").slice(0, 18)}-${idx + 1}.jpg`);
                            setAddedUrl(url);
                            setTimeout(() => setAddedUrl(null), 1800);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-semibold cursor-pointer"
                        >
                          {addedUrl === url ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                          <span>{addedUrl === url ? "Added" : "Add Asset"}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-500">
                  Search any topic above to browse verified high-resolution photos.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
