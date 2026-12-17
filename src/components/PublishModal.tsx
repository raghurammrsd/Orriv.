"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { Rocket, X, ExternalLink, CheckCircle2, AlertCircle, KeyRound, Globe, GitBranch, Share2, Download, Copy, Check } from "lucide-react";
import type { GeneratedFiles, ThemeConfig } from "@/lib/types";
import { buildDeployFileMap, buildNextJsFileMap } from "@/lib/exportBuilder";
import { publishGistSnapshot } from "@/lib/cloudSync";

interface Props {
  open: boolean;
  onClose: () => void;
  projectName: string;
  files: GeneratedFiles | null;
  themeConfig: ThemeConfig;
  vercelToken: string;
  githubToken: string;
  onSaveTokens: (tokens: { vercel?: string; github?: string }) => void;
}

export default function PublishModal({
  open,
  onClose,
  projectName,
  files,
  themeConfig,
  vercelToken,
  githubToken,
  onSaveTokens,
}: Props) {
  const [target, setTarget] = useState<"vercel" | "github" | "cloudflare" | "share">("vercel");
  const [vToken, setVToken] = useState(vercelToken);
  const [gToken, setGToken] = useState(githubToken);
  const [repoName, setRepoName] = useState(
    (projectName || "orriv-site").toLowerCase().replace(/[^a-z0-9-]+/g, "-")
  );
  const [deploying, setDeploying] = useState(false);
  const [liveUrl, setLiveUrl] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleDownloadNextJs = async () => {
    if (!files) return;
    const nextMap = buildNextJsFileMap(projectName, files, themeConfig);
    const zip = new JSZip();
    for (const [p, content] of Object.entries(nextMap)) {
      zip.file(p, content);
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(repoName || "orriv-next").toLowerCase()}-nextjs.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateShareLink = async () => {
    if (!files || !gToken.trim()) {
      setError("Paste a GitHub Personal Access Token (with gist scope) to create a shareable link.");
      return;
    }
    setDeploying(true);
    setError(null);
    setLiveUrl(null);
    onSaveTokens({ github: gToken.trim() });
    try {
      const { shareUrl } = await publishGistSnapshot(gToken.trim(), {
        projectName: projectName || "Orriv Site",
        files,
        themeConfig,
        createdAt: Date.now(),
      });
      setLiveUrl(shareUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Share snapshot failed.");
    } finally {
      setDeploying(false);
    }
  };

  const handleDeployVercel = async () => {
    if (!files || !vToken.trim()) {
      setError("Paste your free Vercel Personal Access Token first.");
      return;
    }
    setDeploying(true);
    setError(null);
    setLiveUrl(null);
    onSaveTokens({ vercel: vToken.trim() });
    try {
      const fileMap = buildDeployFileMap(projectName, files, themeConfig);
      const safeName = (repoName || "orriv-site")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .slice(0, 48);
      const res = await fetch("https://api.vercel.com/v13/deployments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${vToken.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: safeName,
          files: Object.entries(fileMap).map(([file, data]) => ({ file, data })),
          projectSettings: {
            framework: "vite",
            buildCommand: "npm run build",
            outputDirectory: "dist",
          },
          target: "production",
        }),
      });
      const j = (await res.json()) as { url?: string; error?: { message?: string } };
      if (!res.ok || !j.url) {
        throw new Error(j.error?.message || `Vercel HTTP ${res.status}`);
      }
      setLiveUrl(j.url.startsWith("http") ? j.url : `https://${j.url}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vercel deployment failed.");
    } finally {
      setDeploying(false);
    }
  };

  const handlePushGitHub = async () => {
    if (!files || !gToken.trim()) {
      setError("Paste a GitHub Personal Access Token (with repo scope) first.");
      return;
    }
    setDeploying(true);
    setError(null);
    setLiveUrl(null);
    onSaveTokens({ github: gToken.trim() });
    try {
      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${gToken.trim()}`,
          Accept: "application/vnd.github+json",
        },
      });
      const userJson = (await userRes.json()) as { login?: string; message?: string };
      if (!userRes.ok || !userJson.login) {
        throw new Error(userJson.message || "Invalid GitHub token.");
      }
      const owner = userJson.login;
      const safeRepo = (repoName || "orriv-site").replace(/[^a-zA-Z0-9._-]+/g, "-");

      await fetch("https://api.github.com/user/repos", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${gToken.trim()}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: safeRepo, private: false, auto_init: true }),
      });

      const fileMap = buildDeployFileMap(projectName, files, themeConfig);
      for (const [path, content] of Object.entries(fileMap)) {
        const existing = await fetch(
          `https://api.github.com/repos/${owner}/${safeRepo}/contents/${path}`,
          {
            headers: {
              Authorization: `Bearer ${gToken.trim()}`,
              Accept: "application/vnd.github+json",
            },
          }
        );
        const existingJson = existing.ok ? ((await existing.json()) as { sha?: string }) : {};
        await fetch(`https://api.github.com/repos/${owner}/${safeRepo}/contents/${path}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${gToken.trim()}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: `Publish ${path} from Orriv Studio`,
            content: btoa(unescape(encodeURIComponent(content))),
            ...(existingJson.sha ? { sha: existingJson.sha } : {}),
          }),
        });
      }

      setLiveUrl(`https://github.com/${owner}/${safeRepo}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "GitHub publish failed.");
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Rocket className="w-4 h-4 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-950">1-Click Live Publish</h3>
              <p className="text-[11px] text-slate-500">
                Deploy directly using your own free Vercel, GitHub, or Cloudflare account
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

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "vercel" as const, label: "Vercel", icon: Globe },
              { id: "github" as const, label: "GitHub Repo", icon: GitBranch },
              { id: "cloudflare" as const, label: "Cloudflare", icon: Rocket },
              { id: "share" as const, label: "Share Link", icon: Share2 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTarget(item.id);
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                    target === item.id
                      ? "bg-indigo-50 border-indigo-600 text-indigo-700"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Project / Repo Name</label>
            <input
              type="text"
              value={repoName}
              onChange={(e) => setRepoName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {target === "vercel" && (
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                <span>Vercel Access Token (stored encrypted in browser)</span>
              </label>
              <input
                type="password"
                value={vToken}
                onChange={(e) => setVToken(e.target.value)}
                placeholder="Paste your free Vercel token..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={deploying || !files}
                onClick={handleDeployVercel}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer transition"
              >
                {deploying ? "Deploying to Vercel..." : "Deploy Live to Vercel"}
              </button>
            </div>
          )}

          {target === "github" && (
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                <span>GitHub Personal Access Token (repo scope)</span>
              </label>
              <input
                type="password"
                value={gToken}
                onChange={(e) => setGToken(e.target.value)}
                placeholder="ghp_..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={deploying || !files}
                onClick={handlePushGitHub}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer transition"
              >
                {deploying ? "Pushing Repository to GitHub..." : "Create & Push GitHub Repo"}
              </button>
            </div>
          )}

          {target === "cloudflare" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-2 leading-relaxed">
              <div className="font-semibold text-slate-900">Deploy Free on Cloudflare Pages:</div>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Push your site to GitHub using the <strong>GitHub Repo</strong> tab above (or click <strong>Export</strong>).</li>
                <li>Open Cloudflare Dashboard → Workers &amp; Pages → Connect GitHub repo.</li>
                <li>Set Build command: <code className="px-1 bg-white rounded border">npm run build</code> and Output: <code className="px-1 bg-white rounded border">dist</code>.</li>
              </ol>
            </div>
          )}

          {target === "share" && (
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                <span>GitHub Token (gist scope) for Cloud Sync &amp; Read-Only Link</span>
              </label>
              <input
                type="password"
                value={gToken}
                onChange={(e) => setGToken(e.target.value)}
                placeholder="ghp_..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={deploying || !files}
                onClick={handleCreateShareLink}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer transition"
              >
                {deploying ? "Creating Shareable Snapshot..." : "Create Shareable Preview Link"}
              </button>
            </div>
          )}

          {files && (
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">Need Node/API routes &amp; SSR?</span>
              <button
                type="button"
                onClick={handleDownloadNextJs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-600" />
                <span>Export Next.js Full-Stack (.zip)</span>
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {liveUrl && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <span className="flex items-center gap-1.5 font-semibold truncate">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span className="truncate">{liveUrl}</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(liveUrl);
                    setCopiedShare(true);
                    setTimeout(() => setCopiedShare(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 font-semibold cursor-pointer"
                >
                  {copiedShare ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedShare ? "Copied" : "Copy"}</span>
                </button>
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
