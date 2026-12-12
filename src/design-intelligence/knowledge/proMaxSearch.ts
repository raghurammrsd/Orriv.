/**
 * BM25 Search & Retrieval Engine for Orriv Design Intelligence
 * Adapted from UI/UX Pro Max (MIT License — Copyright (c) 2024 Next Level Builder)
 */

import {
  PRO_MAX_COLORS,
  PRO_MAX_LANDING,
  PRO_MAX_MOTION,
  PRO_MAX_PRODUCTS,
  PRO_MAX_REASONING,
  PRO_MAX_STYLES,
  PRO_MAX_TYPOGRAPHY,
  PRO_MAX_UX,
} from "./proMaxData";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function rankBm25<T extends Record<string, string>>(
  items: readonly T[],
  query: string,
  textFn: (item: T) => string,
  topN = 3
): T[] {
  const qTokens = tokenize(query);
  if (qTokens.length === 0 || items.length === 0) return items.slice(0, topN);

  const docs = items.map((it) => tokenize(textFn(it)));
  const avgDl =
    docs.reduce((acc, d) => acc + d.length, 0) / Math.max(1, docs.length);
  const k1 = 1.5;
  const b = 0.75;

  const df = new Map<string, number>();
  for (const doc of docs) {
    for (const term of new Set(doc)) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const N = docs.length;
  const scored = items.map((item, idx) => {
    const doc = docs[idx];
    const tf = new Map<string, number>();
    for (const term of doc) tf.set(term, (tf.get(term) || 0) + 1);

    let score = 0;
    for (const q of qTokens) {
      const freq = tf.get(q) || 0;
      if (!freq) continue;
      const docFreq = df.get(q) || 0;
      const idf = Math.log((N - docFreq + 0.5) / (docFreq + 0.5) + 1);
      const num = freq * (k1 + 1);
      const den = freq + k1 * (1 - b + (b * doc.length) / Math.max(1, avgDl));
      score += idf * (num / den);
    }
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topN).map((s) => s.item);
}

export interface ProMaxRetrievalResult {
  product: (typeof PRO_MAX_PRODUCTS)[number];
  style: (typeof PRO_MAX_STYLES)[number];
  color: (typeof PRO_MAX_COLORS)[number];
  typography: (typeof PRO_MAX_TYPOGRAPHY)[number];
  landing: (typeof PRO_MAX_LANDING)[number];
  motion: (typeof PRO_MAX_MOTION)[number];
  reasoning: (typeof PRO_MAX_REASONING)[number];
  uxRules: (typeof PRO_MAX_UX)[number][];
}

export function retrieveProMaxDesignKnowledge(
  prompt: string,
  diversePick = true
): ProMaxRetrievalResult {
  const pick = <T,>(arr: T[], idxIfDeterministic = 0): T => {
    if (!diversePick || arr.length <= 1) return arr[idxIfDeterministic] || arr[0];
    const pool = arr.slice(0, Math.min(3, arr.length));
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const productMatches = rankBm25(
    PRO_MAX_PRODUCTS,
    prompt,
    (p) => `${p.product} ${p.keywords} ${p.primaryStyle} ${p.considerations}`,
    3
  );
  const product = productMatches[0];

  const enrichedQuery = `${prompt} ${product?.product || ""} ${product?.primaryStyle || ""} ${product?.colorFocus || ""}`;

  const styleMatches = rankBm25(
    PRO_MAX_STYLES,
    enrichedQuery,
    (s) => `${s.name} ${s.type} ${s.keywords} ${s.bestFor} ${s.effects}`,
    4
  );
  const colorMatches = rankBm25(
    PRO_MAX_COLORS,
    enrichedQuery,
    (c) => `${c.product} ${c.notes}`,
    3
  );
  const typeMatches = rankBm25(
    PRO_MAX_TYPOGRAPHY,
    enrichedQuery,
    (t) => `${t.name} ${t.category} ${t.mood} ${t.bestFor} ${t.notes}`,
    4
  );
  const landingMatches = rankBm25(
    PRO_MAX_LANDING,
    enrichedQuery,
    (l) => `${l.name} ${l.keywords} ${l.sections} ${l.effects}`,
    4
  );
  const motionMatches = rankBm25(
    PRO_MAX_MOTION,
    enrichedQuery,
    (m) => `${m.category} ${m.tier} ${m.keywords} ${m.trigger}`,
    3
  );
  const reasoningMatches = rankBm25(
    PRO_MAX_REASONING,
    enrichedQuery,
    (r) => `${r.category} ${r.pattern} ${r.stylePriority} ${r.colorMood} ${r.antiPatterns}`,
    3
  );
  const uxRules = rankBm25(
    PRO_MAX_UX,
    enrichedQuery,
    (u) => `${u.category} ${u.issue} ${u.keywords} ${u.doRule}`,
    3
  );

  return {
    product,
    style: pick(styleMatches),
    color: pick(colorMatches),
    typography: pick(typeMatches),
    landing: pick(landingMatches),
    motion: motionMatches[0],
    reasoning: reasoningMatches[0],
    uxRules,
  };
}
