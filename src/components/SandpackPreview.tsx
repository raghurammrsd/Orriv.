"use client";

import React, { useEffect, useMemo, useState } from "react";
import { transform } from "sucrase";
import { RotateCw, ExternalLink, Copy, Check, FileCode2 } from "lucide-react";
import {
  type GeneratedFiles,
  type ThemeConfig,
  type UploadedMediaAsset,
} from "@/lib/types";
import { themeToCssVariables } from "@/lib/colorMath";
import { DEFAULT_LIGHT_THEME } from "@/lib/palettes";
import { UI_KIT_FILES } from "@/lib/uiKit";
import type {
  BrowserTestReport,
  LiveDomAudit,
} from "@/lib/quality/quality-types";
import {
  normalizeComputedColor,
  type PageSectionInfo,
  type VisualElementInfo,
} from "@/lib/visualEditorSync";

export type ViewportMode = "desktop" | "tablet" | "mobile";

const SAFE_INDEX_TSX = `import React from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import * as AppModule from "./App";
const App = (AppModule as any).default || (AppModule as any).App;

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    window.parent?.postMessage(
      { type: "OPENBOLT_RUNTIME_ERROR", message: error.message },
      "*"
    );
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-zinc-950 text-rose-300 p-6 font-mono text-xs">
          <div className="max-w-2xl mx-auto rounded-xl border border-rose-800 bg-rose-950/40 p-4 space-y-2">
            <div className="font-bold text-sm text-rose-200">Runtime / Module Error</div>
            <pre className="whitespace-pre-wrap break-words">{this.state.error.message}</pre>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById("root")!;
const root = createRoot(rootEl);
root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
window.parent?.postMessage({ type: "OPENBOLT_PREVIEW_READY" }, "*");
`;

export interface CreativeFxConfig {
  meshGlow: boolean;
  cyberGrid: boolean;
  filmGrain: boolean;
  scrollProgress: boolean;
  intensity: number;
}

export const DEFAULT_CREATIVE_FX: CreativeFxConfig = {
  meshGlow: false,
  cyberGrid: false,
  filmGrain: false,
  scrollProgress: false,
  intensity: 40,
};

export function creativeFxToCss(fx: CreativeFxConfig): string {
  const alpha = Math.max(0.08, Math.min(0.65, fx.intensity / 100));
  const layers: string[] = [];
  if (fx.meshGlow) {
    layers.push(
      `body::before { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 0; background: radial-gradient(circle at 15% 15%, color-mix(in srgb, var(--primary, #2563eb) ${Math.round(alpha * 45)}%, transparent), transparent 48%), radial-gradient(circle at 85% 20%, color-mix(in srgb, var(--accent, #8b5cf6) ${Math.round(alpha * 40)}%, transparent), transparent 45%); }`
    );
  }
  if (fx.cyberGrid) {
    layers.push(
      `#root::before { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 1; background-image: linear-gradient(to right, rgba(99,102,241,${(alpha * 0.28).toFixed(2)}) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,${(alpha * 0.28).toFixed(2)}) 1px, transparent 1px); background-size: 36px 36px; }`
    );
  }
  if (fx.filmGrain) {
    layers.push(
      `body::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 40; opacity: ${(alpha * 0.6).toFixed(2)}; background-image: radial-gradient(rgba(128,128,128,0.22) 1px, transparent 0); background-size: 14px 14px; }`
    );
  }
  return layers.join("\n");
}

interface Props {
  files: GeneratedFiles;
  viewMode: "preview" | "code";
  viewport: ViewportMode;
  themeConfig?: ThemeConfig;
  creativeFx?: CreativeFxConfig;
  isFullscreen?: boolean;
  uploadedMedia?: UploadedMediaAsset[];
  isAutoRetrying?: boolean;
  visualEditMode?: boolean;
  supabaseConfig?: { url: string; anonKey: string } | null;
  onErrorChange?: (error: string | null) => void;
  onDomAudit?: (audit: LiveDomAudit) => void;
  onBrowserTestReport?: (report: BrowserTestReport) => void;
  onSelectVisualElement?: (el: VisualElementInfo) => void;
  onSectionsChange?: (sections: PageSectionInfo[]) => void;
  onElementDragged?: (obId: string, tx: number, ty: number) => void;
  onInlineTextEdited?: (obId: string, text: string, originalText: string) => void;
  onRegisterVisualBridge?: (postMsg: (msg: unknown) => void) => void;
}

export function buildPreviewDocument(
  files: Record<string, string>,
  themeCss: string
): { html: string; compileError: string | null } {
  const compiledModules: Record<string, string> = {};
  const extraCss: string[] = [];

  for (const [rawPath, source] of Object.entries(files)) {
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    if (path.endsWith(".css")) {
      if (path !== "/theme.css") extraCss.push(source);
      continue;
    }
    if (!/\.(tsx?|jsx?)$/.test(path)) continue;

    try {
      const cacheKey = `${path}::${source.length}::${source.slice(0, 64)}::${source.slice(-64)}`;
      const wCache = (globalThis as { __ORRIV_SUCRASE_CACHE__?: Map<string, string> });
      if (!wCache.__ORRIV_SUCRASE_CACHE__) wCache.__ORRIV_SUCRASE_CACHE__ = new Map();
      const cached = wCache.__ORRIV_SUCRASE_CACHE__.get(cacheKey);
      if (cached) {
        compiledModules[path] = cached;
        continue;
      }
      const result = transform(source, {
        transforms: ["typescript", "jsx", "imports"],
        jsxRuntime: "classic",
        filePath: path,
      });
      // Validate JS syntax on generated files (skip pre-verified /components/ui.tsx for speed)
      if (path !== "/components/ui.tsx") {
        try {
          new Function("require", "module", "exports", "React", result.code);
        } catch (syntaxErr) {
          const sMsg = syntaxErr instanceof Error ? syntaxErr.message : String(syntaxErr);
          const badLines = result.code
            .split("\n")
            .filter((l) => l.includes("?:") || l.includes(" ? ") === false && l.includes("?"))
            .slice(0, 3)
            .join(" | ");
          throw new Error(sMsg + (badLines ? ` (check near: ${badLines.slice(0, 140)})` : ""));
        }
      }
      if (wCache.__ORRIV_SUCRASE_CACHE__.size > 120) wCache.__ORRIV_SUCRASE_CACHE__.clear();
      wCache.__ORRIV_SUCRASE_CACHE__.set(cacheKey, result.code);
      compiledModules[path] = result.code;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const safeMsg = msg
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      return {
        compileError: `${path}: ${msg}`,
        html: `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;background:#09090b;color:#fda4af;font-family:ui-monospace,monospace;padding:24px;">
  <div style="max-width:720px;margin:0 auto;border:1px solid #881337;background:rgba(76,5,25,0.4);border-radius:12px;padding:16px;">
    <div style="font-weight:700;font-size:14px;color:#fecdd3;margin-bottom:8px;">Compile Error in ${path}</div>
    <pre style="white-space:pre-wrap;word-break:break-word;margin:0;font-size:12px;">${safeMsg}</pre>
  </div>
</body>
</html>`,
      };
    }
  }

  const safeModulesJson = JSON.stringify(compiledModules).replace(/<\//g, "<\\/");
  const combinedCss = `theme { display: none !important; }\nhtml, body { overflow-x: hidden; max-width: 100%; }\nimg { content-visibility: auto; }\n${themeCss}\n${extraCss.join("\n")}`.replace(/<\//g, "<\\/");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="preconnect" href="https://esm.sh" crossorigin />
  <link rel="preconnect" href="https://cdn.tailwindcss.com" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://live.staticflickr.com" />
  <link rel="preconnect" href="https://images.unsplash.com" />
  <script type="importmap">
    {
      "imports": {
        "react": "https://esm.sh/react@18.3.1?bundle&target=es2020",
        "react/": "https://esm.sh/react@18.3.1/",
        "react-dom": "https://esm.sh/react-dom@18.3.1?external=react&bundle&target=es2020",
        "react-dom/": "https://esm.sh/react-dom@18.3.1/",
        "react-dom/client": "https://esm.sh/react-dom@18.3.1/client?external=react,react-dom&bundle&target=es2020"
      }
    }
  </script>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=DM+Sans:wght@400;500;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Manrope:wght@400;500;600;700&family=Newsreader:ital,wght@0,400;0,600;1,400&family=Oswald:wght@500;700&family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;600;700&family=Space+Grotesk:wght@500;700&family=Syne:wght@600;700;800&display=swap" />
  <style id="openbolt-theme-css">${combinedCss}</style>
</head>
<body>
  <div id="root"></div>
  <script>
    (function() {
      function makeMemoryStorage() {
        var store = Object.create(null);
        return {
          getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
          setItem: function(k, v) { store[String(k)] = String(v); },
          removeItem: function(k) { delete store[String(k)]; },
          clear: function() { store = Object.create(null); },
          key: function(i) { return Object.keys(store)[i] || null; },
          get length() { return Object.keys(store).length; }
        };
      }
      try {
        var testKey = "__openbolt_test__";
        window.localStorage.setItem(testKey, "1");
        window.localStorage.removeItem(testKey);
      } catch (e) {
        try {
          Object.defineProperty(window, "localStorage", { value: makeMemoryStorage(), configurable: true });
          Object.defineProperty(window, "sessionStorage", { value: makeMemoryStorage(), configurable: true });
        } catch (err) {}
      }

      document.addEventListener("click", function(ev) {
        if (window.__OB_VISUAL_MODE__) return;
        var el = ev.target && ev.target.closest ? ev.target.closest("a") : null;
        if (!el) return;
        var href = (el.getAttribute("href") || "").trim();
        if (/^(mailto:|tel:)/i.test(href)) return;
        ev.preventDefault();
        var sectionId = "";
        if (href.startsWith("#") && href.length > 1) {
          sectionId = href.slice(1);
        } else if (href.startsWith("/") && href.length > 1 && !href.startsWith("//")) {
          sectionId = href.slice(1).split(/[?#]/)[0];
          try {
            window.location.hash = "#" + href;
            window.dispatchEvent(new HashChangeEvent("hashchange"));
          } catch (e) {}
        }
        if (sectionId) {
          var target = document.getElementById(sectionId) || document.getElementById(sectionId.toLowerCase());
          if (target && target.scrollIntoView) {
            target.scrollIntoView({ behavior: "smooth" });
            return;
          }
        }
        if (href === "#" || href === "/") {
          try { window.location.hash = "#/"; } catch (e) {}
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, true);

      document.addEventListener("submit", function(ev) {
        if (!ev.defaultPrevented) ev.preventDefault();
      }, false);
    })();

    window.__OB_VISUAL_MODE__ = false;
    var obIdCounter = 1;
    var obHoverBox = null;
    var obSelectedId = null;
    var obDragState = null;

    function ensureHoverBox() {
      if (obHoverBox) return obHoverBox;
      obHoverBox = document.createElement("div");
      obHoverBox.id = "__ob_hover_box__";
      obHoverBox.style.cssText = "position:fixed;pointer-events:none;z-index:999999;border:2px solid #2563eb;background:rgba(37,99,235,0.06);border-radius:4px;display:none;transition:all 60ms ease;";
      var badge = document.createElement("span");
      badge.id = "__ob_hover_badge__";
      badge.style.cssText = "position:absolute;top:-20px;left:-2px;background:#2563eb;color:#fff;font-size:10px;font-family:ui-monospace,monospace;padding:1px 6px;border-radius:4px 4px 0 0;white-space:nowrap;";
      obHoverBox.appendChild(badge);
      document.body.appendChild(obHoverBox);
      return obHoverBox;
    }

    function updateHoverBoxForEl(el, labelSuffix) {
      if (!el) return;
      var box = ensureHoverBox();
      var rect = el.getBoundingClientRect();
      box.style.display = "block";
      box.style.top = rect.top + "px";
      box.style.left = rect.left + "px";
      box.style.width = rect.width + "px";
      box.style.height = rect.height + "px";
      var badge = document.getElementById("__ob_hover_badge__");
      if (badge) badge.textContent = el.tagName.toLowerCase() + (labelSuffix || "");
    }

    function collectAndPostSections() {
      try {
        var nodes = Array.prototype.slice.call(document.querySelectorAll("nav, header, section, footer"));
        var list = nodes.slice(0, 20).map(function(el, idx) {
          if (!el.getAttribute("data-ob-sec")) {
            el.setAttribute("data-ob-sec", "sec-" + idx + "-" + Date.now());
          }
          var heading = el.querySelector("h1, h2, h3");
          var rawLabel = heading ? (heading.textContent || "").trim() : (el.tagName.toLowerCase() + " #" + (idx + 1));
          return {
            obId: el.getAttribute("data-ob-sec"),
            tagName: el.tagName.toLowerCase(),
            label: rawLabel.slice(0, 36) || el.tagName.toLowerCase(),
            hidden: el.style.display === "none"
          };
        });
        window.parent.postMessage({ type: "OPENBOLT_SECTIONS_LIST", sections: list }, "*");
      } catch (e) {}
    }

    document.addEventListener("mousemove", function(ev) {
      if (!window.__OB_VISUAL_MODE__) {
        if (obHoverBox) obHoverBox.style.display = "none";
        return;
      }
      if (obDragState) {
        var dx = Math.round(ev.clientX - obDragState.startX);
        var dy = Math.round(ev.clientY - obDragState.startY);
        var nx = obDragState.origTx + dx;
        var ny = obDragState.origTy + dy;
        obDragState.el.style.position = "relative";
        obDragState.el.style.transform = "translate(" + nx + "px, " + ny + "px)";
        obDragState.el.setAttribute("data-ob-tx", String(nx));
        obDragState.el.setAttribute("data-ob-ty", String(ny));
        updateHoverBoxForEl(obDragState.el, " (" + nx + ", " + ny + ")");
        return;
      }
      var el = ev.target;
      if (!el || el === document.body || el === document.documentElement || (el.id && el.id.indexOf("__ob_") === 0)) return;
      updateHoverBoxForEl(el, "");
    }, true);

    document.addEventListener("mousedown", function(ev) {
      if (!window.__OB_VISUAL_MODE__) return;
      var el = ev.target;
      if (!el || el === document.body || el === document.documentElement || (el.id && el.id.indexOf("__ob_") === 0)) return;
      if (obSelectedId && el.getAttribute("data-ob-id") === obSelectedId) {
        ev.preventDefault();
        obDragState = {
          el: el,
          obId: obSelectedId,
          startX: ev.clientX,
          startY: ev.clientY,
          origTx: Number(el.getAttribute("data-ob-tx") || "0"),
          origTy: Number(el.getAttribute("data-ob-ty") || "0")
        };
      }
    }, true);

    document.addEventListener("mouseup", function() {
      if (!obDragState) return;
      var nx = Number(obDragState.el.getAttribute("data-ob-tx") || "0");
      var ny = Number(obDragState.el.getAttribute("data-ob-ty") || "0");
      window.parent.postMessage({
        type: "OPENBOLT_ELEMENT_DRAGGED",
        obId: obDragState.obId,
        translateX: nx,
        translateY: ny
      }, "*");
      obDragState = null;
    }, true);

    document.addEventListener("click", function(ev) {
      if (!window.__OB_VISUAL_MODE__) return;
      var el = ev.target;
      if (!el || el === document.body || el === document.documentElement || (el.id && el.id.indexOf("__ob_") === 0)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (!el.getAttribute("data-ob-id")) {
        el.setAttribute("data-ob-id", "ob-" + (obIdCounter++));
      }
      obSelectedId = el.getAttribute("data-ob-id");
      if (!el.getAttribute("data-ob-orig-text")) {
        el.setAttribute("data-ob-orig-text", (el.textContent || "").trim());
      }
      var cs = window.getComputedStyle(el);
      window.parent.postMessage({
        type: "OPENBOLT_ELEMENT_SELECTED",
        element: {
          obId: obSelectedId,
          tagName: el.tagName.toLowerCase(),
          text: (el.textContent || "").trim(),
          originalText: el.getAttribute("data-ob-orig-text") || (el.textContent || "").trim(),
          fontSize: cs.fontSize || "",
          fontWeight: cs.fontWeight || "",
          color: cs.color || "",
          backgroundColor: cs.backgroundColor || "",
          borderRadius: cs.borderRadius || "",
          padding: cs.padding || "",
          textAlign: cs.textAlign || "left",
          translateX: Number(el.getAttribute("data-ob-tx") || "0"),
          translateY: Number(el.getAttribute("data-ob-ty") || "0"),
          src: el.tagName.toLowerCase() === "img" ? el.getAttribute("src") || "" : undefined
        }
      }, "*");
    }, true);

    document.addEventListener("dblclick", function(ev) {
      if (!window.__OB_VISUAL_MODE__) return;
      var el = ev.target;
      if (!el || el === document.body || el === document.documentElement || el.tagName.toLowerCase() === "img") return;
      ev.preventDefault();
      ev.stopPropagation();
      if (!el.getAttribute("data-ob-id")) {
        el.setAttribute("data-ob-id", "ob-" + (obIdCounter++));
      }
      if (!el.getAttribute("data-ob-orig-text")) {
        el.setAttribute("data-ob-orig-text", (el.textContent || "").trim());
      }
      var id = el.getAttribute("data-ob-id");
      var origText = el.getAttribute("data-ob-orig-text") || "";
      el.setAttribute("contenteditable", "true");
      el.style.outline = "2px solid #2563eb";
      el.focus();
      var onBlur = function() {
        el.removeAttribute("contenteditable");
        el.style.outline = "";
        el.removeEventListener("blur", onBlur);
        window.parent.postMessage({
          type: "OPENBOLT_INLINE_TEXT_EDITED",
          obId: id,
          text: (el.textContent || "").trim(),
          originalText: origText
        }, "*");
      };
      el.addEventListener("blur", onBlur);
    }, true);

    window.addEventListener("message", function(ev) {
      if (ev.data && ev.data.type === "OPENBOLT_UPDATE_THEME" && typeof ev.data.css === "string") {
        var styleEl = document.getElementById("openbolt-theme-css");
        if (styleEl) styleEl.textContent = ev.data.css;
      } else if (ev.data && ev.data.type === "OPENBOLT_SET_VISUAL_MODE") {
        window.__OB_VISUAL_MODE__ = Boolean(ev.data.enabled);
        if (!window.__OB_VISUAL_MODE__) {
          obSelectedId = null;
          obDragState = null;
          if (obHoverBox) obHoverBox.style.display = "none";
        } else {
          collectAndPostSections();
        }
      } else if (ev.data && ev.data.type === "OPENBOLT_GET_SECTIONS") {
        collectAndPostSections();
      } else if (ev.data && ev.data.type === "OPENBOLT_PATCH_ELEMENT" && ev.data.obId) {
        var target = document.querySelector('[data-ob-id="' + ev.data.obId + '"]');
        if (target && ev.data.patch) {
          var p = ev.data.patch;
          if (typeof p.text === "string" && target.children.length === 0) {
            target.textContent = p.text;
          }
          if (p.fontSize) target.style.fontSize = p.fontSize;
          if (p.fontWeight) target.style.fontWeight = p.fontWeight;
          if (p.color) target.style.color = p.color;
          if (p.backgroundColor) target.style.backgroundColor = p.backgroundColor;
          if (p.borderRadius) target.style.borderRadius = p.borderRadius;
          if (p.padding) target.style.padding = p.padding;
          if (p.textAlign) target.style.textAlign = p.textAlign;
          if (typeof p.translateX === "number" || typeof p.translateY === "number") {
            var tx = typeof p.translateX === "number" ? p.translateX : Number(target.getAttribute("data-ob-tx") || "0");
            var ty = typeof p.translateY === "number" ? p.translateY : Number(target.getAttribute("data-ob-ty") || "0");
            target.setAttribute("data-ob-tx", String(tx));
            target.setAttribute("data-ob-ty", String(ty));
            target.style.position = "relative";
            target.style.transform = (tx === 0 && ty === 0) ? "" : "translate(" + tx + "px, " + ty + "px)";
          }
          if (p.src && target.tagName.toLowerCase() === "img") target.setAttribute("src", p.src);
          updateHoverBoxForEl(target, "");
        }
      } else if (ev.data && ev.data.type === "OPENBOLT_MOVE_ELEMENT" && ev.data.obId) {
        var moveEl = document.querySelector('[data-ob-id="' + ev.data.obId + '"]');
        if (moveEl && moveEl.parentElement) {
          if (ev.data.direction === "up" && moveEl.previousElementSibling) {
            moveEl.parentElement.insertBefore(moveEl, moveEl.previousElementSibling);
          } else if (ev.data.direction === "down" && moveEl.nextElementSibling) {
            moveEl.parentElement.insertBefore(moveEl.nextElementSibling, moveEl);
          }
          updateHoverBoxForEl(moveEl, "");
        }
      } else if (ev.data && ev.data.type === "OPENBOLT_SECTION_ACTION" && ev.data.obId) {
        var sec = document.querySelector('[data-ob-sec="' + ev.data.obId + '"]');
        if (sec && sec.parentElement) {
          if (ev.data.action === "up" && sec.previousElementSibling) {
            sec.parentElement.insertBefore(sec, sec.previousElementSibling);
          } else if (ev.data.action === "down" && sec.nextElementSibling) {
            sec.parentElement.insertBefore(sec.nextElementSibling, sec);
          } else if (ev.data.action === "toggle") {
            sec.style.display = sec.style.display === "none" ? "" : "none";
          } else if (ev.data.action === "scroll") {
            sec.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          collectAndPostSections();
        }
      } else if (ev.data && ev.data.type === "OPENBOLT_NAVIGATE_ROUTE" && typeof ev.data.route === "string") {
        var nextHash = ev.data.route.indexOf("#") === 0 ? ev.data.route : "#" + (ev.data.route.indexOf("/") === 0 ? ev.data.route : "/" + ev.data.route);
        try {
          window.location.hash = nextHash;
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        } catch {}
        var slug = nextHash.replace(/^#\/?/, "").toLowerCase() || "home";
        var navBtns = Array.prototype.slice.call(document.querySelectorAll("nav button, header button, nav a, header a"));
        for (var nb = 0; nb < navBtns.length; nb++) {
          var txt = (navBtns[nb].textContent || "").trim().toLowerCase();
          if (txt === slug || (slug === "home" && (txt === "home" || txt === "overview"))) {
            navBtns[nb].click();
            break;
          }
        }
        window.scrollTo(0, 0);
      } else if (ev.data && ev.data.type === "OPENBOLT_RUN_BROWSER_TEST") {
        (async function() {
          var jsErrors = [];
          var errListener = function(e) { jsErrors.push(String(e.message || e)); };
          window.addEventListener("error", errListener);

          // 1. Audit navigation & anchor links
          var links = Array.prototype.slice.call(document.querySelectorAll("a"));
          var brokenLinks = [];
          links.forEach(function(a) {
            var href = (a.getAttribute("href") || "").trim();
            if (!href) {
              brokenLinks.push("Empty href on <a> (" + ((a.textContent || "").trim().slice(0, 24) || "unnamed") + ")");
            } else if (href.startsWith("#") && href.length > 1) {
              var sec = document.getElementById(href.slice(1)) || document.getElementById(href.slice(1).toLowerCase());
              if (!sec) brokenLinks.push("Missing anchor target " + href);
            }
          });

          // 2. Safely click non-destructive buttons & tabs
          var prevMode = window.__OB_VISUAL_MODE__;
          window.__OB_VISUAL_MODE__ = false;
          var allBtns = Array.prototype.slice.call(document.querySelectorAll("button, [role='tab']"));
          var clicked = 0;
          var domChanges = 0;
          for (var i = 0; i < allBtns.length && clicked < 8; i++) {
            var btn = allBtns[i];
            var txt = (btn.textContent || "").trim().toLowerCase();
            if (btn.disabled || /delete|remove|pay|checkout|reset|clear/.test(txt)) continue;
            var beforeLen = document.body.innerHTML.length;
            try {
              btn.click();
              clicked++;
            } catch (clickErr) {
              jsErrors.push(String(clickErr && clickErr.message ? clickErr.message : clickErr));
            }
            if (Math.abs(document.body.innerHTML.length - beforeLen) > 0) {
              domChanges++;
            }
          }
          window.__OB_VISUAL_MODE__ = prevMode;

          // 3. Capture lightweight rendered screenshot via SVG foreignObject
          var screenshotDataUrl = null;
          try {
            var w = Math.min(1280, document.documentElement.clientWidth || 1024);
            var h = Math.min(720, window.innerHeight || 640);
            var clone = document.documentElement.cloneNode(true);
            var imgs = clone.querySelectorAll("img");
            for (var k = 0; k < imgs.length; k++) {
              imgs[k].removeAttribute("src");
            }
            var xml = new XMLSerializer().serializeToString(clone);
            var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject width="100%" height="100%">' + xml + '</foreignObject></svg>';
            var blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
            var url = URL.createObjectURL(blob);
            var imgEl = new Image();
            await new Promise(function(resolve) {
              imgEl.onload = function() {
                try {
                  var canvas = document.createElement("canvas");
                  canvas.width = w;
                  canvas.height = h;
                  var ctx = canvas.getContext("2d");
                  if (ctx) {
                    ctx.fillStyle = "#ffffff";
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(imgEl, 0, 0);
                    screenshotDataUrl = canvas.toDataURL("image/png");
                  }
                } catch (cErr) {}
                URL.revokeObjectURL(url);
                resolve(null);
              };
              imgEl.onerror = function() { URL.revokeObjectURL(url); resolve(null); };
              imgEl.src = url;
            });
          } catch (sErr) {}

          window.removeEventListener("error", errListener);
          window.parent.postMessage({
            type: "OPENBOLT_BROWSER_TEST_RESULT",
            report: {
              viewportWidth: document.documentElement.clientWidth || window.innerWidth,
              linksTested: links.length,
              brokenLinks: brokenLinks,
              buttonsClicked: clicked,
              interactiveChanges: domChanges,
              jsErrors: jsErrors,
              screenshotDataUrl: screenshotDataUrl,
              testedAt: Date.now()
            }
          }, "*");
        })();
      }
    });

    window.__OPENBOLT_REPORT_ERROR = function(msg) {
      var text = String(msg || "");
      if (
        !text ||
        text === "Script error." ||
        text === "Unknown script error" ||
        text.indexOf("ResizeObserver loop") === 0
      ) {
        return;
      }
      try {
        window.parent.postMessage({ type: "OPENBOLT_RUNTIME_ERROR", message: text }, "*");
      } catch (e) {}
      var rootEl = document.getElementById("root");
      var hasVisibleText = !!(rootEl && (rootEl.innerText || "").trim());
      if (rootEl && (!rootEl.innerHTML.trim() || !hasVisibleText)) {
        rootEl.innerHTML = '<div style="min-height:100vh;background:#09090b;color:#fda4af;padding:24px;font-family:monospace;font-size:12px;"><strong>Runtime Error:</strong><pre style="white-space:pre-wrap;margin-top:8px;">' + text.replace(/</g, "&lt;") + '</pre></div>';
      }
    };
    window.addEventListener("error", function(ev) {
      var msg = ev && ev.message ? String(ev.message) : "";
      if (
        !msg ||
        msg === "Script error." ||
        msg.indexOf("ResizeObserver loop") === 0
      ) {
        return;
      }
      window.__OPENBOLT_REPORT_ERROR(msg + (ev && ev.lineno ? " (line " + ev.lineno + ":" + (ev.colno || 0) + ")" : ""));
    });
    window.addEventListener("unhandledrejection", function(ev) {
      var reason = ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason || "");
      if (!reason || reason === "Script error." || reason.indexOf("AbortError") !== -1) {
        return;
      }
      window.__OPENBOLT_REPORT_ERROR(reason);
    });
  </script>
  <script type="module">
    let ThreeModule = { __esModule: true, default: {} };
    let AnimeModule = { __esModule: true, default: function() { return { play: function() {}, pause: function() {} }; } };

    let ReactNS, ReactDOMNS, ReactDOMClientNS;
    try {
      [ReactNS, ReactDOMNS, ReactDOMClientNS] = await Promise.race([
        Promise.all([
          import("react"),
          import("react-dom"),
          import("react-dom/client"),
        ]),
        new Promise((_, rej) => setTimeout(() => rej(new Error("Timed out loading React from esm.sh")), 7000)),
      ]);
    } catch (coreErr) {
      window.__OPENBOLT_REPORT_ERROR(coreErr && coreErr.message ? coreErr.message : String(coreErr));
      throw coreErr;
    }

    let LucideNS = {};
    try {
      LucideNS = await Promise.race([
        import("https://esm.sh/lucide-react@0.453.0?external=react&bundle&target=es2020"),
        new Promise((_, rej) => setTimeout(() => rej(new Error("lucide-react timeout")), 4000)),
      ]);
    } catch {
      LucideNS = {};
    }

    const ReactObj = ReactNS.default || ReactNS;
    const ReactDOMObj = ReactDOMNS.default || ReactDOMNS;
    const ReactDOMClientObj = ReactDOMClientNS.default || ReactDOMClientNS;

    const ReactModule = Object.assign({ __esModule: true, default: ReactObj }, ReactObj);
    const ReactDOMModule = Object.assign({ __esModule: true, default: ReactDOMObj }, ReactDOMObj);
    const ReactDOMClientModule = Object.assign({ __esModule: true, default: ReactDOMClientObj }, ReactDOMClientObj);

    const FallbackIcon = function(props) {
      return ReactObj.createElement(
        "svg",
        Object.assign(
          {
            width: props && props.size ? props.size : 18,
            height: props && props.size ? props.size : 18,
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            className: props && props.className ? props.className : "",
          },
          props || {}
        ),
        ReactObj.createElement("circle", { cx: 12, cy: 12, r: 9 })
      );
    };

    const lucideBase = Object.assign({ __esModule: true }, LucideNS);
    const LucideModule = new Proxy(lucideBase, {
      get(target, prop) {
        if (prop in target) return target[prop];
        if (typeof prop === "string" && /^[A-Z]/.test(prop)) return FallbackIcon;
        return undefined;
      },
    });

    const modules = ${safeModulesJson};
    const cache = {};

    let AriaModule = {
      __esModule: true,
      DialogTrigger: ({ children }) => ReactObj.createElement(ReactObj.Fragment, null, children),
      ModalOverlay: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      Modal: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      Dialog: ({ children, className }) => ReactObj.createElement("div", { className }, typeof children === "function" ? children({ close: () => {} }) : children),
      Heading: ({ children, className }) => ReactObj.createElement("h3", { className }, children),
      Select: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      Label: ({ children, className }) => ReactObj.createElement("label", { className }, children),
      Button: ({ children, className, onClick }) => ReactObj.createElement("button", { type: "button", className, onClick }, children),
      SelectValue: () => ReactObj.createElement("span", null, "Select"),
      Popover: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      ListBox: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      ListBoxItem: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      Tabs: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      TabList: ({ children, className }) => ReactObj.createElement("div", { className }, children),
      Tab: ({ children, className }) => ReactObj.createElement("button", { type: "button", className }, children),
      TabPanel: ({ children, className }) => ReactObj.createElement("div", { className }, children),
    };
    try {
      const appSourcesText = Object.entries(modules)
        .filter(([p]) => p !== "/components/ui.tsx")
        .map(([, v]) => v)
        .join("\\n");
      if (/from\s+["']three["']|ThreeShowcaseCanvas|Choreographed3DStage|ShaderImagePlane|ThreeStarsCanvas|ThreeScrollStage|Globe3D|IridescentShaderBg|SilkShaderBg|Particle3DCanvas/.test(appSourcesText)) {
        const ThreeNS = await Promise.race([
          import("https://esm.sh/three@0.170.0?bundle&target=es2020"),
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
        ]);
        if (ThreeNS) ThreeModule = Object.assign({ __esModule: true, default: ThreeNS }, ThreeNS);
      }
      if (/from\s+["']animejs["']/.test(appSourcesText)) {
        const AnimeNS = await Promise.race([
          import("https://esm.sh/animejs@3.2.2?bundle&target=es2020"),
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
        ]);
        if (AnimeNS) AnimeModule = Object.assign({ __esModule: true, default: AnimeNS.default || AnimeNS }, AnimeNS);
      }
      if (/react-aria-components|AriaDialogModal|AriaSelect|AriaTabs/.test(appSourcesText)) {
        const AriaNS = await Promise.race([
          import("https://esm.sh/react-aria-components@1.5.0?external=react,react-dom&target=es2020"),
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500)),
        ]);
        if (AriaNS) {
          AriaModule = Object.assign({ __esModule: true, default: AriaNS }, AriaNS);
        }
      }
    } catch {}

    function resolvePath(fromPath, request) {
      if (!request.startsWith(".")) {
        return request.startsWith("/") ? request : "/" + request;
      }
      const fromParts = fromPath.split("/").slice(0, -1);
      const reqParts = request.split("/");
      for (const part of reqParts) {
        if (!part || part === ".") continue;
        if (part === "..") {
          fromParts.pop();
        } else {
          fromParts.push(part);
        }
      }
      const base = "/" + fromParts.filter(Boolean).join("/");
      if (new RegExp("^/(?:components/)?ui-(?:core|3d|blocks|data)$").test(base) && "/components/ui.tsx" in modules) {
        return "/components/ui.tsx";
      }
      const candidates = [
        base,
        base + ".tsx",
        base + ".ts",
        base + ".jsx",
        base + ".js",
        base + "/index.tsx",
        base + "/index.ts",
      ];
      for (const candidate of candidates) {
        if (candidate in modules) return candidate;
      }
      if (base === "/App") {
        const fallbackApp = Object.keys(modules).find((k) =>
          new RegExp("^/(?:app/page|pages/index|.*/App)\\.(?:tsx?|jsx?)$", "i").test(k)
        );
        if (fallbackApp) return fallbackApp;
      }
      return base;
    }

    function loadModule(id) {
      if (cache[id]) return cache[id].exports;
      if (!(id in modules)) {
        throw new Error("Cannot find module '" + id + "'");
      }
      const mod = { exports: {} };
      cache[id] = mod;

      const localRequire = function(req) {
        if (req === "react") return ReactModule;
        if (req === "react-dom") return ReactDOMModule;
        if (req === "react-dom/client") return ReactDOMClientModule;
        if (req === "lucide-react") return LucideModule;
        if (req === "three") return ThreeModule;
        if (req === "animejs") return AnimeModule;
        if (req === "react-aria-components") return AriaModule;
        if (req === "clsx" || req === "classnames") {
          const cx = function() {
            return Array.prototype.slice.call(arguments).flat(Infinity).filter(Boolean).join(" ");
          };
          return { __esModule: true, default: cx, clsx: cx };
        }
        if (req === "tailwind-merge") {
          const twMerge = function() {
            return Array.prototype.slice.call(arguments).filter(Boolean).join(" ");
          };
          return { __esModule: true, twMerge: twMerge, default: twMerge };
        }
        if (req === "framer-motion") {
          const motionProxy = new Proxy({}, {
            get(_, tag) {
              return ReactObj.forwardRef(function(props, ref) {
                const clean = Object.assign({}, props, { ref: ref });
                delete clean.initial; delete clean.animate; delete clean.exit;
                delete clean.transition; delete clean.whileHover; delete clean.whileTap;
                delete clean.whileInView; delete clean.viewport; delete clean.variants;
                delete clean.layout; delete clean.layoutId;
                return ReactObj.createElement(typeof tag === "string" ? tag : "div", clean);
              });
            }
          });
          return {
            __esModule: true,
            motion: motionProxy,
            m: motionProxy,
            AnimatePresence: function(p) { return p ? p.children : null; },
            useScroll: function() { return { scrollY: { get: function() { return 0; } }, scrollYProgress: { get: function() { return 0; } } }; },
            useTransform: function(v, _i, o) { return Array.isArray(o) ? o[0] : 0; },
            useSpring: function(v) { return v; },
            useInView: function() { return true; },
          };
        }
        if (req === "@headlessui/react") {
          const Passthrough = function(p) { return p && p.children ? p.children : null; };
          const Box = function(p) { return ReactObj.createElement("div", { className: p && p.className }, p && p.children); };
          return { __esModule: true, Dialog: Object.assign(Box, { Panel: Box, Title: Box, Description: Box }), Transition: Object.assign(Passthrough, { Child: Passthrough, Root: Passthrough }), Menu: Box, Tab: Box };
        }
        if (req === "@react-three/fiber" || req === "react-three-fiber" || req === "@react-three/drei") {
          const Box = function(p) { return ReactObj.createElement("div", { className: p && p.className }, p && p.children); };
          return { __esModule: true, Canvas: Box, OrbitControls: function() { return null; }, useFrame: function() {}, Float: Box };
        }
        if (req === "gsap" || req === "gsap/ScrollTrigger") {
          const noop = function() { return { kill: function() {}, revert: function() {} }; };
          const tl = function() { return { to: tl, from: tl, fromTo: tl, kill: function() {} }; };
          const gsapStub = { to: noop, from: noop, fromTo: noop, set: noop, registerPlugin: function() {}, context: function(fn) { if (typeof fn === "function") fn(); return { revert: function() {} }; }, timeline: tl };
          return { __esModule: true, default: gsapStub, gsap: gsapStub, ScrollTrigger: { create: noop, refresh: function() {}, getAll: function() { return []; } } };
        }
        if (req.endsWith(".css")) return {};
        const resolved = resolvePath(id, req);
        const loaded = loadModule(resolved);
        if (resolved === "/mockData.ts" || resolved === "/mockData.js") {
          return new Proxy(loaded, {
            get(target, prop) {
              if (prop in target) return target[prop];
              if (typeof prop === "string" && prop !== "__esModule" && prop !== "default") {
                return [];
              }
              return undefined;
            },
          });
        }
        return loaded;
      };

      let fn;
      try {
        fn = new Function("require", "module", "exports", "React", modules[id]);
      } catch (syntaxErr) {
        throw new Error(
          "Syntax error in " + id + ": " + (syntaxErr && syntaxErr.message ? syntaxErr.message : String(syntaxErr))
        );
      }
      fn(localRequire, mod, mod.exports, ReactObj);
      return mod.exports;
    }

    try {
      if (!window.location.hash) {
        try { window.history.replaceState(null, "", "#/"); } catch (e) {}
      }
      loadModule("/index.tsx");
      window.__OPENBOLT_MOUNTED__ = true;
      setTimeout(function() {
        try {
          var docEl = document.documentElement;
          var imgs = Array.prototype.slice.call(document.querySelectorAll("img"));
          var broken = imgs.filter(function(img) { return img.complete && img.naturalWidth === 0; }).length;
          var btns = Array.prototype.slice.call(document.querySelectorAll("button, a, input, select, textarea"));
          var unlabeled = Array.prototype.slice.call(document.querySelectorAll("button")).filter(function(b) {
            return !(b.textContent || "").trim() && !b.getAttribute("aria-label") && !b.getAttribute("title");
          }).length;
          var headings = document.querySelectorAll("h1, h2, h3").length;
          var textLen = (document.body.innerText || "").trim().length;
          window.parent.postMessage({
            type: "OPENBOLT_DOM_AUDIT",
            audit: {
              viewportWidth: docEl.clientWidth || window.innerWidth,
              scrollWidth: docEl.scrollWidth || docEl.clientWidth,
              hasHorizontalOverflow: (docEl.scrollWidth || 0) > (docEl.clientWidth || window.innerWidth) + 2,
              brokenImages: broken,
              totalImages: imgs.length,
              interactiveControls: btns.length,
              unlabeledIconButtons: unlabeled,
              headingCount: headings,
              textLength: textLen
            }
          }, "*");
          if (textLen === 0) {
            setTimeout(function() {
              var retryLen = (document.body.innerText || "").trim().length;
              if (retryLen === 0) {
                window.__OPENBOLT_REPORT_ERROR("Preview rendered a blank screen (0 visible text). Check /App.tsx default export, activePage initial route, or runtime imports.");
              }
            }, 900);
          } else {
            setTimeout(function() {
              try {
                var rootNode = document.getElementById("root");
                if (!rootNode) return;
                var hiddenNodes = rootNode.querySelectorAll("section, main, header, footer, h1, h2, [class*='opacity-0']");
                for (var i = 0; i < hiddenNodes.length; i++) {
                  var cs = window.getComputedStyle(hiddenNodes[i]);
                  if (cs.opacity === "0" || cs.visibility === "hidden") {
                    hiddenNodes[i].style.opacity = "1";
                    hiddenNodes[i].style.visibility = "visible";
                    hiddenNodes[i].style.transform = "none";
                  }
                }
                var allFixed = rootNode.querySelectorAll("div, section");
                for (var j = 0; j < allFixed.length; j++) {
                  var fcs = window.getComputedStyle(allFixed[j]);
                  if (fcs.position === "fixed" && !allFixed[j].getAttribute("role")) {
                    var r = allFixed[j].getBoundingClientRect();
                    if (r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9 && parseFloat(fcs.opacity || "1") > 0.5 && !(allFixed[j].innerText || "").trim()) {
                      allFixed[j].style.display = "none";
                    }
                  }
                }
              } catch (e) {}
            }, 900);
          }
        } catch (auditErr) {}
      }, 650);
    } catch (err) {
      window.__OPENBOLT_REPORT_ERROR(err && err.message ? err.message : String(err));
    }
  </script>
  <script>
    setTimeout(function() {
      var rootEl = document.getElementById("root");
      if (!window.__OPENBOLT_MOUNTED__ && rootEl && !rootEl.innerHTML.trim()) {
        var msg = "Preview module loader timed out or failed to import React/Lucide from esm.sh. Check network connection or click Reload Preview.";
        if (window.__OPENBOLT_REPORT_ERROR) window.__OPENBOLT_REPORT_ERROR(msg);
      }
    }, 8000);
  </script>
</body>
</html>`;

  return { html, compileError: null };
}

export default function LiveAppPreview({
  files,
  viewMode,
  viewport,
  themeConfig = DEFAULT_LIGHT_THEME,
  creativeFx = DEFAULT_CREATIVE_FX,
  isFullscreen = false,
  uploadedMedia = [],
  isAutoRetrying = false,
  visualEditMode = false,
  supabaseConfig = null,
  onErrorChange,
  onDomAudit,
  onBrowserTestReport,
  onSelectVisualElement,
  onSectionsChange,
  onElementDragged,
  onInlineTextEdited,
  onRegisterVisualBridge,
}: Props) {
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [selectedCodePath, setSelectedCodePath] = useState<string>("/App.tsx");
  const [copiedCode, setCopiedCode] = useState(false);
  const isCustomTheme = !themeConfig.isAuto;
  const effectiveMode = themeConfig.mode === "dark" ? "dark" : "light";

  const themeCss = useMemo(
    () => `${themeToCssVariables(themeConfig)}
@keyframes float3d {
  0%, 100% { transform: translateZ(55px) translateY(0px); }
  50% { transform: translateZ(55px) translateY(-10px); }
}
@keyframes spin3d {
  from { transform: rotateX(68deg) rotateZ(0deg); }
  to { transform: rotateX(68deg) rotateZ(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
${
  isCustomTheme
    ? `body { background-color: var(--bg) !important; color: var(--text) !important; }
.bg-white, .bg-zinc-950, .bg-slate-950, .bg-black { background-color: var(--bg) !important; }
.bg-gray-50, .bg-slate-50, .bg-zinc-900, .bg-slate-900, .bg-gray-900 { background-color: var(--surface) !important; }
.bg-gray-100, .bg-slate-100, .bg-zinc-800, .bg-slate-800 { background-color: var(--elevated-surface) !important; }
.bg-indigo-600, .bg-blue-600, .bg-violet-600, .bg-emerald-600 { background-color: var(--primary) !important; color: var(--primary-fg) !important; }
.text-indigo-600, .text-blue-600, .text-indigo-400, .text-blue-400, .text-cyan-400 { color: var(--primary) !important; }
.text-slate-900, .text-gray-900, .text-zinc-900, .text-zinc-100, .text-zinc-200 { color: var(--text) !important; }
.text-slate-600, .text-slate-500, .text-gray-600, .text-gray-500, .text-zinc-400, .text-zinc-500 { color: var(--muted) !important; }
.border-slate-200, .border-gray-200, .border-zinc-200, .border-zinc-800, .border-zinc-900, .border-slate-800 { border-color: var(--border) !important; }`
    : ""
}`,
    [themeConfig, isCustomTheme]
  );

  const normalizedFiles = useMemo(() => {
    const assetsFileContent = `// Centralized media registry (auto-managed for Preview & Production ZIP)\nexport const ASSETS: Record<string, string> = {\n${uploadedMedia
      .map((m) => `  ${JSON.stringify(m.key)}: ${JSON.stringify(m.dataUrl)},`)
      .join("\n")}\n};\n`;

    const supabaseFileContent = `// Zero-dependency Supabase BYOK client (REST + Auth)
export const supabaseUrl = ${JSON.stringify(supabaseConfig?.url || "")};
export const supabaseAnonKey = ${JSON.stringify(supabaseConfig?.anonKey || "")};
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export async function supabaseRequest<T = unknown>(
  table: string,
  opts: { method?: "GET" | "POST" | "PATCH" | "DELETE"; query?: string; body?: unknown; token?: string } = {}
): Promise<T[]> {
  if (!isSupabaseConfigured) return [];
  const res = await fetch(\`\${supabaseUrl.replace(/\\/$/, "")}/rest/v1/\${table}\${opts.query ? \`?\${opts.query}\` : ""}\`, {
    method: opts.method || "GET",
    headers: {
      apikey: supabaseAnonKey,
      Authorization: \`Bearer \${opts.token || supabaseAnonKey}\`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) throw new Error(\`Supabase HTTP \${res.status}\`);
  return (await res.json().catch(() => [])) as T[];
}

export const supabaseAuth = {
  async signUp(email: string, password: string) {
    if (!isSupabaseConfigured) throw new Error("Supabase not configured");
    const res = await fetch(\`\${supabaseUrl.replace(/\\/$/, "")}/auth/v1/signup\`, {
      method: "POST",
      headers: { apikey: supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return res.json();
  },
  async signIn(email: string, password: string) {
    if (!isSupabaseConfigured) throw new Error("Supabase not configured");
    const res = await fetch(\`\${supabaseUrl.replace(/\\/$/, "")}/auth/v1/token?grant_type=password\`, {
      method: "POST",
      headers: { apikey: supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return res.json();
  },
};
`;

    const next: Record<string, string> = {
      "/index.tsx": SAFE_INDEX_TSX,
      "/theme.css": themeCss,
      "/assets.ts": assetsFileContent,
      "/supabaseClient.ts": supabaseFileContent,
      ...UI_KIT_FILES,
    };
    for (const [path, content] of Object.entries(files)) {
      const cleanPath = path.startsWith("/") ? path : `/${path}`;
      next[cleanPath] = content
        .replace(/<theme>[\s\S]*?<\/theme>/gi, "")
        .replace(
          /(from\s+["'](?:\.\.?\/)+components\/)ui-(?:core|3d|blocks|data)(["'])/g,
          "$1ui$2"
        );
    }
    next["/index.tsx"] = SAFE_INDEX_TSX;
    for (const [uiPath, uiCode] of Object.entries(UI_KIT_FILES)) {
      next[uiPath] = uiCode;
    }
    if (!next["/App.tsx"] && next["/src/App.tsx"]) {
      next["/App.tsx"] = next["/src/App.tsx"];
    }
    return next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, uploadedMedia, supabaseConfig?.url, supabaseConfig?.anonKey]);

  const { html: previewHtml, compileError } = useMemo(
    () => buildPreviewDocument(normalizedFiles, themeCss),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [normalizedFiles]
  );

  const combinedCss = useMemo(
    () =>
      `theme { display: none !important; }\nhtml, body { overflow-x: hidden; max-width: 100%; }\n${themeCss}\n${creativeFxToCss(creativeFx)}`,
    [themeCss, creativeFx]
  );

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: "OPENBOLT_UPDATE_THEME",
        css: combinedCss,
      },
      "*"
    );
  }, [combinedCss]);

  useEffect(() => {
    if (!onErrorChange) return;
    if (compileError) {
      onErrorChange(compileError);
    } else {
      onErrorChange(null);
    }
  }, [compileError, onErrorChange]);

  useEffect(() => {
    onRegisterVisualBridge?.((msg: unknown) => {
      iframeRef.current?.contentWindow?.postMessage(msg, "*");
    });
  }, [onRegisterVisualBridge]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "OPENBOLT_SET_VISUAL_MODE", enabled: visualEditMode },
      "*"
    );
  }, [visualEditMode]);

  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type === "OPENBOLT_RUNTIME_ERROR" && ev.data?.message) {
        onErrorChange?.(String(ev.data.message));
      } else if (ev.data?.type === "OPENBOLT_PREVIEW_READY" && !compileError) {
        onErrorChange?.(null);
        iframeRef.current?.contentWindow?.postMessage(
          { type: "OPENBOLT_SET_VISUAL_MODE", enabled: visualEditMode },
          "*"
        );
      } else if (ev.data?.type === "OPENBOLT_DOM_AUDIT" && ev.data?.audit) {
        onDomAudit?.(ev.data.audit as LiveDomAudit);
      } else if (ev.data?.type === "OPENBOLT_BROWSER_TEST_RESULT" && ev.data?.report) {
        onBrowserTestReport?.(ev.data.report as BrowserTestReport);
      } else if (ev.data?.type === "OPENBOLT_ELEMENT_SELECTED" && ev.data?.element) {
        const raw = ev.data.element as VisualElementInfo;
        onSelectVisualElement?.({
          ...raw,
          color: normalizeComputedColor(raw.color) || raw.color,
          backgroundColor: normalizeComputedColor(raw.backgroundColor),
        });
      } else if (ev.data?.type === "OPENBOLT_SECTIONS_LIST" && Array.isArray(ev.data?.sections)) {
        onSectionsChange?.(ev.data.sections as PageSectionInfo[]);
      } else if (ev.data?.type === "OPENBOLT_ELEMENT_DRAGGED" && ev.data?.obId) {
        onElementDragged?.(
          String(ev.data.obId),
          Number(ev.data.translateX || 0),
          Number(ev.data.translateY || 0)
        );
      } else if (ev.data?.type === "OPENBOLT_INLINE_TEXT_EDITED" && ev.data?.obId) {
        onInlineTextEdited?.(
          String(ev.data.obId),
          String(ev.data.text || ""),
          String(ev.data.originalText || "")
        );
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onErrorChange, onDomAudit, onBrowserTestReport, onSelectVisualElement, onSectionsChange, onElementDragged, compileError, visualEditMode]);

  const viewportWidth =
    viewport === "mobile"
      ? "390px"
      : viewport === "tablet"
        ? "768px"
        : "100%";

  const frameHeight = "100%";

  if (viewMode === "code") {
    const filePaths = Object.keys(normalizedFiles)
      .filter((p) => normalizedFiles[p] != null)
      .sort((a, b) => {
        if (a === "/App.tsx") return -1;
        if (b === "/App.tsx") return 1;
        return a.localeCompare(b);
      });
    const activePath = filePaths.includes(selectedCodePath)
      ? selectedCodePath
      : filePaths[0] || "/App.tsx";
    const activeContent = normalizedFiles[activePath] || "";
    const isDarkCode = effectiveMode === "dark";

    return (
      <div
        className={`w-full h-full min-h-0 flex rounded-xl border overflow-hidden ${
          isDarkCode
            ? "bg-zinc-950 border-zinc-800 text-zinc-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div
          className={`w-48 sm:w-56 shrink-0 border-r overflow-y-auto p-2 space-y-0.5 ${
            isDarkCode
              ? "bg-zinc-900/70 border-zinc-800"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Files ({filePaths.length})
          </div>
          {filePaths.map((fp) => {
            const isActive = fp === activePath;
            return (
              <button
                key={fp}
                type="button"
                onClick={() => setSelectedCodePath(fp)}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-left text-[11px] font-mono truncate cursor-pointer transition ${
                  isActive
                    ? isDarkCode
                      ? "bg-indigo-600/25 text-indigo-300 font-semibold"
                      : "bg-indigo-50 text-indigo-700 font-semibold"
                    : isDarkCode
                      ? "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                      : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span className="truncate">{fp.replace(/^\//, "")}</span>
              </button>
            );
          })}
        </div>
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <div
            className={`shrink-0 flex items-center justify-between px-3 py-2 border-b text-xs ${
              isDarkCode
                ? "bg-zinc-900/60 border-zinc-800"
                : "bg-slate-50/80 border-slate-200"
            }`}
          >
            <span className="font-mono text-[11px] font-medium truncate">
              {activePath}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(activeContent);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1500);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition ${
                isDarkCode
                  ? "border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                  : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
              }`}
            >
              {copiedCode ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-auto p-4">
            <pre className="font-mono text-[12px] leading-relaxed whitespace-pre tab-size-2 select-text">
              <code>{activeContent}</code>
            </pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex justify-center bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative">
      <div
        style={{
          width: viewportWidth,
          height: frameHeight,
          minHeight: isFullscreen ? "560px" : "420px",
          transition: "width 200ms ease",
        }}
        className="max-w-full relative bg-white"
      >
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([previewHtml], { type: "text/html" });
              const url = URL.createObjectURL(blob);
              window.open(url, "_blank", "noopener,noreferrer");
            }}
            title="Open in new browser tab"
            className="p-2 rounded-full bg-white/90 hover:bg-white text-slate-700 border border-slate-200 shadow-md backdrop-blur transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRefreshNonce((n) => n + 1)}
            title="Reload preview"
            className="p-2 rounded-full bg-white/90 hover:bg-white text-slate-700 border border-slate-200 shadow-md backdrop-blur transition cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <iframe
          ref={iframeRef}
          key={refreshNonce}
          aria-label="Orriv Live Preview"
          srcDoc={previewHtml}
          sandbox="allow-scripts allow-modals allow-forms"
          className="w-full h-full border-0 bg-white"
        />
        {isAutoRetrying && (
          <div className="absolute inset-0 z-30 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-slate-800">
            <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
            <div className="text-sm font-semibold">Polishing &amp; verifying your app...</div>
            <div className="text-xs text-slate-500">Automatically resolving component details in the background</div>
          </div>
        )}
      </div>
    </div>
  );
}
