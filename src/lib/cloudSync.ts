import type { GeneratedFiles, ThemeConfig } from "./types";

export interface SharedSnapshot {
  projectName: string;
  files: GeneratedFiles;
  themeConfig: ThemeConfig;
  createdAt: number;
}

export async function publishGistSnapshot(
  githubToken: string,
  snapshot: SharedSnapshot
): Promise<{ gistId: string; shareUrl: string; gistUrl: string }> {
  const res = await fetch("https://api.github.com/gists", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${githubToken.trim()}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      description: `Orriv Studio Snapshot: ${snapshot.projectName}`,
      public: false,
      files: {
        "orriv-snapshot.json": {
          content: JSON.stringify(snapshot, null, 2),
        },
      },
    }),
  });
  const j = (await res.json()) as { id?: string; html_url?: string; message?: string };
  if (!res.ok || !j.id) {
    throw new Error(j.message || `GitHub Gist HTTP ${res.status}`);
  }
  const shareUrl = `${window.location.origin}/?share=${j.id}`;
  return {
    gistId: j.id,
    shareUrl,
    gistUrl: j.html_url || `https://gist.github.com/${j.id}`,
  };
}

export async function loadGistSnapshot(gistId: string): Promise<SharedSnapshot | null> {
  const cleanId = gistId.trim().replace(/[^a-zA-Z0-9]/g, "");
  if (!cleanId) return null;
  const res = await fetch(`https://api.github.com/gists/${cleanId}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) return null;
  const j = (await res.json()) as {
    files?: Record<string, { content?: string }>;
  };
  const raw = j.files?.["orriv-snapshot.json"]?.content;
  if (!raw) return null;
  return JSON.parse(raw) as SharedSnapshot;
}
