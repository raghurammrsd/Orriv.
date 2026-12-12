import type { CategoryTemplate } from "./categoryTemplates";
import { DEFAULT_AUTO_THEME } from "./palettes";
import type { GeneratedFiles, ThemeConfig } from "./types";

export type TemplateArchetype =
  | "spatial-3d"
  | "card-3d"
  | "product-3d"
  | "terminal-split"
  | "sidebar-ops"
  | "editorial-split"
  | "brutalist-poster"
  | "cinematic-bleed"
  | "bento-matrix"
  | "masonry-board";

function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

export function getTemplateShowcaseMeta(tpl: CategoryTemplate) {
  const txt = `${tpl.id} ${tpl.category} ${tpl.structure}`.toLowerCase();
  const hexes = tpl.palette.match(/#[0-9a-fA-F]{3,6}/g) || [
    "#0f172a",
    "#3b82f6",
    "#f8fafc",
  ];
  const bg = hexes[0] || "#0f172a";
  const accent = hexes[1] || "#3b82f6";
  const text = hexes[2] || (isDarkHex(bg) ? "#f8fafc" : "#0f172a");
  const dark = isDarkHex(bg);
  const cleanTitle = tpl.category.replace(/^[^:]+:\s*/, "");
  const headingFont =
    tpl.font.split("+")[0]?.trim() || "'Plus Jakarta Sans', sans-serif";
  const bodyFont = tpl.font.split("+")[1]?.trim() || "'Inter', sans-serif";

  // Pick one of 10 genuinely distinct 3D/editorial archetypes
  let archetype: TemplateArchetype = "bento-matrix";
  if (/creditcard3d|neobank|crypto|fx|treasury|angel|loan|insur/i.test(txt)) {
    archetype = "card-3d";
  } else if (/product3dstage|watch|horology|sneaker|ev\b|bike|perfume|skincare|ceramic|homeware|store|cart/i.test(txt)) {
    archetype = "product-3d";
  } else if (/terminalwindow|vector|api|email-api|coding|bootcamp|cli|sdk|cms/i.test(txt)) {
    archetype = "terminal-split";
  } else if (/sidebarlayout|datatable|cfo|observability|supply|spreadsheet|crm|logistics|feature-flags|evals/i.test(txt)) {
    archetype = "sidebar-ops";
  } else if (/brutal|athletic|oswald|hackathon|ticker|museum/i.test(txt)) {
    archetype = "brutalist-poster";
  } else if (/cin-|film|travel|bakery|hotel|omakase|wedding|yacht|aviation|wine/i.test(txt)) {
    archetype = "cinematic-bleed";
  } else if (/masonry|kanban|sprint|motion|collage|record|tattoo/i.test(txt)) {
    archetype = "masonry-board";
  } else if (/editorial|atelier|stillwater|interior|law|research|thesis|zine|foundry/i.test(txt)) {
    archetype = "editorial-split";
  } else if (/3d|spatial|particle3d|orbiting|voice|biotech|hero3dparallax/i.test(txt)) {
    archetype = "spatial-3d";
  }

  // Deterministic unique photo by domain (no accidental sneaker/circuit mismatches)
  let imageUrl =
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80";
  if (/travel|van|guide/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=1200&q=80";
  } else if (/photo|portrait|tattoo|artist|motion/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80";
  } else if (/music|sound|record|podcast|film/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80";
  } else if (/bakery|sourdough|coffee|dining|omakase|wine/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80";
  } else if (/hotel|interior|real estate|arch|wedding|ceramic|homeware/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";
  } else if (/watch|horology|perfume|atelier|skincare|fashion/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80";
  } else if (/sneaker|ev\b|bike|athletic|fitness|pilates/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80";
  } else if (/bank|cfo|vc|tax|fx|crypto|payroll|insur|angel/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80";
  } else if (/student|capstone|hackathon|research|study|thesis|campus/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80";
  } else if (/cyber|vector|cloud|security|observability|supply|server/i.test(txt)) {
    imageUrl =
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80";
  }

  // Unique domain-tailored headline per template
  const firstStep = tpl.structure.split("->")[0]?.trim() || cleanTitle;
  const secondStep = tpl.structure.split("->")[1]?.trim() || tpl.group;
  const headlineByArchetype: Record<TemplateArchetype, string> = {
    "spatial-3d": `${cleanTitle} — Interactive 3D Workspace`,
    "card-3d": `Next-Gen ${cleanTitle} & Capital Control`,
    "product-3d": `${cleanTitle}: Tactile 3D Showcase`,
    "terminal-split": `Ship ${cleanTitle} in Minutes`,
    "sidebar-ops": `${cleanTitle} Live Command`,
    "editorial-split": `The Art of ${cleanTitle}`,
    "brutalist-poster": `${cleanTitle.toUpperCase()}`,
    "cinematic-bleed": `${cleanTitle} — Without Limits`,
    "bento-matrix": `Unified ${cleanTitle} Suite`,
    "masonry-board": `${cleanTitle} Visual Studio`,
  };
  const headline = headlineByArchetype[archetype];
  const subtitle = `Built with ${firstStep.replace(/\([^)]*\)/g, "").trim()} and ${secondStep.replace(/\([^)]*\)/g, "").trim()} for ${tpl.group.toLowerCase()} workflows.`;

  const highlights = tpl.structure
    .split("->")
    .map((s) => s.trim().replace(/\s*\([^)]*\)/g, ""))
    .filter(Boolean)
    .slice(0, 6);

  const designedFor = [
    `${tpl.group} teams wanting an interactive 3D-ready launch`,
    `Tailored ${headingFont.replace(/'/g, "")} typography & contrast`,
    `Full desktop, tablet & 390px mobile responsiveness`,
    `Live Color Studio, Visual Editor & free ZIP export`,
  ];

  return {
    archetype,
    bg,
    accent,
    text,
    dark,
    cleanTitle,
    imageUrl,
    headline,
    subtitle,
    navLinks: ["Overview", "3D Stage", "Specs", "Contact"],
    highlights,
    designedFor,
    fontFamily: headingFont,
    bodyFont,
  };
}

export function buildInstantTemplateProject(tpl: CategoryTemplate): {
  files: GeneratedFiles;
  theme: ThemeConfig;
  title: string;
} {
  const meta = getTemplateShowcaseMeta(tpl);

  const theme: ThemeConfig = {
    id: tpl.id,
    isAuto: false,
    mode: meta.dark ? "dark" : "light",
    name: meta.cleanTitle,
    tokens: {
      ...DEFAULT_AUTO_THEME.tokens,
      bg: meta.bg,
      surface: meta.dark ? "#111827" : "#f8fafc",
      elevatedSurface: meta.dark ? "#1f2937" : "#ffffff",
      text: meta.text,
      muted: meta.dark ? "#94a3b8" : "#64748b",
      border: meta.dark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.1)",
      primary: meta.accent,
      primaryFg: "#ffffff",
      primaryHover: meta.accent,
      secondary: meta.dark ? "#1e293b" : "#f1f5f9",
      secondaryFg: meta.text,
      accent: meta.accent,
      accentFg: "#ffffff",
      inputBg: meta.dark ? "#0f172a" : "#ffffff",
      focusRing: meta.accent,
      gradientFrom: meta.accent,
      gradientTo: meta.text,
    },
  };

  const items = [
    {
      id: "1",
      tag: meta.highlights[0] || "Core",
      title: `${meta.cleanTitle} 3D Engine`,
      subtitle: meta.highlights[1] || "Interactive 3D Stage",
      badge: "v2.4",
      price: "$149",
      metric: 94,
    },
    {
      id: "2",
      tag: meta.highlights[1] || "Studio",
      title: `${tpl.group} Telemetry Suite`,
      subtitle: meta.highlights[2] || "Real-time Controls",
      badge: "Live",
      price: "$249",
      metric: 88,
    },
    {
      id: "3",
      tag: meta.highlights[2] || "Pro",
      title: "Spatial Export Pipeline",
      subtitle: meta.highlights[3] || "Production Ready",
      badge: "New",
      price: "$349",
      metric: 99,
    },
  ];

  // Generate genuinely distinct 3D interactive React code per archetype using ./components/ui
  const appTsx = `import React, { useState } from "react";
import { ArrowRight, Layers, Sparkles, Sliders, X, Check } from "lucide-react";
import {
  Floating3DCard,
  Product3DStage,
  CreditCard3D,
  Orbiting3DRings,
  CardStack3D,
  MeshGradientBg,
  CyberGridBg,
  StatCard,
  MetricRing,
  TerminalWindow,
  BentoGrid,
  BentoCard,
  Reveal,
} from "./components/ui";

const ITEMS = ${JSON.stringify(items, null, 2)};
const ARCHETYPE = ${JSON.stringify(meta.archetype)};

export default function App() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bag, setBag] = useState<typeof ITEMS>([]);
  const [depth, setDepth] = useState(24);

  return (
    <div
      className="min-h-screen relative overflow-x-hidden"
      style={{
        backgroundColor: "var(--bg)",
        color: "var(--text)",
        fontFamily: ${JSON.stringify(meta.bodyFont)},
      }}
    >
      {ARCHETYPE === "spatial-3d" || ARCHETYPE === "terminal-split" ? (
        <CyberGridBg />
      ) : (
        <MeshGradientBg />
      )}

      {/* Top Navigation */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 82%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div
            className="text-lg font-bold tracking-tight"
            style={{ fontFamily: ${JSON.stringify(meta.fontFamily)} }}
          >
            ${meta.cleanTitle}
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium opacity-80">
            <a href="#stage">3D Stage</a>
            <a href="#modules">Modules</a>
            <a href="#specs">Specs</a>
          </nav>
          <button
            onClick={() => setDrawerOpen(true)}
            className="px-4 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "var(--primary)" }}
          >
            Workspace ({bag.length})
          </button>
        </div>
      </header>

      {/* Archetype-Specific 3D Hero */}
      <section id="stage" className="relative z-10 max-w-6xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full text-white"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <Sparkles className="w-3 h-3" /> ${tpl.group} · 3D Edition
          </span>
          <h1
            className="text-4xl sm:text-5xl font-bold leading-[1.08] tracking-tight"
            style={{ fontFamily: ${JSON.stringify(meta.fontFamily)} }}
          >
            ${meta.headline}
          </h1>
          <p className="text-sm leading-relaxed opacity-80 max-w-xl">
            ${meta.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => {
                setBag((prev) => [...prev, ITEMS[selectedIdx]]);
                setDrawerOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--primary)" }}
            >
              Launch 3D Experience <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border" style={{ borderColor: "var(--border)" }}>
              <Sliders className="w-3.5 h-3.5" />
              <span>3D Depth: {depth}px</span>
              <input
                type="range"
                min={8}
                max={48}
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="w-20 accent-current cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          {ARCHETYPE === "card-3d" ? (
            <Floating3DCard>
              <CreditCard3D
                holder=${JSON.stringify(meta.cleanTitle.toUpperCase())}
                number="4892 •••• •••• 9042"
                expiry="12/28"
                brand="ORRIV 3D"
              />
            </Floating3DCard>
          ) : ARCHETYPE === "product-3d" ? (
            <Product3DStage
              title={ITEMS[selectedIdx].title}
              subtitle={ITEMS[selectedIdx].subtitle}
              price={ITEMS[selectedIdx].price}
              badge={ITEMS[selectedIdx].badge}
              imageUrl=${JSON.stringify(meta.imageUrl)}
              actionLabel="Add to Bag"
              onAction={() => {
                setBag((prev) => [...prev, ITEMS[selectedIdx]]);
                setDrawerOpen(true);
              }}
            />
          ) : ARCHETYPE === "terminal-split" ? (
            <Floating3DCard>
              <TerminalWindow
                title={${JSON.stringify(tpl.id + ".ts")}}
                lines={[
                  "$ npx orriv init --template " + ${JSON.stringify(tpl.id)},
                  "✓ 3D scene & design tokens compiled",
                  "✓ Live preview ready on :3000",
                ]}
              />
            </Floating3DCard>
          ) : ARCHETYPE === "spatial-3d" ? (
            <div className="flex flex-col items-center gap-6">
              <Orbiting3DRings center=${JSON.stringify(meta.cleanTitle.split(" ")[0])} />
              <CardStack3D items={ITEMS} />
            </div>
          ) : (
            <Floating3DCard>
              <div
                className="rounded-3xl border overflow-hidden shadow-2xl"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--border)",
                  transform: \`perspective(900px) translateZ(\${depth}px)\`,
                }}
              >
                <img
                  src=${JSON.stringify(meta.imageUrl)}
                  alt=${JSON.stringify(meta.cleanTitle)}
                  className="w-full h-56 object-cover"
                />
                <div className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold">{ITEMS[selectedIdx].title}</div>
                    <div className="text-[11px] opacity-70">{ITEMS[selectedIdx].subtitle}</div>
                  </div>
                  <MetricRing value={ITEMS[selectedIdx].metric} label="Score" />
                </div>
              </div>
            </Floating3DCard>
          )}
        </div>
      </section>

      {/* Interactive 3D Modules */}
      <section id="modules" className="relative z-10 max-w-6xl mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ITEMS.map((item, i) => (
            <Reveal key={item.id} delay={i * 0.08}>
              <div
                onClick={() => setSelectedIdx(i)}
                className="cursor-pointer transition hover:-translate-y-1"
              >
                <Floating3DCard>
                  <StatCard
                    label={item.tag}
                    value={item.title}
                    trend={item.price}
                    icon={<Layers className="w-4 h-4" />}
                  />
                </Floating3DCard>
              </div>
            </Reveal>
          ))}
        </div>

        <BentoGrid>
          {${JSON.stringify(meta.highlights.slice(0, 4))}.map((hl, idx) => (
            <BentoCard
              key={hl}
              title={hl}
              description="Interactive 3D-ready module wired to Color Studio tokens."
              badge={\`0\${idx + 1}\`}
              span={idx === 0 ? 2 : 1}
            />
          ))}
        </BentoGrid>
      </section>

      {/* Slide-Over Workspace Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div
            className="w-full max-w-sm h-full p-6 flex flex-col justify-between border-l"
            style={{ backgroundColor: "var(--bg)", borderColor: "var(--border)" }}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border)" }}>
                <span className="font-bold text-sm">Selected Modules ({bag.length})</span>
                <button onClick={() => setDrawerOpen(false)} className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {bag.length === 0 ? (
                <p className="text-xs opacity-70 py-8 text-center">Click Launch 3D Experience to add a module.</p>
              ) : (
                <div className="space-y-2">
                  {bag.map((b, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border flex items-center justify-between text-xs"
                      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
                    >
                      <div>
                        <div className="font-semibold">{b.title}</div>
                        <div className="opacity-70">{b.price}</div>
                      </div>
                      <Check className="w-4 h-4 text-emerald-500" />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              className="w-full py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--primary)" }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
`;

  return {
    title: meta.cleanTitle,
    theme,
    files: { "/App.tsx": appTsx },
  };
}
