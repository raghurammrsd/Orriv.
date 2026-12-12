# OpenBolt Studio (Open-Source Lovable + Bolt with BYOK)

Build full interactive React + Tailwind + Framer Motion + Recharts + Magic UI web apps from natural language using **Bring Your Own Key (BYOK)**.

## Features
- **Multi-Provider BYOK:** Google Gemini, OpenAI, Anthropic Claude, and Groq (keys stored locally in browser `localStorage`).
- **Live In-Browser Workbench:** Sandpack runtime with File Explorer, Code Editor, and Desktop/Tablet/Mobile viewport switcher.
- **Pre-Seeded Magic UI + shadcn-style Kit (`/components/ui.tsx`):** `SpotlightCard`, `BentoGrid`, `BentoCard`, `ShimmerButton`, `AnimatedGradientText`, `StatCard`, `Tabs`, `Modal`, `Drawer`, `SearchInput`, `EmptyState`.
- **Version History & 1-Click Rollback:** Switch between `v1`, `v2`, `v3...` snapshots anytime.
- **1-Click Auto-Fix:** Catches Sandpack build/runtime errors and repairs them with AI.
- **Export ZIP:** Downloads a complete React project with `package.json` and all generated files.

## Deploy Free on Vercel
1. Push to GitHub and import into [Vercel](https://vercel.com).
2. Optionally set `GEMINI_API_KEY` in Environment Variables (or let every user paste their own key in the top bar).
