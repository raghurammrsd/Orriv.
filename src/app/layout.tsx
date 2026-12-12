import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Orriv — Free AI Visual Website Builder & Color Studio",
  description:
    "Design, visually edit, and ship production React & Tailwind websites with your own AI API key or local Ollama.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
