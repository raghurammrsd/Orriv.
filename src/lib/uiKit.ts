import type { GeneratedFiles } from "./types";

const UI_CORE = `import React, { useState } from "react";
import { Search, X } from "lucide-react";

export type AccentTheme = "indigo" | "violet" | "emerald" | "rose" | "amber" | "cyan";

export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export function safeNode(val: unknown): React.ReactNode {
  if (val == null || typeof val === "boolean") return null;
  if (
    typeof val === "string" ||
    typeof val === "number" ||
    React.isValidElement(val)
  ) {
    return val;
  }
  if (Array.isArray(val)) return val.map((v, i) => <React.Fragment key={i}>{safeNode(v)}</React.Fragment>);
  if (typeof val === "object") {
    const o = val as Record<string, unknown>;
    if (typeof o.label === "string" && typeof o.onClick === "function") {
      return (
        <button
          type="button"
          onClick={o.onClick as () => void}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-fg)] hover:opacity-90 transition cursor-pointer"
        >
          {o.label}
        </button>
      );
    }
    return String(o.label ?? o.text ?? o.title ?? o.name ?? o.value ?? "");
  }
  return String(val);
}

export const THEME_MAP: Record<AccentTheme, { btn: string; badge: string; glow: string; text: string }> = {
  indigo: {
    btn: "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/25",
    badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    glow: "rgba(99,102,241,0.18)",
    text: "text-indigo-400",
  },
  violet: {
    btn: "bg-violet-600 hover:bg-violet-500 shadow-violet-500/25",
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    glow: "rgba(139,92,246,0.18)",
    text: "text-violet-400",
  },
  emerald: {
    btn: "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/25",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    glow: "rgba(16,185,129,0.18)",
    text: "text-emerald-400",
  },
  rose: {
    btn: "bg-rose-600 hover:bg-rose-500 shadow-rose-500/25",
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    glow: "rgba(244,63,94,0.18)",
    text: "text-rose-400",
  },
  amber: {
    btn: "bg-amber-600 hover:bg-amber-500 shadow-amber-500/25",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    glow: "rgba(245,158,11,0.18)",
    text: "text-amber-400",
  },
  cyan: {
    btn: "bg-cyan-600 hover:bg-cyan-500 shadow-cyan-500/25",
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    glow: "rgba(6,182,212,0.18)",
    text: "text-cyan-400",
  },
};

export type ButtonStyleType =
  | "default"
  | "pill"
  | "sharp"
  | "brutalist"
  | "glass"
  | "neon"
  | "gold"
  | "gradient";

function renderIconNode(node: unknown): React.ReactNode {
  if (!node) return null;
  if (
    React.isValidElement(node) ||
    typeof node === "string" ||
    typeof node === "number"
  ) {
    return node;
  }
  if (
    typeof node === "function" ||
    (typeof node === "object" && ("$$typeof" in node || "render" in node))
  ) {
    const Comp = node as React.ComponentType<{ className?: string }>;
    return <Comp className="w-5 h-5" />;
  }
  return null;
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
  theme?: AccentTheme;
  buttonStyle?: ButtonStyleType;
}

export function Button({
  variant = "primary",
  size = "md",
  theme = "indigo",
  buttonStyle = "default",
  className = "",
  style,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: "shadow-sm",
    secondary: "border",
    outline: "bg-transparent border",
    ghost: "hover:bg-white/10",
    danger: "bg-rose-600 hover:bg-rose-500 text-white",
  };
  const variantInlineStyle: React.CSSProperties | undefined =
    buttonStyle !== "default"
      ? undefined
      : variant === "primary"
        ? { backgroundColor: "var(--primary, var(--accent, #2563eb))", color: "var(--primary-fg, var(--accent-fg, #ffffff))" }
        : variant === "secondary"
          ? { backgroundColor: "var(--secondary, var(--surface, #f1f5f9))", color: "var(--secondary-fg, var(--text, #0f172a))", borderColor: "var(--border, rgba(15,23,42,0.12))" }
          : variant === "outline"
            ? { color: "var(--text, #0f172a)", borderColor: "var(--border, rgba(15,23,42,0.2))" }
            : undefined;
  const customStyles: Record<ButtonStyleType, string> = {
    default: "",
    pill: "rounded-full",
    sharp: "rounded-none tracking-wider uppercase",
    brutalist: "rounded-none bg-lime-400 hover:bg-lime-300 text-zinc-950 font-bold border-2 border-black shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px]",
    glass: "bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md",
    neon: "bg-zinc-950 hover:bg-cyan-950/50 text-cyan-300 border border-cyan-400/70 shadow-[0_0_15px_rgba(34,211,238,0.25)]",
    gold: "rounded-none bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:brightness-110 text-zinc-950 font-semibold",
    gradient: "bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 hover:brightness-110 text-white shadow-lg shadow-indigo-500/25",
  };
  const sizes = {
    sm: "px-2.5 py-1.5 text-xs rounded-lg",
    md: "px-3.5 py-2 text-sm rounded-xl",
    lg: "px-5 py-2.5 text-sm rounded-xl",
  };
  return (
    <button
      style={{ ...variantInlineStyle, ...style }}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-all disabled:opacity-50 cursor-pointer hover:brightness-110",
        variants[variant],
        sizes[size],
        customStyles[buttonStyle],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ShimmerButton({
  className = "",
  style,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      style={{
        backgroundImage: "linear-gradient(var(--gradient-angle, 135deg), var(--gradient-from, var(--primary, #2563eb)), var(--gradient-to, var(--accent, #0ea5e9)))",
        color: "var(--primary-fg, #ffffff)",
        ...style,
      }}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl hover:brightness-110 transition-all duration-300 shadow-lg cursor-pointer disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function AnimatedGradientText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      style={{
        backgroundImage: "linear-gradient(90deg, var(--gradient-from, var(--primary, #2563eb)), var(--gradient-to, var(--accent, #0ea5e9)))",
      }}
      className={cn(
        "bg-clip-text text-transparent",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "indigo" | "cyan" | "violet";
  className?: string;
}) {
  const styles = {
    default: "bg-zinc-800 text-zinc-300 border-zinc-700",
    success: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
    warning: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    danger: "bg-rose-500/10 text-rose-300 border-rose-500/30",
    indigo: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    violet: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className = "",
  hover = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: "var(--surface, #121217)",
        borderColor: "var(--border, rgba(255,255,255,0.1))",
        color: "var(--text, #f4f4f5)",
      }}
      className={cn(
        "rounded-2xl border backdrop-blur-sm",
        hover && "hover:brightness-105 transition-all cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}

export function SpotlightCard({
  children,
  className = "",
  theme = "indigo",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  theme?: AccentTheme;
  onClick?: () => void;
}) {
  const [pos, setPos] = useState({ x: -200, y: -200 });
  return (
    <div
      onClick={onClick}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setPos({ x: -200, y: -200 })}
      style={{
        backgroundColor: "var(--surface, #121217)",
        borderColor: "var(--border, rgba(255,255,255,0.1))",
        color: "var(--text, #f4f4f5)",
      }}
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 transition-colors",
        onClick && "cursor-pointer",
        className
      )}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          background: \`radial-gradient(280px circle at \${pos.x}px \${pos.y}px, \${THEME_MAP[theme].glow}, transparent 70%)\`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function GlowingBorderCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-indigo-500/60 via-violet-500/30 to-emerald-500/50">
      <div className={cn("rounded-2xl bg-[var(--bg)] text-[var(--text)] p-5 h-full", className)}>
        {children}
      </div>
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-white/10">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          style={
            active === t.id
              ? { backgroundColor: "var(--accent, #6366f1)", color: "var(--accent-fg, #ffffff)" }
              : undefined
          }
          className={cn(
            "px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
            active === t.id ? "shadow-sm font-semibold" : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative flex-1 min-w-0">
      <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-2.5 pointer-events-none" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[var(--input-bg,var(--surface))] border border-[var(--border)] rounded-xl text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring,var(--primary))]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2.5 top-2.5 text-[var(--muted)] hover:text-[var(--text)]"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer"
    >
      <span
        className={cn(
          "w-9 h-5 rounded-full transition-colors p-0.5 flex items-center",
          checked ? "bg-indigo-600 justify-end" : "bg-zinc-700 justify-start"
        )}
      >
        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
      </span>
      {label}
    </button>
  );
}

export function AlertBanner({
  variant = "indigo",
  title,
  description,
}: {
  variant?: "indigo" | "success" | "warning" | "danger";
  title: string;
  description?: string;
}) {
  const styles = {
    indigo: "bg-indigo-950/50 border-indigo-500/40 text-indigo-200",
    success: "bg-emerald-950/50 border-emerald-500/40 text-emerald-200",
    warning: "bg-amber-950/50 border-amber-500/40 text-amber-200",
    danger: "bg-rose-950/50 border-rose-500/40 text-rose-200",
  };
  return (
    <div className={cn("rounded-xl border px-4 py-3 text-xs", styles[variant])}>
      <div className="font-semibold">{title}</div>
      {description && <div className="opacity-80 mt-0.5">{description}</div>}
    </div>
  );
}

export function AvatarGroup({ names }: { names: string[] }) {
  return (
    <div className="flex -space-x-2">
      {names.map((n, i) => (
        <div
          key={i}
          title={n}
          className="w-7 h-7 rounded-full bg-indigo-600/30 border-2 border-zinc-950 flex items-center justify-center text-[10px] font-bold text-indigo-200"
        >
          {n.slice(0, 2).toUpperCase()}
        </div>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      style={{ backgroundColor: "var(--overlay-color, rgba(0,0,0,0.65))" }}
      className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        style={{
          backgroundColor: "var(--elevated-surface, var(--surface, #ffffff))",
          borderColor: "var(--border, rgba(15,23,42,0.12))",
          color: "var(--text, #0f172a)",
        }}
        className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
      >
        <div
          style={{ borderColor: "var(--border, rgba(255,255,255,0.12))" }}
          className="px-5 py-4 border-b flex items-center justify-between"
        >
          <h3 className="font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="opacity-70 hover:opacity-100 p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
      <div
        style={{
          backgroundColor: "var(--bg, #09090b)",
          borderColor: "var(--border, rgba(255,255,255,0.12))",
          color: "var(--text, #f4f4f5)",
        }}
        className="w-full max-w-md h-full border-l shadow-2xl flex flex-col"
      >
        <div
          style={{ borderColor: "var(--border, rgba(255,255,255,0.12))" }}
          className="px-5 py-4 border-b flex items-center justify-between"
        >
          <h3 className="font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="opacity-70 hover:opacity-100 p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-4 text-center border border-dashed border-zinc-800 rounded-2xl bg-zinc-900/30">
      {icon && (
        <div className="mx-auto w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-indigo-400 mb-3">
          {renderIconNode(icon)}
        </div>
      )}
      <h4 className="text-sm font-semibold text-zinc-200">{title}</h4>
      <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-3 animate-pulse">
      <div className="h-4 w-1/3 rounded bg-zinc-800" />
      <div className="h-3 w-full rounded bg-zinc-800/80" />
      <div className="h-3 w-2/3 rounded bg-zinc-800/80" />
    </div>
  );
}
`;

const UI_3D = `import React, { useState, useEffect, useRef } from "react";
import { cn } from "./ui-core";

export function MeshGradientBg({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-[var(--bg)] text-[var(--text)]", className)}>
      <div
        style={{ background: "radial-gradient(circle, var(--primary, #6366f1) 0%, transparent 70%)" }}
        className="pointer-events-none absolute -top-36 -left-36 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl animate-pulse"
      />
      <div
        style={{ background: "radial-gradient(circle, var(--accent, #8b5cf6) 0%, transparent 70%)" }}
        className="pointer-events-none absolute top-16 -right-28 h-[26rem] w-[26rem] rounded-full opacity-20 blur-3xl"
      />
      <div
        style={{ background: "radial-gradient(circle, var(--secondary, #10b981) 0%, transparent 70%)" }}
        className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full opacity-20 blur-3xl"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function AuroraHero({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] px-6 py-14 sm:px-12",
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(120,119,198,0.45), transparent), radial-gradient(ellipse 60% 40% at 80% 50%, rgba(56,189,248,0.2), transparent)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </section>
  );
}

export function CyberGridBg({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-[var(--bg)] text-[var(--text)]", className)}>
      <div
        className="pointer-events-none absolute inset-0 opacity-55"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(99,102,241,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.14) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage: "radial-gradient(ellipse at center, black 45%, transparent 85%)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function MeteorsBg({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-[var(--bg)] text-[var(--text)]", className)}>
      {[12, 28, 45, 62, 78, 90].map((left, idx) => (
        <span
          key={idx}
          style={{ left: \`\${left}%\`, top: \`\${(idx * 13) % 40}%\` }}
          className="pointer-events-none absolute h-20 w-[1px] rotate-[35deg] bg-gradient-to-b from-indigo-400/70 to-transparent opacity-40"
        />
      ))}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function Floating3DCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  return (
    <div style={{ perspective: "1000px" }} className="h-full">
      <div
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          setTilt({ rx: -y * 14, ry: x * 14 });
        }}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: \`rotateX(\${tilt.rx}deg) rotateY(\${tilt.ry}deg)\`,
          transition: "transform 180ms ease-out",
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "h-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-6 shadow-xl backdrop-blur-md",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function CreditCard3D({
  holder = "ALEX RIVERA",
  number = "4532 •••• •••• 8910",
  expiry = "12/28",
  brand = "NOVA",
}: {
  holder?: string;
  number?: string;
  expiry?: string;
  brand?: string;
}) {
  return (
    <Floating3DCard className="bg-gradient-to-br from-indigo-600 via-violet-700 to-zinc-900 border-indigo-400/30 text-white max-w-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold tracking-widest opacity-80">{brand}</span>
        <div className="w-8 h-5 rounded bg-amber-300/80" />
      </div>
      <div className="mt-8 font-mono text-lg tracking-widest">{number}</div>
      <div className="mt-6 flex items-center justify-between text-xs opacity-90">
        <span>{holder}</span>
        <span>{expiry}</span>
      </div>
    </Floating3DCard>
  );
}

export function Particle3DCanvas({
  className = "",
  accent = "#818cf8",
}: {
  className?: string;
  accent?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let angle = 0;
    const pts = Array.from({ length: 65 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 65);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        x: Math.cos(theta) * Math.sin(phi),
        y: Math.sin(theta) * Math.sin(phi),
        z: Math.cos(phi),
      };
    });

    const render = () => {
      const w = (canvas.width = canvas.offsetWidth || 400);
      const h = (canvas.height = canvas.offsetHeight || 280);
      ctx.clearRect(0, 0, w, h);
      angle += 0.008;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const radius = Math.min(w, h) * 0.34;

      const projected = pts.map((p) => {
        const rx = p.x * cosA - p.z * sinA;
        const rz = p.x * sinA + p.z * cosA;
        const scale = 2.4 / (2.4 - rz);
        return {
          x: w / 2 + rx * radius * scale,
          y: h / 2 + p.y * radius * scale,
          alpha: Math.max(0.15, (rz + 1) / 2),
          r: Math.max(1.2, 2.5 * scale),
        };
      });

      ctx.strokeStyle = accent;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].x - projected[j].x;
          const dy = projected[i].y - projected[j].y;
          if (dx * dx + dy * dy < 2400) {
            ctx.globalAlpha = 0.14;
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
          }
        }
      }

      ctx.fillStyle = accent;
      for (const p of projected) {
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [accent]);

  return (
    <canvas
      ref={canvasRef}
      className={cn("w-full h-64 rounded-2xl pointer-events-none", className)}
    />
  );
}

export function OrbitingCircles({
  center,
  items,
}: {
  center: React.ReactNode;
  items: React.ReactNode[];
}) {
  return (
    <div className="relative h-64 w-64 mx-auto flex items-center justify-center">
      <div className="absolute inset-4 rounded-full border border-dashed border-zinc-800" />
      <div className="absolute inset-12 rounded-full border border-zinc-800/80" />
      <div className="z-10 p-4 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-300">
        {center}
      </div>
      {(Array.isArray(items) ? items : []).map((item, idx) => {
        const angle = (idx / items.length) * Math.PI * 2;
        const x = Math.cos(angle) * 102;
        const y = Math.sin(angle) * 102;
        return (
          <div
            key={idx}
            style={{ transform: \`translate(\${x}px, \${y}px)\` }}
            className="absolute p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 shadow-lg"
          >
            {item}
          </div>
        );
      })}
    </div>
  );
}

export function BrowserFrame({
  url = "https://app.example.com",
  children,
}: {
  url?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
      <div className="px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/80 flex items-center gap-3">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
        </div>
        <div className="flex-1 text-center text-[11px] font-mono text-zinc-500 bg-zinc-950 rounded-md py-0.5 px-3 border border-zinc-800 truncate">
          {url}
        </div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function IPhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-72 rounded-[2.5rem] border-[6px] border-zinc-800 bg-zinc-950 p-3 shadow-2xl">
      <div className="mx-auto w-20 h-4 rounded-full bg-zinc-900 mb-3" />
      <div className="rounded-2xl overflow-hidden bg-zinc-900/50 p-3 min-h-[380px]">
        {children}
      </div>
    </div>
  );
}

export function DockMenu({
  items,
}: {
  items: { label: string; icon: React.ReactNode; onClick?: () => void }[];
}) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl border border-zinc-800 bg-zinc-900/85 backdrop-blur-md shadow-xl">
      {(Array.isArray(items) ? items : []).map((item, i) => (
        <button
          key={i}
          type="button"
          onClick={item.onClick}
          title={item.label}
          className="p-2.5 rounded-xl bg-zinc-800/80 hover:bg-indigo-600 text-zinc-200 hover:-translate-y-1.5 hover:scale-110 transition-all cursor-pointer"
        >
          {renderIconNode(item.icon)}
        </button>
      ))}
    </div>
  );
}

export function Product3DStage({
  title,
  subtitle,
  price,
  badge = "3D INTERACTIVE",
  imageUrl,
  videoUrl,
  specs = [],
  onAction,
  actionLabel = "Configure",
}: {
  title: string;
  subtitle?: string;
  price?: string;
  badge?: string;
  imageUrl?: string;
  videoUrl?: string;
  specs?: (string | { label: string; value?: string | number })[];
  onAction?: () => void;
  actionLabel?: string;
}) {
  const [rot, setRot] = useState({ x: 8, y: -14 });
  const [dragging, setDragging] = useState(false);

  return (
    <div
      style={{ perspective: "1200px" }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        setRot({ x: -ny * (dragging ? 38 : 22), y: nx * (dragging ? 55 : 28) });
      }}
      onMouseDown={() => setDragging(true)}
      onMouseUp={() => setDragging(false)}
      onMouseLeave={() => {
        setDragging(false);
        setRot({ x: 8, y: -14 });
      }}
      className="relative py-8 px-4 select-none cursor-grab active:cursor-grabbing"
    >
      <div
        style={{
          transform: \`rotateX(\${rot.x}deg) rotateY(\${rot.y}deg)\`,
          transformStyle: "preserve-3d",
          transition: dragging ? "none" : "transform 350ms cubic-bezier(0.22,1,0.36,1)",
        }}
        className="relative mx-auto max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        {/* Back glow layer */}
        <div
          style={{
            transform: "translateZ(-30px)",
            background: "radial-gradient(circle, var(--accent, #6366f1) 0%, transparent 70%)",
          }}
          className="pointer-events-none absolute inset-4 opacity-25 blur-2xl rounded-full"
        />

        {/* Floating top badge in Z-space */}
        <div
          style={{ transform: "translateZ(35px)" }}
          className="flex items-center justify-between gap-2 mb-4"
        >
          <span
            style={{ backgroundColor: "var(--accent, #6366f1)", color: "var(--accent-fg, #fff)" }}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase"
          >
            {badge}
          </span>
          {price && <span className="text-lg font-bold tabular-nums">{price}</span>}
        </div>

        {/* Levitating 3D product visual */}
        <div
          style={{ transform: "translateZ(55px)", animation: "float3d 4s ease-in-out infinite" }}
          className="relative h-52 rounded-2xl overflow-hidden border border-white/10 bg-black/20 flex items-center justify-center"
        >
          {videoUrl ? (
            <video src={videoUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
        className="w-full h-full object-cover"
            />
          ) : (
            <div
              style={{ background: "linear-gradient(135deg, var(--accent, #6366f1), transparent)" }}
              className="w-36 h-36 rounded-3xl rotate-12 shadow-2xl border border-white/20"
            />
          )}
        </div>

        {/* Floating specs & CTA */}
        <div style={{ transform: "translateZ(28px)" }} className="mt-5 space-y-3">
          <div>
            <h3 className="text-lg font-bold tracking-tight">{title}</h3>
            {subtitle && <p className="text-xs opacity-70 mt-0.5">{subtitle}</p>}
          </div>
          {specs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {specs.map((s, i) => (
                <span
                  key={i}
                  className="text-[10px] px-2 py-0.5 rounded-md border border-[var(--border)] opacity-80"
                >
                  {typeof s === "string"
                    ? s
                    : s && typeof s === "object"
                      ? (s.label || "") + (s.value !== undefined ? ": " + s.value : "")
                      : String(s)}
                </span>
              ))}
            </div>
          )}
          {onAction && (
            <button
              type="button"
              onClick={onAction}
              style={{ backgroundColor: "var(--accent, #6366f1)", color: "var(--accent-fg, #fff)" }}
              className="w-full py-2.5 rounded-xl text-xs font-semibold shadow-lg hover:brightness-110 transition cursor-pointer"
            >
              {safeNode(actionLabel)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Hero3DParallax({
  badge,
  title,
  subtitle,
  actions,
  rightSlot,
}: {
  badge?: string;
  title: React.ReactNode;
  subtitle: string;
  actions?: React.ReactNode;
  rightSlot?: React.ReactNode;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  return (
    <section
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setOffset({
          x: ((e.clientX - r.left) / r.width - 0.5) * 24,
          y: ((e.clientY - r.top) / r.height - 0.5) * 24,
        });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      style={{ perspective: "1200px" }}
      className="relative overflow-hidden bg-[var(--bg)] text-[var(--text)] py-8 sm:py-10 px-4 sm:px-8"
    >
      {/* Parallax 3D Grid Layer */}
      <div
        style={{
          transform: \`translate3d(\${-offset.x * 0.6}px, \${-offset.y * 0.6}px, -40px) rotateX(12deg)\`,
          transition: "transform 200ms ease-out",
          backgroundImage:
            "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        className="pointer-events-none absolute inset-0 opacity-45"
      />
      <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div
          style={{
            transform: \`translate3d(\${offset.x * 0.35}px, \${offset.y * 0.35}px, 20px)\`,
            transition: "transform 200ms ease-out",
          }}
          className="lg:col-span-6 space-y-5"
        >
          {badge && (
            <span
              style={{ backgroundColor: "var(--accent, #6366f1)", color: "var(--accent-fg, #fff)" }}
              className="inline-block px-3 py-1 rounded-full text-xs font-semibold"
            >
              {badge}
            </span>
          )}
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.02]">
            {title}
          </h1>
          <p className="text-sm sm:text-base opacity-75 max-w-xl leading-relaxed">
            {subtitle}
          </p>
          {actions && <div className="flex flex-wrap gap-3 pt-1">{safeNode(actions)}</div>}
        </div>
        <div className="lg:col-span-6">{rightSlot}</div>
      </div>
    </section>
  );
}

export function CardStack3D({
  items,
}: {
  items: { title: string; subtitle?: string; badge?: string; price?: string }[];
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  if (!items.length) return null;
  return (
    <div className="space-y-4">
      <div
        style={{ perspective: "1000px" }}
        onClick={() => setActiveIdx((i) => (i + 1) % items.length)}
        className="relative h-64 max-w-md mx-auto cursor-pointer select-none"
      >
        {(Array.isArray(items) ? items : []).map((item, idx) => {
          const offset = (idx - activeIdx + items.length) % items.length;
          const visible = offset < 4;
          if (!visible) return null;
          return (
            <div
              key={idx}
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border)",
                color: "var(--text)",
                transform: \`translateY(\${offset * 14}px) translateZ(\${-offset * 45}px) rotateX(\${offset * 3}deg) scale(\${1 - offset * 0.05})\`,
                zIndex: items.length - offset,
                opacity: 1 - offset * 0.2,
                transition: "all 400ms cubic-bezier(0.22,1,0.36,1)",
              }}
              className="absolute inset-0 rounded-2xl border p-6 shadow-2xl flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                {item.badge && (
                  <span
                    style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                  >
                    {item.badge}
                  </span>
                )}
                {item.price && <span className="font-bold tabular-nums">{item.price}</span>}
              </div>
              <div>
                <h4 className="text-lg font-bold">{item.title}</h4>
                {item.subtitle && <p className="text-xs opacity-70 mt-1">{item.subtitle}</p>}
              </div>
              <div className="text-[10px] opacity-50">Click card to cycle 3D deck →</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Orbiting3DRings({
  center,
}: {
  center?: React.ReactNode;
}) {
  return (
    <div style={{ perspective: "900px" }} className="relative h-64 w-64 mx-auto flex items-center justify-center">
      <div
        style={{
          transform: "rotateX(68deg) rotateY(18deg)",
          borderColor: "var(--accent, #6366f1)",
          animation: "spin3d 10s linear infinite",
        }}
        className="absolute w-56 h-56 rounded-full border-2 opacity-60"
      />
      <div
        style={{
          transform: "rotateX(68deg) rotateY(-25deg)",
          borderColor: "var(--accent, #6366f1)",
          animation: "spin3d 14s linear infinite reverse",
        }}
        className="absolute w-44 h-44 rounded-full border border-dashed opacity-75"
      />
      <div
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
        className="relative z-10 p-5 rounded-2xl border shadow-2xl"
      >
        {center}
      </div>
    </div>
  );
}

export function ImageHero({
  imageUrl,
  videoUrl,
  badge,
  title,
  subtitle,
  actions,
}: {
  imageUrl?: string;
  videoUrl?: string;
  badge?: string;
  title: React.ReactNode;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <section
      style={{
        background:
          "radial-gradient(ellipse at 70% 20%, var(--primary, #2563eb) 0%, var(--bg, #09090b) 70%)",
      }}
      className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[var(--border)] min-h-[340px] sm:min-h-[440px] flex items-end p-5 sm:p-12"
    >
      {videoUrl ? (
        <video
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : imageUrl && !imgFailed ? (
        <img
          src={imageUrl}
          alt="Hero visual"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
      <div className="relative z-10 max-w-3xl space-y-4 text-white">
        {badge && (
          <span
            style={{ backgroundColor: "var(--primary, var(--accent, #2563eb))", color: "var(--primary-fg, #fff)" }}
            className="inline-block px-3 py-1 rounded-full text-xs font-semibold tracking-wide"
          >
            {badge}
          </span>
        )}
        <h1 style={{ color: "#ffffff" }} className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.02]">
          {title}
        </h1>
        <p style={{ color: "rgba(255, 255, 255, 0.88)" }} className="text-sm sm:text-base max-w-xl leading-relaxed">
          {subtitle}
        </p>
        {actions && <div className="flex flex-wrap gap-3 pt-2">{safeNode(actions)}</div>}
      </div>
    </section>
  );
}

export function MediaCard({
  imageUrl,
  tag,
  title,
  description,
  onClick,
}: {
  imageUrl: string;
  tag?: string;
  title: string;
  description?: string;
  onClick?: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: "var(--surface, #121217)",
        borderColor: "var(--border, rgba(255,255,255,0.1))",
        color: "var(--text, #f4f4f5)",
      }}
      className={cn(
        "group rounded-2xl border overflow-hidden transition-all",
        onClick && "cursor-pointer hover:brightness-105"
      )}
    >
      <div
        style={{
          background:
            "linear-gradient(135deg, var(--surface, #18181b), var(--primary, #2563eb))",
        }}
        className="h-48 overflow-hidden relative"
      >
        {imageUrl && !imgFailed && (
          <img
            src={imageUrl}
            alt={title}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
        )}
        {tag && (
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/70 text-white backdrop-blur-sm">
            {tag}
          </span>
        )}
      </div>
      <div className="p-5 space-y-1.5">
        <h3 className="font-semibold text-base">{title}</h3>
        {description && <p className="text-xs opacity-75 leading-relaxed">{description}</p>}
      </div>
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  variant = "fade-up",
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  variant?: "fade-up" | "blur-in" | "scale-up" | "slide-left" | "slide-right" | "clip-reveal";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const fallbackTimer = setTimeout(() => setShown(true), 450);
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.02 }
    );
    obs.observe(el);
    return () => {
      clearTimeout(fallbackTimer);
      obs.disconnect();
    };
  }, []);

  const hiddenMap = {
    "fade-up": "opacity-0 translate-y-8",
    "blur-in": "opacity-0 scale-95 blur-sm",
    "scale-up": "opacity-0 scale-90 translate-y-4",
    "slide-left": "opacity-0 -translate-x-10",
    "slide-right": "opacity-0 translate-x-10",
    "clip-reveal": "opacity-0 translate-y-6 scale-[0.98]",
  };

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: \`\${delay}ms\`,
      }}
      className={cn(
        "transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
        shown
          ? "opacity-100 translate-y-0 translate-x-0 scale-100 blur-0"
          : hiddenMap[variant],
        className
      )}
    >
      {children}
    </div>
  );
}

export function ScrollProgressBar() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setPct(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-transparent pointer-events-none">
      <div
        style={{
          width: \`\${pct}%\`,
          background:
            "linear-gradient(90deg, var(--primary, #2563eb), var(--accent, #0ea5e9))",
        }}
        className="h-full transition-[width] duration-100"
      />
    </div>
  );
}

export function StaggerGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const items = React.Children.toArray(children);
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-3 gap-6", className)}>
      {(Array.isArray(items) ? items : []).map((child, idx) => (
        <Reveal key={idx} delay={idx * 90} variant="scale-up">
          {child}
        </Reveal>
      ))}
    </div>
  );
}

export function ParallaxSection({
  children,
  speed = 0.12,
  className = "",
}: {
  children: React.ReactNode;
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2 - window.innerHeight / 2;
      setOffset(Math.max(-32, Math.min(32, -center * speed)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [speed]);

  return (
    <div
      ref={ref}
      style={{
        transform: \`translate3d(0, \${offset}px, 0)\`,
        transition: "transform 80ms linear",
      }}
      className={cn("will-change-transform", className)}
    >
      {children}
    </div>
  );
}

export function GrainOverlay() {
  return (
    <div
      aria-hidden="true"
      style={{
        backgroundImage:
          "radial-gradient(rgba(128,128,128,0.16) 1px, transparent 0)",
        backgroundSize: "14px 14px",
      }}
      className="pointer-events-none fixed inset-0 z-20 opacity-40"
    />
  );
}

/* ============================================================================
   MAGIC UI + ACETERNITY UI + 3D CANVAS / INTERACTIVE COMPONENTS
   ============================================================================ */

export function Globe3D({
  accent = "#6366f1",
  size = 340,
  className = "",
}: {
  accent?: string;
  size?: number;
  className?: string;
}) {
  const safeSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 340;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({ active: false, lastX: 0, rotY: 0.4, tiltX: 0.25 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = safeSize * dpr;
    canvas.height = safeSize * dpr;
    ctx.scale(dpr, dpr);

    const pts: { x: number; y: number; z: number; highlight: boolean }[] = [];
    const N = 420;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      pts.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        highlight: i % 19 === 0,
      });
    }

    let raf = 0;
    const radius = safeSize * 0.39;
    const cx = safeSize / 2;
    const cy = safeSize / 2;

    const render = () => {
      ctx.clearRect(0, 0, safeSize, safeSize);
      if (!dragRef.current.active) {
        dragRef.current.rotY += 0.0045;
      }
      const ry = dragRef.current.rotY;
      const rx = dragRef.current.tiltX;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);

      const grad = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius * 1.18);
      grad.addColorStop(0, accent + "22");
      grad.addColorStop(0.75, accent + "0a");
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = accent + "33";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      const projected = pts
        .map((p) => {
          const x1 = p.x * cosY - p.z * sinY;
          const z1 = p.z * cosY + p.x * sinY;
          const y2 = p.y * cosX - z1 * sinX;
          const z2 = z1 * cosX + p.y * sinX;
          return {
            sx: cx + x1 * radius,
            sy: cy + y2 * radius,
            z: z2,
            highlight: p.highlight,
          };
        })
        .sort((a, b) => a.z - b.z);

      const frontHighlights = projected.filter((p) => p.highlight && p.z > 0.1);
      for (let i = 0; i < frontHighlights.length - 1; i++) {
        const a = frontHighlights[i];
        const b = frontHighlights[i + 1];
        ctx.strokeStyle = accent + "55";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.quadraticCurveTo(cx, cy - radius * 0.15, b.sx, b.sy);
        ctx.stroke();
      }

      for (const pt of projected) {
        const alpha = Math.max(0.12, (pt.z + 1) * 0.5);
        ctx.fillStyle = pt.highlight
          ? accent
          : "rgba(148, 163, 184, " + alpha.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, pt.highlight && pt.z > 0 ? 2.6 : 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(raf);
  }, [accent, size]);

  return (
    <div
      className={cn("relative inline-flex items-center justify-center select-none cursor-grab active:cursor-grabbing", className)}
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.lastX = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.rotY += dx * 0.01;
        dragRef.current.lastX = e.clientX;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
    >
      <canvas ref={canvasRef} style={{ width: size, height: size }} className="max-w-full h-auto" />
    </div>
  );
}

export function AnimatedBeams({
  leftNodes = ["Prompt", "Brand", "Media"],
  centerLabel = "Core AI",
  rightNodes = ["Code", "3D Scene", "Deploy"],
  className = "",
}: {
  leftNodes?: string[];
  centerLabel?: string;
  rightNodes?: string[];
  className?: string;
}) {
  return (
    <div className={cn("relative rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 p-6 sm:p-8 overflow-hidden", className)}>
      <style>{
        "@keyframes orriv-beam { 0% { stroke-dashoffset: 180; } 100% { stroke-dashoffset: 0; } } .animate-orriv-beam { stroke-dasharray: 18 162; animation: orriv-beam 2.4s linear infinite; }"
      }</style>
      <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-60" viewBox="0 0 600 220" preserveAspectRatio="none">
        <path d="M90,45 C200,45 210,110 300,110" fill="none" stroke="var(--border)" strokeWidth="2" />
        <path d="M90,110 C190,110 210,110 300,110" fill="none" stroke="var(--border)" strokeWidth="2" />
        <path d="M90,175 C200,175 210,110 300,110" fill="none" stroke="var(--border)" strokeWidth="2" />
        <path d="M300,110 C390,110 400,45 510,45" fill="none" stroke="var(--border)" strokeWidth="2" />
        <path d="M300,110 C390,110 410,110 510,110" fill="none" stroke="var(--border)" strokeWidth="2" />
        <path d="M300,110 C390,110 400,175 510,175" fill="none" stroke="var(--border)" strokeWidth="2" />

        <path d="M90,45 C200,45 210,110 300,110" fill="none" stroke="var(--primary)" strokeWidth="2.5" className="animate-orriv-beam" />
        <path d="M90,110 C190,110 210,110 300,110" fill="none" stroke="var(--accent)" strokeWidth="2.5" className="animate-orriv-beam" />
        <path d="M90,175 C200,175 210,110 300,110" fill="none" stroke="var(--primary)" strokeWidth="2.5" className="animate-orriv-beam" />
        <path d="M300,110 C390,110 400,45 510,45" fill="none" stroke="var(--accent)" strokeWidth="2.5" className="animate-orriv-beam" />
        <path d="M300,110 C390,110 410,110 510,110" fill="none" stroke="var(--primary)" strokeWidth="2.5" className="animate-orriv-beam" />
        <path d="M300,110 C390,110 400,175 510,175" fill="none" stroke="var(--accent)" strokeWidth="2.5" className="animate-orriv-beam" />
      </svg>
      <div className="relative z-10 grid grid-cols-3 items-center gap-4">
        <div className="space-y-3">
          {leftNodes.slice(0, 3).map((n, i) => (
            <div key={i} className="px-3 py-2 rounded-xl bg-[var(--elevated-surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] shadow-sm text-center">
              {safeNode(n)}
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-2xl bg-[var(--primary)] text-[var(--primary-fg)] shadow-xl flex items-center justify-center text-xs font-bold text-center p-2 ring-4 ring-[var(--primary)]/20">
            {safeNode(centerLabel)}
          </div>
        </div>
        <div className="space-y-3">
          {rightNodes.slice(0, 3).map((n, i) => (
            <div key={i} className="px-3 py-2 rounded-xl bg-[var(--elevated-surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] shadow-sm text-center">
              {safeNode(n)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BackgroundBeams({ className = "" }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <svg className="w-full h-full opacity-35" viewBox="0 0 1200 600" preserveAspectRatio="none">
        <defs>
          <linearGradient id="beam-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--primary)" stopOpacity="0.6" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M-100,50 Q400,260 1300,120" fill="none" stroke="url(#beam-grad)" strokeWidth="1.5" />
        <path d="M-100,180 Q500,420 1300,240" fill="none" stroke="url(#beam-grad)" strokeWidth="2" />
        <path d="M-100,320 Q600,160 1300,440" fill="none" stroke="url(#beam-grad)" strokeWidth="1.5" />
        <path d="M-100,480 Q520,340 1300,560" fill="none" stroke="url(#beam-grad)" strokeWidth="1" />
      </svg>
    </div>
  );
}

export function SparklesCore({
  density = 42,
  color = "#818cf8",
  className = "",
}: {
  density?: number;
  color?: string;
  className?: string;
}) {
  const dots = Array.from({ length: density }, (_, i) => ({
    left: ((i * 37) % 97) + 1,
    top: ((i * 53) % 95) + 2,
    size: (i % 3) + 1.5,
    delay: (i % 7) * 0.4,
  }));
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-pulse"
          style={{
            left: d.left + "%",
            top: d.top + "%",
            width: d.size,
            height: d.size,
            backgroundColor: color,
            animationDelay: d.delay + "s",
            opacity: 0.65,
          }}
        />
      ))}
    </div>
  );
}

export function Pin3DCard({
  title,
  badge = "Interactive 3D",
  children,
  className = "",
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className={cn("relative group py-8 flex items-center justify-center", className)}
      style={{ perspective: "1000px" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="relative w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl transition-all duration-500"
        style={{
          transform: hovered ? "rotateX(32deg) scale(0.92)" : "rotateX(0deg) scale(1)",
          transformStyle: "preserve-3d",
        }}
      >
        {children}
      </div>
      <div
        className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 flex flex-col items-center transition-all duration-500"
        style={{
          opacity: hovered ? 1 : 0,
          transform: hovered ? "translateY(-8px)" : "translateY(8px)",
        }}
      >
        <span className="px-3 py-1 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold shadow-lg whitespace-nowrap">
          {safeNode(title)} · {safeNode(badge)}
        </span>
        <span className="w-0.5 h-10 bg-gradient-to-b from-[var(--primary)] to-transparent" />
      </div>
    </div>
  );
}

export function RetroGrid({ className = "" }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden [perspective:260px]", className)}>
      <div
        className="absolute inset-0 [transform:rotateX(55deg)] origin-bottom opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-[var(--bg)]" />
    </div>
  );
}

export function AuroraText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--secondary)] bg-[length:200%_auto] bg-clip-text text-transparent animate-pulse",
        className
      )}
    >
      {children}
    </span>
  );
}

export function HoverBorderGradient({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative inline-flex p-[1.5px] rounded-full bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--primary)] hover:shadow-lg hover:scale-[1.02] transition-all cursor-pointer",
        className
      )}
    >
      <span className="px-5 py-2 rounded-full bg-[var(--bg)] text-[var(--text)] text-sm font-semibold">
        {children}
      </span>
    </button>
  );
}

export function CompareSlider({
  beforeLabel = "Before",
  afterLabel = "After",
  beforeContent,
  afterContent,
  className = "",
}: {
  beforeLabel?: string;
  afterLabel?: string;
  beforeContent: React.ReactNode;
  afterContent: React.ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState(50);
  return (
    <div className={cn("relative rounded-2xl border border-[var(--border)] overflow-hidden select-none", className)}>
      <div className="w-full h-full [&>img]:w-full [&>img]:h-full [&>img]:object-cover [&>img]:block">
        {afterContent}
      </div>
      <div
        className="absolute inset-0 overflow-hidden [&>img]:w-full [&>img]:h-full [&>img]:object-cover [&>img]:block"
        style={{ clipPath: "inset(0 " + (100 - pos) + "% 0 0)" }}
      >
        {beforeContent}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-[var(--primary)] shadow-sm"
        style={{ left: pos + "%" }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center shadow-md text-[10px] font-bold">
          ↔
        </div>
      </div>
      <span className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-semibold">
        {beforeLabel}
      </span>
      <span className="absolute top-3 right-3 z-10 px-2.5 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-fg)] text-[10px] font-semibold">
        {afterLabel}
      </span>
      <input
        type="range"
        min={5}
        max={95}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Comparison slider"
        className="absolute inset-0 z-20 w-full h-full opacity-0 cursor-ew-resize"
      />
    </div>
  );
}

export function MacbookScrollStage({
  title,
  url = "app.studio",
  children,
  className = "",
}: {
  title?: string;
  url?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto max-w-4xl py-6", className)} style={{ perspective: "1200px" }}>
      {title && (
        <h3 className="text-center text-2xl sm:text-3xl font-bold text-[var(--text)] mb-6">
          {safeNode(title)}
        </h3>
      )}
      <div
        className="rounded-t-2xl border-[6px] border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden transition-transform duration-700 hover:[transform:rotateX(0deg)]"
        style={{ transform: "rotateX(8deg)" }}
      >
        <div className="px-3 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center gap-2 text-[11px] text-zinc-400">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="mx-auto px-3 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">{url}</span>
        </div>
        <div className="bg-[var(--bg)] text-[var(--text)]">{children}</div>
      </div>
      <div className="mx-auto h-3 w-[104%] -ml-[2%] rounded-b-xl bg-gradient-to-b from-zinc-700 to-zinc-800 shadow-lg" />
    </div>
  );
}

export function GlareHover({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });
  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
          active: true,
        });
      }}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={cn("relative overflow-hidden rounded-2xl", className)}
    >
      {children}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background:
            "radial-gradient(circle 220px at " +
            pos.x +
            "% " +
            pos.y +
            "%, rgba(255,255,255,0.22), transparent 70%)",
        }}
      />
    </div>
  );
}

export function Ripple({
  mainCircleSize = 180,
  numCircles = 6,
  className = "",
}: {
  mainCircleSize?: number;
  numCircles?: number;
  className?: string;
}) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden select-none", className)}>
      {Array.from({ length: numCircles }, (_, i) => {
        const size = mainCircleSize + i * 74;
        const opacity = Math.max(0.04, 0.24 - i * 0.032);
        return (
          <div
            key={i}
            className="absolute rounded-full border border-[var(--primary)] animate-pulse"
            style={{
              width: size + "px",
              height: size + "px",
              opacity,
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              animationDelay: (i * 0.18) + "s",
            }}
          />
        );
      })}
    </div>
  );
}

export function WordRotate({
  words,
  duration = 2400,
  className = "",
}: {
  words: string[];
  duration?: number;
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!words || words.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % words.length), duration);
    return () => clearInterval(t);
  }, [words, duration]);
  return (
    <span className={cn("inline-block transition-all duration-300", className)}>
      {words[idx] || ""}
    </span>
  );
}

export function TypingAnimation({
  text,
  speed = 45,
  className = "",
}: {
  text: string;
  speed?: number;
  className?: string;
}) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    let i = 0;
    setShown("");
    const t = setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return (
    <span className={className}>
      {shown}
      <span className="inline-block w-0.5 h-[0.9em] bg-[var(--primary)] ml-0.5 align-middle animate-pulse" />
    </span>
  );
}

export function NeonGradientCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="relative p-[1.5px] rounded-2xl bg-gradient-to-br from-[var(--primary)] via-[var(--accent)] to-[var(--secondary)] shadow-xl">
      <div className={cn("rounded-[15px] bg-[var(--surface)] p-5 h-full", className)}>
        {children}
      </div>
    </div>
  );
}

export function DotPattern({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-35", className)}
      style={{
        backgroundImage: "radial-gradient(var(--border) 1.25px, transparent 1.25px)",
        backgroundSize: "18px 18px",
      }}
    />
  );
}

export function AnimatedList({
  items,
  className = "",
}: {
  items: { title: string; subtitle?: string; badge?: string }[];
  className?: string;
}) {
  const [activeCount, setActiveCount] = useState(1);
  useEffect(() => {
    if (!items || items.length <= 1) return;
    const t = setInterval(() => {
      setActiveCount((c) => (c >= items.length ? 1 : c + 1));
    }, 1800);
    return () => clearInterval(t);
  }, [items]);
  return (
    <div className={cn("space-y-2.5", className)}>
      {items.slice(0, activeCount).map((item, i) => (
        <div
          key={i}
          className="rounded-xl border border-[var(--border)] bg-[var(--elevated-surface)] px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-sm transition-all duration-300"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text)] truncate">{safeNode(item.title)}</p>
            {item.subtitle && <p className="text-[11px] text-[var(--muted)] truncate">{safeNode(item.subtitle)}</p>}
          </div>
          {item.badge && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-semibold shrink-0">
              {safeNode(item.badge)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   FULL MAGIC UI REGISTRY PORT (32+ ADDITIONAL COMPONENTS)
   ============================================================================ */

export function MagicCard({
  children,
  title,
  description,
  badge,
  className = "",
}: {
  children?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  const [mouse, setMouse] = useState({ x: -200, y: -200 });
  return (
    <div
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setMouse({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onMouseLeave={() => setMouse({ x: -200, y: -200 })}
      className={cn(
        "relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 overflow-hidden transition-shadow hover:shadow-xl",
        className
      )}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(240px circle at " +
            mouse.x +
            "px " +
            mouse.y +
            "px, color-mix(in srgb, var(--primary) 18%, transparent), transparent 70%)",
        }}
      />
      <div className="relative z-10 space-y-1.5">
        {badge && (
          <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-semibold">
            {safeNode(badge)}
          </span>
        )}
        {title && <h3 className="text-base font-bold text-[var(--text)]">{safeNode(title)}</h3>}
        {description && <p className="text-xs text-[var(--muted)] leading-relaxed">{safeNode(description)}</p>}
        {children}
      </div>
    </div>
  );
}

export function BorderBeam({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative rounded-2xl p-[1.5px] overflow-hidden bg-[var(--border)]", className)}>
      <div
        className="pointer-events-none absolute -inset-[100%] animate-spin opacity-80"
        style={{
          animationDuration: "6s",
          background:
            "conic-gradient(from 0deg, transparent 0deg, var(--primary) 60deg, var(--accent) 120deg, transparent 180deg)",
        }}
      />
      <div className="relative z-10 rounded-[14.5px] bg-[var(--surface)] p-5 h-full">{children}</div>
    </div>
  );
}

export function ShineBorder({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative rounded-2xl p-[1.5px] bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--secondary)] shadow-lg",
        className
      )}
    >
      <div className="rounded-[14.5px] bg-[var(--surface)] p-5 h-full">{children}</div>
    </div>
  );
}

export function RainbowButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative inline-flex items-center justify-center px-5 py-2.5 rounded-xl font-semibold text-sm text-[var(--primary-fg)] bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--secondary)] shadow-lg hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer",
        className
      )}
    >
      {children}
    </button>
  );
}

export function PulsatingButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative inline-flex items-center justify-center px-5 py-2.5 rounded-xl font-semibold text-sm bg-[var(--primary)] text-[var(--primary-fg)] shadow-md hover:opacity-95 transition cursor-pointer",
        className
      )}
    >
      <span className="pointer-events-none absolute -inset-1 rounded-xl bg-[var(--primary)] opacity-25 animate-ping" />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
}

export function InteractiveHoverButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--text)] transition-all hover:bg-[var(--primary)] hover:text-[var(--primary-fg)] hover:border-[var(--primary)] cursor-pointer",
        className
      )}
    >
      <span className="w-2 h-2 rounded-full bg-[var(--primary)] group-hover:bg-[var(--primary-fg)] transition-transform group-hover:scale-125" />
      <span>{children}</span>
      <span className="transition-transform group-hover:translate-x-1">→</span>
    </button>
  );
}

export function RippleButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-xl border border-[var(--primary)]/40 bg-[var(--primary)]/10 px-5 py-2.5 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--primary-fg)] transition-all cursor-pointer",
        className
      )}
    >
      {children}
    </button>
  );
}

export function HyperText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(text);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const scramble = () => {
    let iter = 0;
    const t = setInterval(() => {
      setDisplay(
        text
          .split("")
          .map((c, idx) =>
            c === " " ? " " : idx < iter ? text[idx] : chars[(idx * 7 + iter) % chars.length]
          )
          .join("")
      );
      iter += 0.5;
      if (iter >= text.length) {
        setDisplay(text);
        clearInterval(t);
      }
    }, 28);
  };
  useEffect(() => {
    setDisplay(text);
  }, [text]);
  return (
    <span onMouseEnter={scramble} className={cn("inline-block font-mono tracking-tight cursor-default", className)}>
      {display}
    </span>
  );
}

export function MorphingText({
  texts,
  className = "",
}: {
  texts: string[];
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!texts || texts.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % texts.length), 2200);
    return () => clearInterval(t);
  }, [texts]);
  return (
    <span className={cn("inline-block transition-all duration-500 font-extrabold", className)}>
      {texts[idx] || ""}
    </span>
  );
}

export function SparklesText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex items-center gap-1.5 font-extrabold", className)}>
      <span className="text-[var(--accent)] animate-pulse text-sm">✦</span>
      <span>{children}</span>
      <span className="text-[var(--primary)] animate-pulse text-xs">✦</span>
    </span>
  );
}

export function SpinningText({
  text = "CRAFTED · ARTISAN · EST 2026 · ",
  size = 92,
  className = "",
}: {
  text?: string;
  size?: number;
  className?: string;
}) {
  const letters = text.split("");
  return (
    <div
      className={cn("relative inline-flex items-center justify-center rounded-full animate-spin", className)}
      style={{ width: size, height: size, animationDuration: "16s" }}
    >
      {letters.map((ch, i) => (
        <span
          key={i}
          className="absolute text-[9px] font-bold uppercase tracking-widest text-[var(--muted)]"
          style={{
            transform: "rotate(" + (i * 360) / letters.length + "deg) translateY(-" + (size / 2 - 8) + "px)",
          }}
        >
          {ch}
        </span>
      ))}
    </div>
  );
}

export function KineticText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-block transition-transform duration-300 hover:skew-x-[-6deg] hover:scale-[1.03]", className)}>
      {children}
    </span>
  );
}

export function LineShadowText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn("relative inline-block font-black tracking-tight", className)}
      style={{ textShadow: "3px 3px 0px var(--primary)" }}
    >
      {children}
    </span>
  );
}

export function Highlighter({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "px-1.5 py-0.5 rounded-md bg-[var(--accent)]/25 text-[var(--text)] border-b-2 border-[var(--accent)]",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Text3DFlip({
  front,
  back,
  className = "",
}: {
  front: string;
  back: string;
  className?: string;
}) {
  const [flipped, setFlipped] = useState(false);
  return (
    <span
      onMouseEnter={() => setFlipped(true)}
      onMouseLeave={() => setFlipped(false)}
      className={cn("inline-block cursor-pointer transition-all duration-300 font-bold", className)}
      style={{ transform: flipped ? "rotateX(360deg)" : "rotateX(0deg)" }}
    >
      {flipped ? back : front}
    </span>
  );
}

export function Lens({
  imageUrl,
  alt = "Zoom preview",
  className = "",
}: {
  imageUrl: string;
  alt?: string;
  className?: string;
}) {
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });
  return (
    <div
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setPos({
          x: ((e.clientX - r.left) / r.width) * 100,
          y: ((e.clientY - r.top) / r.height) * 100,
          active: true,
        });
      }}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={cn("relative overflow-hidden rounded-2xl border border-[var(--border)] cursor-crosshair", className)}
    >
      <img
        src={imageUrl}
        alt={alt}
        className="w-full h-full object-cover transition-transform duration-300"
        style={{
          transformOrigin: pos.x + "% " + pos.y + "%",
          transform: pos.active ? "scale(1.45)" : "scale(1)",
        }}
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
      {pos.active && (
        <div
          className="pointer-events-none absolute w-24 h-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80 shadow-2xl"
          style={{ left: pos.x + "%", top: pos.y + "%" }}
        />
      )}
    </div>
  );
}

export function WarpBackground({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10", className)}>
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px 40px), repeating-linear-gradient(0deg, var(--border) 0 1px, transparent 1px 40px)",
          transform: "perspective(400px) rotateX(22deg) scale(1.15)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function LightRays({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden opacity-35", className)}
      style={{
        background:
          "conic-gradient(from 180deg at 50% 0%, transparent 140deg, var(--primary) 170deg, transparent 200deg, var(--accent) 225deg, transparent 255deg)",
      }}
    />
  );
}

export function FlickeringGrid({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-25", className)}
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    />
  );
}

export function HexagonPattern({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-20", className)}
      style={{
        backgroundImage:
          "radial-gradient(circle at 12px 12px, var(--border) 2px, transparent 2px)",
        backgroundSize: "24px 24px",
      }}
    />
  );
}

export function StripedPattern({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-20", className)}
      style={{
        backgroundImage:
          "repeating-linear-gradient(-45deg, var(--border) 0 1px, transparent 1px 12px)",
      }}
    />
  );
}

export function AnimatedGridPattern({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-30 animate-pulse", className)}
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
        backgroundSize: "36px 36px",
      }}
    />
  );
}

export function IconCloud({
  items,
  className = "",
}: {
  items: string[];
  className?: string;
}) {
  return (
    <div className={cn("relative flex flex-wrap items-center justify-center gap-2.5 p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70", className)}>
      {(Array.isArray(items) ? items : []).map((item, i) => (
        <span
          key={i}
          className="px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--elevated-surface)] text-xs font-semibold text-[var(--text)] shadow-sm hover:scale-110 hover:border-[var(--primary)] transition-transform"
        >
          {safeNode(item)}
        </span>
      ))}
    </div>
  );
}

export function DottedMap({
  locations = ["Paris", "Tokyo", "New York", "London"],
  className = "",
}: {
  locations?: string[];
  className?: string;
}) {
  return (
    <div className={cn("relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 overflow-hidden", className)}>
      <DotPattern />
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 py-6">
        {locations.map((loc, i) => (
          <div key={i} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--elevated-surface)] border border-[var(--border)] shadow-sm text-xs font-semibold text-[var(--text)]">
            <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-ping" />
            <span>{safeNode(loc)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FileTree({
  files,
  className = "",
}: {
  files: { name: string; type?: "folder" | "file"; depth?: number }[];
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 font-mono text-xs space-y-1.5", className)}>
      {files.map((f, i) => (
        <div
          key={i}
          style={{ paddingLeft: ((f.depth || 0) * 16) + "px" }}
          className="flex items-center gap-2 text-[var(--text)] py-0.5"
        >
          <span className="text-[var(--primary)]">{f.type === "folder" ? "▸" : "•"}</span>
          <span>{safeNode(f.name)}</span>
        </div>
      ))}
    </div>
  );
}

export function CodeComparison({
  leftTitle = "Before",
  rightTitle = "After",
  leftCode,
  rightCode,
  className = "",
}: {
  leftTitle?: string;
  rightTitle?: string;
  leftCode: string;
  rightCode: string;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 gap-3", className)}>
      <div className="rounded-2xl border border-[var(--border)] bg-zinc-950 text-zinc-200 p-4 font-mono text-xs overflow-x-auto">
        <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-2">{leftTitle}</div>
        <pre className="whitespace-pre-wrap">{leftCode}</pre>
      </div>
      <div className="rounded-2xl border border-[var(--primary)]/50 bg-zinc-950 text-emerald-300 p-4 font-mono text-xs overflow-x-auto">
        <div className="text-[10px] uppercase tracking-wider text-[var(--primary)] mb-2">{rightTitle}</div>
        <pre className="whitespace-pre-wrap">{rightCode}</pre>
      </div>
    </div>
  );
}

export function HeroVideoDialog({
  thumbnailUrl,
  title = "Watch Showcase",
  duration = "1:45",
  onPlay,
  className = "",
}: {
  thumbnailUrl: string;
  title?: string;
  duration?: string;
  onPlay?: () => void;
  className?: string;
}) {
  return (
    <div
      onClick={onPlay}
      className={cn("group relative rounded-2xl overflow-hidden border border-[var(--border)] cursor-pointer shadow-xl", className)}
    >
      <img
        src={thumbnailUrl}
        alt={title}
        className="w-full h-64 sm:h-80 object-cover group-hover:scale-105 transition-transform duration-500"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
      <div className="absolute inset-0 bg-black/35 flex flex-col items-center justify-center gap-2">
        <span className="w-14 h-14 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center text-lg shadow-2xl group-hover:scale-110 transition-transform">
          ▶
        </span>
        <span className="text-xs font-semibold text-white">{safeNode(title)} · {duration}</span>
      </div>
    </div>
  );
}

export function AndroidFrame({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto max-w-[300px] rounded-[2rem] border-[6px] border-zinc-800 bg-zinc-950 p-2 shadow-2xl", className)}>
      <div className="mx-auto w-3 h-3 rounded-full bg-zinc-800 mb-2" />
      <div className="rounded-[1.4rem] overflow-hidden bg-[var(--bg)] text-[var(--text)]">{children}</div>
    </div>
  );
}

export function AvatarCircles({
  names = ["A", "B", "C", "D"],
  countLabel = "+1.2k",
}: {
  names?: string[];
  countLabel?: string;
}) {
  return (
    <div className="inline-flex items-center -space-x-2.5">
      {names.map((n, i) => (
        <span
          key={i}
          className="w-8 h-8 rounded-full border-2 border-[var(--bg)] bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-bold flex items-center justify-center"
        >
          {n.slice(0, 1).toUpperCase()}
        </span>
      ))}
      <span className="px-2.5 h-8 rounded-full border-2 border-[var(--bg)] bg-[var(--surface)] text-[var(--text)] text-[11px] font-semibold flex items-center justify-center">
        {countLabel}
      </span>
    </div>
  );
}

export function ScrollBasedVelocity({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden py-3 border-y border-[var(--border)] select-none", className)}>
      <div className="flex whitespace-nowrap gap-8 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[var(--text)]/80 animate-pulse">
        <span>{text}</span>
        <span className="text-[var(--primary)]">✦</span>
        <span>{text}</span>
        <span className="text-[var(--accent)]">✦</span>
        <span>{text}</span>
      </div>
    </div>
  );
}

export function BlurFade({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("transition-all duration-700 animate-fadeIn", className)}>{children}</div>;
}

export function Confetti({ active = false }: { active?: boolean }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center pt-10">
      <div className="px-4 py-2 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-bold shadow-2xl animate-bounce">
        ✦ Action Confirmed!
      </div>
    </div>
  );
}

/* ============================================================================
   REAL THREE.JS WEBGL 3D COMPONENTS (3D-PORTFOLIO + R3F-SCROLL-RIG + WATCH)
   ============================================================================ */

export function ThreeStarsCanvas({
  color = "#a5b4fc",
  count = 1600,
  className = "",
}: {
  color?: string;
  count?: number;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    try {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || 400;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100);
      camera.position.z = 1.4;
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setSize(w, h);
      el.appendChild(renderer.domElement);

      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const r = 1.2 * Math.cbrt(Math.random());
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({ color, size: 0.012, transparent: true, opacity: 0.85 });
      const points = new THREE.Points(geo, mat);
      scene.add(points);

      const animate = () => {
        points.rotation.x -= 0.0008;
        points.rotation.y -= 0.0012;
        renderer?.render(scene, camera);
        raf = requestAnimationFrame(animate);
      };
      animate();
      const onResize = () => {
        if (!el || !renderer) return;
        const nw = el.clientWidth || 600;
        const nh = el.clientHeight || 400;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener("resize", onResize);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        geo.dispose();
        mat.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === el) el.removeChild(renderer.domElement);
      };
    } catch {
      return undefined;
    }
  }, [color, count]);

  return <div ref={mountRef} className={cn("pointer-events-none absolute inset-0", className)} />;
}

export function ThreeShowcaseCanvas({
  shape = "icosahedron",
  color = "#c8b99f",
  dialColor = "#141413",
  strapColor = "#1f1d1a",
  exploded = 0,
  wireframe = false,
  height = 400,
  className = "",
}: {
  shape?: "torusKnot" | "icosahedron" | "sphere" | "watch" | "prism" | "submersible";
  color?: string;
  dialColor?: string;
  strapColor?: string;
  exploded?: number;
  wireframe?: boolean;
  height?: number | string;
  className?: string;
}) {
  const numericHeight = typeof height === "number" ? height : parseInt(String(height), 10) || 400;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const explodedRef = useRef(exploded);
  explodedRef.current = exploded;
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, rotY: 0.35, rotX: 0.2 });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    try {
      const w = el.clientWidth || 460;
      const h = numericHeight;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
      camera.position.set(0, 0.2, 5.2);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setSize(w, h);
      el.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xffffff, 0.75);
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(4, 5, 5);
      const rim = new THREE.DirectionalLight(color, 1.4);
      rim.position.set(-4, -2, -3);
      scene.add(ambient, key, rim);

      const root = new THREE.Group();
      scene.add(root);

      const disposables: { dispose: () => void }[] = [];
      const metalMat = new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.22, wireframe });
      disposables.push(metalMat);

      let subParts: {
        dome?: THREE.Object3D;
        sail?: THREE.Object3D;
        thrusterL?: THREE.Object3D;
        thrusterR?: THREE.Object3D;
        prop?: THREE.Object3D;
        sonar?: THREE.Object3D;
      } = {};

      let watchParts: {
        crystal?: THREE.Object3D;
        hands?: THREE.Group;
        secHand?: THREE.Object3D;
        dial?: THREE.Object3D;
        movement?: THREE.Object3D;
        caseGroup?: THREE.Object3D;
        strap?: THREE.Object3D;
      } = {};

      if (shape === "watch") {
        const caseGeo = new THREE.CylinderGeometry(1.18, 1.18, 0.32, 48);
        caseGeo.rotateX(Math.PI / 2);
        const caseMesh = new THREE.Mesh(caseGeo, metalMat);
        const bezelGeo = new THREE.TorusGeometry(1.14, 0.09, 20, 64);
        const bezelMesh = new THREE.Mesh(bezelGeo, metalMat);
        bezelMesh.position.z = 0.14;
        const crownGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.22, 20);
        crownGeo.rotateZ(Math.PI / 2);
        const crownMesh = new THREE.Mesh(crownGeo, metalMat);
        crownMesh.position.set(1.28, 0, 0);
        const caseGroup = new THREE.Group();
        caseGroup.add(caseMesh, bezelMesh, crownMesh);

        const dialGeo = new THREE.CylinderGeometry(1.04, 1.04, 0.05, 48);
        dialGeo.rotateX(Math.PI / 2);
        const dialMat = new THREE.MeshStandardMaterial({ color: dialColor, metalness: 0.25, roughness: 0.55 });
        const dialMesh = new THREE.Mesh(dialGeo, dialMat);
        dialMesh.position.z = 0.08;

        const movGeo = new THREE.CylinderGeometry(0.92, 0.92, 0.14, 24);
        movGeo.rotateX(Math.PI / 2);
        const movMat = new THREE.MeshStandardMaterial({ color: "#d4af37", metalness: 0.9, roughness: 0.3, wireframe: true });
        const movMesh = new THREE.Mesh(movGeo, movMat);
        movMesh.position.z = -0.06;

        const handsGroup = new THREE.Group();
        handsGroup.position.z = 0.15;
        const hrGeo = new THREE.BoxGeometry(0.05, 0.52, 0.02);
        hrGeo.translate(0, 0.22, 0);
        const hrMesh = new THREE.Mesh(hrGeo, metalMat);
        hrMesh.rotation.z = 0.7;
        const minGeo = new THREE.BoxGeometry(0.035, 0.78, 0.02);
        minGeo.translate(0, 0.34, 0.01);
        const minMesh = new THREE.Mesh(minGeo, metalMat);
        minMesh.rotation.z = -0.5;
        const secGeo = new THREE.BoxGeometry(0.015, 0.86, 0.02);
        secGeo.translate(0, 0.36, 0.02);
        const secMat = new THREE.MeshStandardMaterial({ color: "#ef4444", metalness: 0.4, roughness: 0.4 });
        const secMesh = new THREE.Mesh(secGeo, secMat);
        handsGroup.add(hrMesh, minMesh, secMesh);

        const crystalGeo = new THREE.CylinderGeometry(1.06, 1.06, 0.03, 48);
        crystalGeo.rotateX(Math.PI / 2);
        const crystalMat = new THREE.MeshPhysicalMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: 0.25,
          roughness: 0.05,
          metalness: 0.1,
        });
        const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
        crystalMesh.position.z = 0.21;

        const strapMat = new THREE.MeshStandardMaterial({ color: strapColor, roughness: 0.85, metalness: 0.05 });
        const strapGeo = new THREE.BoxGeometry(0.88, 3.4, 0.14);
        const strapMesh = new THREE.Mesh(strapGeo, strapMat);
        strapMesh.position.z = -0.14;

        root.add(strapMesh, movMesh, caseGroup, dialMesh, handsGroup, crystalMesh);
        watchParts = {
          crystal: crystalMesh,
          hands: handsGroup,
          secHand: secMesh,
          dial: dialMesh,
          movement: movMesh,
          caseGroup,
          strap: strapMesh,
        };
        disposables.push(caseGeo, bezelGeo, crownGeo, dialGeo, dialMat, movGeo, movMat, hrGeo, minGeo, secGeo, secMat, crystalGeo, crystalMat, strapGeo, strapMat);
      } else if (shape === "submersible") {
        const darkMat = new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.7, roughness: 0.35, wireframe });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: "#bae6fd", metalness: 0.1, roughness: 0.08, transmission: 0.65, transparent: true, opacity: 0.78, wireframe });
        const accentMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.25, wireframe });

        const hullGeo = new THREE.CapsuleGeometry(0.62, 1.75, 16, 32);
        hullGeo.rotateZ(Math.PI / 2);
        const hullMesh = new THREE.Mesh(hullGeo, metalMat);

        const domeGeo = new THREE.SphereGeometry(0.54, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.5);
        domeGeo.rotateZ(-Math.PI / 2);
        const domeMesh = new THREE.Mesh(domeGeo, glassMat);
        domeMesh.position.set(1.08, 0, 0);

        const sailGeo = new THREE.BoxGeometry(0.75, 0.42, 0.22);
        const sailMesh = new THREE.Mesh(sailGeo, darkMat);
        sailMesh.position.set(0.15, 0.68, 0);

        const thrusterGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.62, 20);
        thrusterGeo.rotateZ(Math.PI / 2);
        const thrusterL = new THREE.Mesh(thrusterGeo, darkMat);
        thrusterL.position.set(-0.2, 0, 0.76);
        const thrusterR = new THREE.Mesh(thrusterGeo, darkMat);
        thrusterR.position.set(-0.2, 0, -0.76);

        const shroudGeo = new THREE.TorusGeometry(0.32, 0.05, 12, 32);
        shroudGeo.rotateY(Math.PI / 2);
        const propGroup = new THREE.Group();
        propGroup.add(new THREE.Mesh(shroudGeo, accentMat));
        propGroup.position.set(-1.35, 0, 0);

        const sonarGeo = new THREE.BoxGeometry(1.1, 0.16, 0.46);
        const sonarMesh = new THREE.Mesh(sonarGeo, accentMat);
        sonarMesh.position.set(0.25, -0.64, 0);

        root.add(hullMesh, domeMesh, sailMesh, thrusterL, thrusterR, propGroup, sonarMesh);
        subParts = { dome: domeMesh, sail: sailMesh, thrusterL, thrusterR, prop: propGroup, sonar: sonarMesh };
        disposables.push(darkMat, glassMat, accentMat, hullGeo, domeGeo, sailGeo, thrusterGeo, shroudGeo, sonarGeo);
      } else {
        let geo: THREE.BufferGeometry;
        if (shape === "icosahedron") geo = new THREE.IcosahedronGeometry(1.3, 1);
        else if (shape === "sphere") geo = new THREE.SphereGeometry(1.3, 36, 36);
        else if (shape === "prism") geo = new THREE.OctahedronGeometry(1.35, 0);
        else geo = new THREE.TorusKnotGeometry(0.95, 0.32, 140, 24);
        const mesh = new THREE.Mesh(geo, metalMat);
        const wireMat = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.18 });
        const wire = new THREE.Mesh(geo, wireMat);
        wire.scale.setScalar(1.16);
        root.add(mesh, wire);
        disposables.push(geo, wireMat);
      }

      const clock = new THREE.Clock();
      const animate = () => {
        const t = clock.getElapsedTime();
        if (!dragRef.current.active) {
          dragRef.current.rotY += 0.005;
        }
        root.rotation.y = dragRef.current.rotY;
        root.rotation.x = dragRef.current.rotX;
        root.position.y = Math.sin(t * 1.4) * 0.06;

        if (watchParts.secHand) {
          watchParts.secHand.rotation.z = -t * 0.6;
        }
        const ex = explodedRef.current;
        if (watchParts.crystal) watchParts.crystal.position.z = 0.21 + ex * 1.35;
        if (watchParts.hands) watchParts.hands.position.z = 0.15 + ex * 0.9;
        if (watchParts.dial) watchParts.dial.position.z = 0.08 + ex * 0.45;
        if (watchParts.movement) watchParts.movement.position.z = -0.06 - ex * 0.45;
        if (watchParts.strap) watchParts.strap.position.z = -0.14 - ex * 0.95;

        if (subParts.dome) subParts.dome.position.x = 1.08 + ex * 0.75;
        if (subParts.sail) subParts.sail.position.y = 0.68 + ex * 0.6;
        if (subParts.thrusterL) subParts.thrusterL.position.z = 0.76 + ex * 0.65;
        if (subParts.thrusterR) subParts.thrusterR.position.z = -0.76 - ex * 0.65;
        if (subParts.prop) {
          subParts.prop.position.x = -1.35 - ex * 0.75;
          subParts.prop.rotation.x = t * 2.4;
        }
        if (subParts.sonar) subParts.sonar.position.y = -0.64 - ex * 0.55;

        renderer?.render(scene, camera);
        raf = requestAnimationFrame(animate);
      };
      animate();

      const onResize = () => {
        if (!el || !renderer) return;
        const nw = el.clientWidth || 460;
        camera.aspect = nw / h;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, h);
      };
      window.addEventListener("resize", onResize);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (renderer?.domElement.parentNode === el) el.removeChild(renderer.domElement);
      };
    } catch {
      return undefined;
    }
  }, [shape, color, dialColor, strapColor, wireframe, numericHeight]);

  return (
    <div
      ref={mountRef}
      style={{ height: numericHeight }}
      className={cn("relative w-full select-none cursor-grab active:cursor-grabbing", className)}
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        dragRef.current.rotY += (e.clientX - dragRef.current.lastX) * 0.012;
        dragRef.current.rotX += (e.clientY - dragRef.current.lastY) * 0.008;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
    />
  );
}

export function ThreeScrollStage({
  shape = "torusKnot",
  color = "#6366f1",
  children,
  className = "",
}: {
  shape?: "torusKnot" | "icosahedron" | "sphere" | "watch" | "prism";
  color?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const [scrollFactor, setScrollFactor] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollFactor(Math.min(1, window.scrollY / max));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className={cn("relative rounded-3xl border border-[var(--border)] bg-[var(--surface)]/70 p-6 overflow-hidden", className)}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6">{children}</div>
        <div className="lg:col-span-6">
          <ThreeShowcaseCanvas shape={shape} color={color} exploded={scrollFactor} height={360} />
        </div>
      </div>
    </div>
  );
}

export function AnimatedCircularProgressBar({
  value = 75,
  size = 96,
  label,
}: {
  value?: number;
  size?: number;
  label?: string;
}) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, value)) / 100) * c;
  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={8} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={8}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      {label && <span className="text-xs font-semibold text-[var(--muted)]">{label}</span>}
    </div>
  );
}

export function AnimatedShinyText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block bg-gradient-to-r from-[var(--muted)] via-[var(--text)] to-[var(--muted)] bg-clip-text text-transparent font-semibold",
        className
      )}
    >
      {children}
    </span>
  );
}

export function InteractiveGridPattern({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-25", className)}
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
    />
  );
}

export function ProgressiveBlur({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[var(--bg)] to-transparent backdrop-blur-[2px]",
        className
      )}
    />
  );
}

export function PixelImage({
  src,
  alt = "Showcase",
  className = "",
}: {
  src: string;
  alt?: string;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-[var(--border)]", className)}>
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
}

export function DiaTextReveal({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <p className={cn("text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text)] leading-tight", className)}>
      {text}
    </p>
  );
}

export function DitherOverlay({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-[0.06]", className)}
      style={{
        backgroundImage: "radial-gradient(var(--text) 1px, transparent 1px)",
        backgroundSize: "4px 4px",
      }}
    />
  );
}

/* ============================================================================
   REACT BITS + MOTION PRIMITIVES (WEBGL SHADERS, 3D SWAPS, KINETIC TEXT)
   ============================================================================ */

export function IridescentShaderBg({
  speed = 1,
  className = "",
}: {
  speed?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl");
    if (!gl) return;
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs =
      "precision mediump float;uniform float t;uniform vec2 r;void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);float d=-t*.4*0.5;float a=0.;for(float i=0.;i<6.;i++){a+=cos(i-d-a*uv.x);d+=sin(uv.y*i+a);}vec3 col=vec3(cos(uv*vec2(d,a))*.5+.5,cos(a+d)*.5+.5);col=cos(col*cos(vec3(d,a,2.5))*.5+.5);gl_FragColor=vec4(col,0.38);}";
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vShader = compile(gl.VERTEX_SHADER, vs);
    const fShader = compile(gl.FRAGMENT_SHADER, fs);
    if (!vShader || !fShader) return;
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vShader);
    gl.attachShader(prog, fShader);
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "t");
    const uR = gl.getUniformLocation(prog, "r");
    let raf = 0;
    const start = performance.now();
    const render = () => {
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 500;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform1f(uT, ((performance.now() - start) / 1000) * speed);
      gl.uniform2f(uR, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(raf);
  }, [speed]);
  return <canvas ref={canvasRef} className={cn("pointer-events-none absolute inset-0 w-full h-full", className)} />;
}

export function SilkShaderBg({
  color = "#6366f1",
  className = "",
}: {
  color?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let t = 0;
    const draw = () => {
      const w = (canvas.width = canvas.clientWidth || 800);
      const h = (canvas.height = canvas.clientHeight || 400);
      ctx.clearRect(0, 0, w, h);
      t += 0.018;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.08 + i * 0.015;
        ctx.lineWidth = 2;
        for (let x = 0; x <= w; x += 24) {
          const y = h * 0.5 + Math.sin(x * 0.004 + t + i * 0.45) * (50 + i * 10);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [color]);
  return <canvas ref={canvasRef} className={cn("pointer-events-none absolute inset-0 w-full h-full", className)} />;
}

export function LiquidChromeBg({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-35", className)}
      style={{
        background:
          "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.45), transparent 45%), radial-gradient(circle at 80% 70%, var(--primary), transparent 50%), linear-gradient(135deg, var(--surface), var(--bg))",
      }}
    />
  );
}

export function LetterGlitchBg({
  color = "#22c55e",
  className = "",
}: {
  color?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*";
    let raf = 0;
    let tick = 0;
    const draw = () => {
      tick++;
      const w = (canvas.width = canvas.clientWidth || 640);
      const h = (canvas.height = canvas.clientHeight || 360);
      if (tick % 4 === 0) {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = color;
        ctx.font = "12px monospace";
        const cols = Math.floor(w / 20);
        const rows = Math.floor(h / 22);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if ((r * 13 + c * 7 + tick) % 5 === 0) {
              ctx.globalAlpha = 0.08 + ((r + c + tick) % 4) * 0.05;
              ctx.fillText(chars[(r * 11 + c + tick) % chars.length], c * 20, r * 22 + 16);
            }
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [color]);
  return <canvas ref={canvasRef} className={cn("pointer-events-none absolute inset-0 w-full h-full", className)} />;
}

export function GalaxyShaderBg({ className = "" }: { className?: string }) {
  return <ThreeStarsCanvas color="#c4b5fd" count={1800} className={className} />;
}

export function HyperspeedCanvas({
  color = "#38bdf8",
  className = "",
}: {
  color?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const streaks = Array.from({ length: 70 }, (_, i) => ({
      angle: (i / 70) * Math.PI * 2,
      dist: (i * 19) % 240,
      speed: 3 + (i % 5),
    }));
    let raf = 0;
    const draw = () => {
      const w = (canvas.width = canvas.clientWidth || 700);
      const h = (canvas.height = canvas.clientHeight || 360);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      for (const s of streaks) {
        s.dist += s.speed;
        if (s.dist > Math.max(w, h) * 0.65) s.dist = 10;
        const x1 = cx + Math.cos(s.angle) * s.dist;
        const y1 = cy + Math.sin(s.angle) * s.dist;
        const x2 = cx + Math.cos(s.angle) * (s.dist + 22);
        const y2 = cy + Math.sin(s.angle) * (s.dist + 22);
        ctx.strokeStyle = color;
        ctx.globalAlpha = Math.min(0.7, s.dist / 240);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [color]);
  return <canvas ref={canvasRef} className={cn("pointer-events-none absolute inset-0 w-full h-full", className)} />;
}

export function WavesCanvas({
  color = "#818cf8",
  className = "",
}: {
  color?: string;
  className?: string;
}) {
  return <SilkShaderBg color={color} className={className} />;
}

export function CardSwap3D({
  items,
  className = "",
}: {
  items: { title: string; subtitle?: string; badge?: string; price?: string }[];
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!items || items.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 3200);
    return () => clearInterval(t);
  }, [items]);
  return (
    <div
      onClick={() => setIdx((i) => (i + 1) % Math.max(1, items.length))}
      className={cn("relative h-64 w-full max-w-sm mx-auto cursor-pointer select-none", className)}
      style={{ perspective: "1000px" }}
    >
      {(Array.isArray(items) ? items : []).map((item, i) => {
        const offset = (i - idx + items.length) % items.length;
        return (
          <div
            key={i}
            className="absolute inset-x-0 top-0 rounded-2xl border border-[var(--border)] bg-[var(--elevated-surface)] p-6 shadow-2xl transition-all duration-500"
            style={{
              zIndex: items.length - offset,
              transform:
                "translateY(" +
                offset * 14 +
                "px) scale(" +
                (1 - offset * 0.05) +
                ") rotateX(" +
                offset * 3 +
                "deg)",
              opacity: offset > 2 ? 0 : 1 - offset * 0.18,
            }}
          >
            <div className="flex items-center justify-between mb-3">
              {item.badge && (
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-bold">
                  {safeNode(item.badge)}
                </span>
              )}
              {item.price && <span className="text-sm font-bold text-[var(--primary)]">{safeNode(item.price)}</span>}
            </div>
            <h4 className="text-lg font-bold text-[var(--text)]">{safeNode(item.title)}</h4>
            {item.subtitle && <p className="text-xs text-[var(--muted)] mt-1.5">{safeNode(item.subtitle)}</p>}
            <p className="text-[10px] text-[var(--muted)] mt-5">Click to swap card →</p>
          </div>
        );
      })}
    </div>
  );
}

export function TiltedCard3D({
  children,
  caption,
  className = "",
}: {
  children: React.ReactNode;
  caption?: string;
  className?: string;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  return (
    <div
      style={{ perspective: "900px" }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        setTilt({ rx: -y * 16, ry: x * 16 });
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={cn("relative transition-transform duration-200", className)}
    >
      <div
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl transition-transform duration-200"
        style={{
          transform: "rotateX(" + tilt.rx + "deg) rotateY(" + tilt.ry + "deg)",
          transformStyle: "preserve-3d",
        }}
      >
        {children}
        {caption && (
          <div className="mt-3 inline-block px-2.5 py-1 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] text-[10px] font-semibold">
            {caption}
          </div>
        )}
      </div>
    </div>
  );
}

export function CircularGallery3D({
  items,
  className = "",
}: {
  items: { title: string; tag?: string; imageUrl?: string }[];
  className?: string;
}) {
  const [active, setActive] = useState(0);
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-center gap-3 overflow-x-auto py-4 px-2">
        {(Array.isArray(items) ? items : []).map((item, i) => {
          const isCurrent = i === active;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                "shrink-0 w-52 rounded-2xl border p-3 text-left transition-all duration-300 cursor-pointer",
                isCurrent
                  ? "border-[var(--primary)] bg-[var(--elevated-surface)] scale-105 shadow-2xl"
                  : "border-[var(--border)] bg-[var(--surface)] opacity-75 hover:opacity-100"
              )}
              style={{
                transform: isCurrent ? "rotateY(0deg) scale(1.05)" : "rotateY(-8deg) scale(0.95)",
              }}
            >
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-28 object-cover rounded-xl mb-2.5"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              {item.tag && <span className="text-[10px] font-bold uppercase text-[var(--primary)]">{item.tag}</span>}
              <p className="text-sm font-bold text-[var(--text)] truncate">{safeNode(item.title)}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ChromaGrid({
  items,
  className = "",
}: {
  items: { title: string; role?: string; imageUrl?: string }[];
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", className)}>
      {(Array.isArray(items) ? items : []).map((item, i) => (
        <div
          key={i}
          className="group relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden transition-all duration-500 grayscale hover:grayscale-0 hover:border-[var(--primary)] hover:shadow-xl"
        >
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.title}
              className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-500"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
          <div className="p-4">
            <h4 className="text-sm font-bold text-[var(--text)]">{safeNode(item.title)}</h4>
            {item.role && <p className="text-xs text-[var(--muted)]">{safeNode(item.role)}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SplitTextReveal({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  return (
    <span className={cn("inline-flex flex-wrap gap-x-2", className)}>
      {words.map((w, i) => (
        <span key={i} className="inline-block transition-transform duration-300 hover:-translate-y-0.5">
          {w}
        </span>
      ))}
    </span>
  );
}

export function DecryptedText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return <HyperText text={text} className={className} />;
}

export function GlitchText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn("relative inline-block font-black tracking-tight", className)}
      style={{ textShadow: "2px 0 var(--primary), -2px 0 var(--accent)" }}
    >
      {children}
    </span>
  );
}

export function MagnetWrapper({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  return (
    <div
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setOffset({
          x: (e.clientX - (r.left + r.width / 2)) * 0.2,
          y: (e.clientY - (r.top + r.height / 2)) * 0.2,
        });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      style={{ transform: "translate(" + offset.x + "px, " + offset.y + "px)" }}
      className={cn("inline-block transition-transform duration-200", className)}
    >
      {children}
    </div>
  );
}

export function StarBorderButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative inline-flex items-center gap-2 rounded-full p-[1.5px] bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--primary)] shadow-lg hover:scale-[1.03] transition-transform cursor-pointer",
        className
      )}
    >
      <span className="px-5 py-2 rounded-full bg-[var(--surface)] text-[var(--text)] text-sm font-semibold">
        ✦ {children}
      </span>
    </button>
  );
}

export function ElectricBorder({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)] p-5 shadow-[0_0_24px_rgba(99,102,241,0.22)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function FlutedGlassCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md p-6 overflow-hidden shadow-lg",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0 2px, transparent 2px 10px)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function Stepper({
  steps,
  className = "",
}: {
  steps: { title: string; description: string }[];
  className?: string;
}) {
  const [step, setStep] = useState(0);
  const current = steps[step] || steps[0];
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4", className)}>
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setStep(i)}
            className={cn(
              "flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition cursor-pointer",
              i === step
                ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                : "bg-[var(--bg)] text-[var(--muted)] border border-[var(--border)]"
            )}
          >
            {i + 1}. {safeNode(s.title)}
          </button>
        ))}
      </div>
      {current && <p className="text-sm text-[var(--text)] leading-relaxed">{safeNode(current.description)}</p>}
    </div>
  );
}

/* ============================================================================
   SCROLL-SCRUBBED & AUTO PLAY/PAUSE VIDEO STORYTELLING
   ============================================================================ */

export function ScrollScrubVideo({
  videoUrl,
  mode = "auto",
  chapters = [],
  title,
  subtitle,
  className = "",
}: {
  videoUrl?: string;
  mode?: "auto" | "scrub" | "play-pause";
  chapters?: { at: number; title: string; subtitle?: string }[];
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const effectiveMode = mode === "auto" ? (chapters.length > 0 ? "scrub" : "play-pause") : mode;

  useEffect(() => {
    const el = containerRef.current;
    const vid = videoRef.current;
    if (!el || !vid) return;

    if (effectiveMode === "play-pause") {
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
              vid.play().then(() => setIsPlaying(true)).catch(() => {});
            } else if (shape === "submersible") {
        const darkMat = new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.7, roughness: 0.35, wireframe });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: "#bae6fd", metalness: 0.1, roughness: 0.08, transmission: 0.65, transparent: true, opacity: 0.78, wireframe });
        const accentMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.25, wireframe });

        const hullGeo = new THREE.CapsuleGeometry(0.62, 1.75, 16, 32);
        hullGeo.rotateZ(Math.PI / 2);
        const hullMesh = new THREE.Mesh(hullGeo, metalMat);

        const domeGeo = new THREE.SphereGeometry(0.54, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.5);
        domeGeo.rotateZ(-Math.PI / 2);
        const domeMesh = new THREE.Mesh(domeGeo, glassMat);
        domeMesh.position.set(1.08, 0, 0);

        const sailGeo = new THREE.BoxGeometry(0.75, 0.42, 0.22);
        const sailMesh = new THREE.Mesh(sailGeo, darkMat);
        sailMesh.position.set(0.15, 0.68, 0);

        const thrusterGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.62, 20);
        thrusterGeo.rotateZ(Math.PI / 2);
        const thrusterL = new THREE.Mesh(thrusterGeo, darkMat);
        thrusterL.position.set(-0.2, 0, 0.76);
        const thrusterR = new THREE.Mesh(thrusterGeo, darkMat);
        thrusterR.position.set(-0.2, 0, -0.76);

        const shroudGeo = new THREE.TorusGeometry(0.32, 0.05, 12, 32);
        shroudGeo.rotateY(Math.PI / 2);
        const propGroup = new THREE.Group();
        propGroup.add(new THREE.Mesh(shroudGeo, accentMat));
        propGroup.position.set(-1.35, 0, 0);

        const sonarGeo = new THREE.BoxGeometry(1.1, 0.16, 0.46);
        const sonarMesh = new THREE.Mesh(sonarGeo, accentMat);
        sonarMesh.position.set(0.25, -0.64, 0);

        root.add(hullMesh, domeMesh, sailMesh, thrusterL, thrusterR, propGroup, sonarMesh);
        subParts = { dome: domeMesh, sail: sailMesh, thrusterL, thrusterR, prop: propGroup, sonar: sonarMesh };
        disposables.push(darkMat, glassMat, accentMat, hullGeo, domeGeo, sailGeo, thrusterGeo, shroudGeo, sonarGeo);
      } else {
              vid.pause();
              setIsPlaying(false);
            }
          }
        },
        { threshold: [0.1, 0.35, 0.7] }
      );
      obs.observe(el);
      return () => obs.disconnect();
    }

    // Scrub mode: map scroll progress (0..1) -> video.currentTime
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const rect = el.getBoundingClientRect();
        const total = Math.max(1, el.offsetHeight - window.innerHeight);
        const passed = Math.min(total, Math.max(0, -rect.top));
        const p = passed / total;
        setProgress(p);
        if (Number.isFinite(vid.duration) && vid.duration > 0 && Number.isFinite(p)) {
          try {
            vid.currentTime = Math.min(vid.duration - 0.01, Math.max(0, p * vid.duration));
          } catch {}
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [effectiveMode]);

  const activeChapter =
    chapters.length > 0
      ? chapters.reduce((best, ch) => (progress >= ch.at ? ch : best), chapters[0])
      : null;

  if (effectiveMode === "play-pause") {
    return (
      <div
        ref={containerRef}
        className={cn(
          "relative rounded-3xl overflow-hidden border border-[var(--border)] bg-zinc-950 shadow-2xl",
          className
        )}
      >
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            muted
            loop
            playsInline
            preload="auto"
            className="w-full h-[420px] sm:h-[520px] object-cover"
          />
        ) : (
          <div className="w-full h-[420px] sm:h-[520px] relative">
            <ThreeShowcaseCanvas shape="torusKnot" color="#6366f1" height={520} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-6 sm:p-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur text-white text-[10px] font-semibold">
              {isPlaying ? "● Auto-Playing on Scroll" : "❚❚ Paused Offscreen"}
            </span>
          </div>
          {title && <h3 className="text-2xl sm:text-4xl font-bold text-white">{safeNode(title)}</h3>}
          {subtitle && <p className="text-sm text-white/80 mt-1.5 max-w-xl">{safeNode(subtitle)}</p>}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn("relative min-h-[240vh]", className)}>
      <div className="sticky top-16 h-[78vh] rounded-3xl overflow-hidden border border-[var(--border)] bg-zinc-950 shadow-2xl">
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-cover"
          />
        ) : (
          <ThreeShowcaseCanvas shape="torusKnot" color="#6366f1" exploded={progress} height={540} />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-between p-6 sm:p-10">
          <div className="flex items-center justify-between text-[11px] font-mono text-white/80">
            <span>SCROLL-SCRUBBED EXPERIENCE</span>
            <span>{Math.round(progress * 100)}%</span>
          </div>
          <div className="max-w-xl space-y-2 transition-all duration-300">
            {activeChapter ? (
              <>
                <h3 className="text-3xl sm:text-5xl font-bold text-white leading-tight">
                  {safeNode(activeChapter.title)}
                </h3>
                {activeChapter.subtitle && (
                  <p className="text-sm sm:text-base text-white/80">{safeNode(activeChapter.subtitle)}</p>
                )}
              </>
            ) : (
              <>
                {title && <h3 className="text-3xl sm:text-5xl font-bold text-white">{safeNode(title)}</h3>}
                {subtitle && <p className="text-sm sm:text-base text-white/80">{safeNode(subtitle)}</p>}
              </>
            )}
            <div className="h-1 w-48 rounded-full bg-white/20 overflow-hidden pt-0">
              <div
                className="h-full bg-[var(--primary)] transition-all duration-75"
                style={{ width: Math.round(progress * 100) + "%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StickyVideoStory(props: {
  videoUrl?: string;
  chapters?: { at: number; title: string; subtitle?: string }[];
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  return <ScrollScrubVideo {...props} mode="scrub" />;
}

export function FullBleedVideoHero({
  videoUrl,
  eyebrow,
  title,
  subtitle,
  ctaLabel = "Explore Now",
  onCtaClick,
  chapters = [
    { at: 0, title: "Chapter I", subtitle: "Immersive Beginning" },
    { at: 0.25, title: "Chapter II", subtitle: "Living Motion" },
    { at: 0.5, title: "Chapter III", subtitle: "Crafted Detail" },
    { at: 0.75, title: "Chapter IV", subtitle: "New Horizon" },
  ],
  className = "",
}: {
  videoUrl?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
  chapters?: { at: number; title: string; subtitle?: string }[];
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    const vid = videoRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const rect = el.getBoundingClientRect();
        const total = Math.max(1, el.offsetHeight - window.innerHeight);
        const passed = Math.min(total, Math.max(0, -rect.top));
        const p = passed / total;
        setProgress(p);
        if (vid && Number.isFinite(vid.duration) && vid.duration > 0 && Number.isFinite(p)) {
          if (p > 0.01) {
            try {
              vid.currentTime = Math.min(vid.duration - 0.01, Math.max(0, p * vid.duration));
            } catch {}
          }
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const segCount = Math.max(1, chapters.length);
  const activeIdx = Math.min(segCount - 1, Math.floor(progress * segCount));
  const activeChapter = chapters[activeIdx];

  return (
    <section ref={trackRef} className={cn("relative min-h-[260vh] w-full", className)}>
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-zinc-950">
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0">
            <ThreeShowcaseCanvas shape="torusKnot" color="#c8b99f" exploded={progress} height={760} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35" />
        <div className="relative z-10 h-full max-w-7xl mx-auto px-6 sm:px-10 pb-10 pt-24 flex flex-col justify-end">
          <div className="max-w-2xl space-y-4 mb-10">
            {eyebrow && (
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                {safeNode(eyebrow)}
              </span>
            )}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-white leading-[1.03]">
              {safeNode(progress > 0.08 && activeChapter?.title ? activeChapter.title : title)}
            </h1>
            {(subtitle || (progress > 0.08 && activeChapter?.subtitle)) && (
              <p className="text-sm sm:text-base text-white/80 max-w-lg">
                {safeNode(progress > 0.08 && activeChapter?.subtitle ? activeChapter.subtitle : subtitle)}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={onCtaClick}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white text-zinc-950 text-sm font-semibold shadow-xl hover:scale-[1.03] transition cursor-pointer"
              >
                <span>{safeNode(ctaLabel)}</span>
                <span>→</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 w-full">
            {chapters.slice(0, 4).map((ch, idx) => {
              const segStart = idx / segCount;
              const segSize = 1 / segCount;
              const fill = Math.min(1, Math.max(0, (progress - segStart) / segSize));
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="h-[3px] w-full rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full bg-white transition-all duration-75"
                      style={{ width: Math.round(fill * 100) + "%" }}
                    />
                  </div>
                  <div className="hidden sm:block text-[10px] font-medium text-white/75 truncate">
                    {safeNode(ch.title)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   ORRIV CINEMATIC MOTION EXTENSION (100% Original MIT-Safe React + Three.js)
   ============================================================================ */

export function SmoothScrollShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      style={{ scrollBehavior: "smooth" }}
      className={cn("relative w-full overflow-x-clip", className)}
    >
      {children}
    </div>
  );
}

export function KineticTypography({
  text,
  as = "h2",
  staggerMs = 55,
  className = "",
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  staggerMs?: number;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const rm = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    const safety = setTimeout(() => setVisible(true), 900);
    return () => {
      clearTimeout(safety);
      io.disconnect();
    };
  }, []);

  const words = String(text || "").split(/\s+/).filter(Boolean);
  const Tag = as;
  return (
    <div ref={ref} className="inline-block">
      <Tag className={cn("inline-flex flex-wrap gap-x-[0.28em]", className)}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              transitionDelay: Math.min(i * staggerMs, 600) + "ms",
              transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={cn(
              "inline-block transition-all duration-700",
              visible ? "opacity-100 translate-y-0 blur-0" : "opacity-0 translate-y-4 blur-[3px]"
            )}
          >
            {w}
          </span>
        ))}
      </Tag>
    </div>
  );
}

export function SVGPathReveal({
  d = "M 10 80 Q 95 10 180 80 T 350 80",
  stroke = "currentColor",
  strokeWidth = 2.5,
  viewBox = "0 0 360 100",
  className = "",
}: {
  d?: string;
  stroke?: string;
  strokeWidth?: number;
  viewBox?: string;
  className?: string;
}) {
  const [drawn, setDrawn] = useState(false);
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    const rm = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      setDrawn(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setDrawn(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    const safety = setTimeout(() => setDrawn(true), 900);
    return () => {
      clearTimeout(safety);
      io.disconnect();
    };
  }, []);

  return (
    <svg ref={ref} viewBox={viewBox} fill="none" className={cn("w-full h-auto overflow-visible", className)}>
      <path
        d={d}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={1000}
        strokeDashoffset={drawn ? 0 : 1000}
        style={{ transition: "stroke-dashoffset 1.3s cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
    </svg>
  );
}

export function CinematicParticleOverlay({
  color = "#94a3b8",
  count = 28,
  className = "",
}: {
  color?: string;
  count?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const rm = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    if (!canvas || rm) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      const w = canvas.parentElement?.clientWidth || 600;
      const h = canvas.parentElement?.clientHeight || 400;
      canvas.width = w;
      canvas.height = h;
    };
    resize();

    const pts = Array.from({ length: Math.min(48, count) }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.35,
      r: 1 + Math.random() * 2,
      a: 0.15 + Math.random() * 0.35,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = color;
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = canvas.height + 10;
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [color, count]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 w-full h-full", className)}
    />
  );
}

export function ShaderImagePlane({
  imageUrl,
  alt = "Visual showcase",
  effect = "wave",
  height = 360,
  className = "",
}: {
  imageUrl: string;
  alt?: string;
  effect?: "wave" | "rgb" | "wipe";
  height?: number;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hoverRef = useRef(0);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const rm = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!imageUrl || rm) {
      setFallback(true);
      return;
    }
    const el = mountRef.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let disposed = false;

    try {
      const w = el.clientWidth || 520;
      const h = typeof height === "number" ? height : parseInt(String(height), 10) || 360;
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      camera.position.z = 1;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setSize(w, h);
      el.appendChild(renderer.domElement);

      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      const tex = loader.load(
        imageUrl,
        undefined,
        undefined,
        () => {
          if (!disposed) setFallback(true);
        }
      );

      const uniforms = {
        uTex: { value: tex },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMode: { value: effect === "rgb" ? 1 : effect === "wipe" ? 2 : 0 },
      };

      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }",
        fragmentShader: [
          "uniform sampler2D uTex;",
          "uniform float uTime;",
          "uniform float uHover;",
          "uniform float uMode;",
          "varying vec2 vUv;",
          "void main(){",
          "  vec2 uv = vUv;",
          "  if (uMode < 0.5) {",
          "    uv.x += sin(uv.y * 10.0 + uTime * 3.0) * 0.018 * uHover;",
          "    uv.y += cos(uv.x * 8.0 + uTime * 2.5) * 0.012 * uHover;",
          "    gl_FragColor = texture2D(uTex, uv);",
          "  } else if (uMode < 1.5) {",
          "    float shift = 0.018 * uHover;",
          "    float r = texture2D(uTex, uv + vec2(shift, 0.0)).r;",
          "    float g = texture2D(uTex, uv).g;",
          "    float b = texture2D(uTex, uv - vec2(shift, 0.0)).b;",
          "    gl_FragColor = vec4(r, g, b, 1.0);",
          "  } else {",
          "    float zoom = mix(1.0, 1.06, uHover);",
          "    vec2 zUv = (uv - 0.5) / zoom + 0.5;",
          "    gl_FragColor = texture2D(uTex, zUv);",
          "  }",
          "}",
        ].join("\\n"),
      });

      const geo = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      const clock = new THREE.Clock();
      const animate = () => {
        if (disposed) return;
        uniforms.uTime.value = clock.getElapsedTime();
        uniforms.uHover.value += (hoverRef.current - uniforms.uHover.value) * 0.08;
        renderer?.render(scene, camera);
        raf = requestAnimationFrame(animate);
      };
      raf = requestAnimationFrame(animate);

      const onResize = () => {
        if (!el || !renderer) return;
        renderer.setSize(el.clientWidth || 520, h);
      };
      window.addEventListener("resize", onResize);
      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        geo.dispose();
        mat.dispose();
        tex.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === el) el.removeChild(renderer.domElement);
      };
    } catch {
      setFallback(true);
      return undefined;
    }
  }, [imageUrl, effect, height]);

  return (
    <div
      style={{ height }}
      onMouseEnter={() => { hoverRef.current = 1; }}
      onMouseLeave={() => { hoverRef.current = 0; }}
      onTouchStart={() => { hoverRef.current = 1; }}
      onTouchEnd={() => { hoverRef.current = 0; }}
      className={cn("relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]", className)}
    >
      {fallback ? (
        <img src={imageUrl} alt={alt} className="w-full h-full object-cover transition-transform duration-700 hover:scale-105" />
      ) : (
        <div ref={mountRef} className="w-full h-full" aria-label={alt} />
      )}
    </div>
  );
}

export function HorizontalStoryTrack({
  items = [],
  className = "",
}: {
  items: { title: string; subtitle?: string; tag?: string; imageUrl?: string }[];
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const safeItems = Array.isArray(items) ? items : [];
  const scrollByCard = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          aria-label="Scroll left"
          onClick={() => scrollByCard(-1)}
          className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold hover:opacity-80 cursor-pointer"
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Scroll right"
          onClick={() => scrollByCard(1)}
          className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold hover:opacity-80 cursor-pointer"
        >
          →
        </button>
      </div>
      <div
        ref={trackRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") scrollByCard(1);
          if (e.key === "ArrowLeft") scrollByCard(-1);
        }}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 focus:outline-none"
      >
        {safeItems.map((it, idx) => (
          <article
            key={idx}
            className="snap-start shrink-0 w-[290px] sm:w-[340px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
          >
            {it.imageUrl && (
              <div className="aspect-[16/10] overflow-hidden bg-black/10">
                <img src={it.imageUrl} alt={it.title} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
              </div>
            )}
            <div className="p-4 space-y-1.5">
              {it.tag && (
                <span className="text-[10px] font-mono uppercase tracking-widest opacity-60">
                  {it.tag}
                </span>
              )}
              <h3 className="text-base font-semibold">{safeNode(it.title)}</h3>
              {it.subtitle && <p className="text-xs opacity-75 leading-relaxed">{safeNode(it.subtitle)}</p>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function Choreographed3DStage({
  shape = "cake",
  color = "#e7d3b8",
  accentColor = "#b45309",
  steps = [
    { label: "Assembled", exploded: 0, rotY: 0.4 },
    { label: "Layer Split", exploded: 0.55, rotY: 1.8 },
    { label: "Full Exploded", exploded: 1, rotY: 3.1 },
  ],
  height = 380,
  className = "",
}: {
  shape?: "cake" | "watch" | "icosahedron" | "prism" | "submersible";
  color?: string;
  accentColor?: string;
  steps?: { label: string; exploded: number; rotY: number }[];
  height?: number | string;
  className?: string;
}) {
  const numericHeight = typeof height === "number" ? height : parseInt(String(height), 10) || 380;
  const [stepIdx, setStepIdx] = useState(0);
  const safeSteps = Array.isArray(steps) && steps.length > 0 ? steps : [{ label: "View", exploded: 0, rotY: 0.4 }];
  const activeStep = safeSteps[Math.min(stepIdx, safeSteps.length - 1)];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ exploded: activeStep.exploded, rotY: activeStep.rotY });
  targetRef.current = { exploded: activeStep.exploded, rotY: activeStep.rotY };

  useEffect(() => {
    if (shape !== "cake") return;
    const el = mountRef.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;

    try {
      const w = el.clientWidth || 460;
      const h = numericHeight;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
      camera.position.set(0, 1.4, 5.2);
      camera.lookAt(0, 0.1, 0);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setSize(w, h);
      el.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
      keyLight.position.set(4, 6, 4);
      scene.add(keyLight);

      const group = new THREE.Group();
      scene.add(group);

      const spongeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });
      const glazeMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.25, metalness: 0.15 });
      const creamMat = new THREE.MeshStandardMaterial({ color: "#fffaf2", roughness: 0.4, metalness: 0.05 });

      const baseGeo = new THREE.CylinderGeometry(1.35, 1.4, 0.55, 48);
      const fillGeo = new THREE.CylinderGeometry(1.28, 1.28, 0.22, 48);
      const topGeo = new THREE.CylinderGeometry(1.05, 1.12, 0.5, 48);
      const glazeGeo = new THREE.TorusGeometry(0.98, 0.12, 16, 48);
      glazeGeo.rotateX(Math.PI / 2);

      const base = new THREE.Mesh(baseGeo, spongeMat);
      const fill = new THREE.Mesh(fillGeo, creamMat);
      const top = new THREE.Mesh(topGeo, spongeMat);
      const crown = new THREE.Mesh(glazeGeo, glazeMat);

      group.add(base, fill, top, crown);

      let curEx = 0;
      let curRot = 0.4;
      const animate = () => {
        curEx += (targetRef.current.exploded - curEx) * 0.08;
        curRot += (targetRef.current.rotY - curRot) * 0.06;
        group.rotation.y = curRot;
        base.position.y = -0.45 - curEx * 0.55;
        fill.position.y = -0.05 - curEx * 0.1;
        top.position.y = 0.38 + curEx * 0.45;
        crown.position.y = 0.68 + curEx * 0.9;
        renderer?.render(scene, camera);
        raf = requestAnimationFrame(animate);
      };
      raf = requestAnimationFrame(animate);

      const onResize = () => {
        if (!el || !renderer) return;
        const nw = el.clientWidth || 460;
        camera.aspect = nw / h;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, h);
      };
      window.addEventListener("resize", onResize);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        baseGeo.dispose();
        fillGeo.dispose();
        topGeo.dispose();
        glazeGeo.dispose();
        spongeMat.dispose();
        glazeMat.dispose();
        creamMat.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === el) el.removeChild(renderer.domElement);
      };
    } catch {
      return undefined;
    }
  }, [shape, color, accentColor, height]);

  return (
    <div className={cn("w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono uppercase tracking-wider opacity-70">
          3D Keyframe Choreography
        </span>
        <div className="flex flex-wrap gap-1.5">
          {safeSteps.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStepIdx(i)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer border",
                stepIdx === i
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                  : "border-[var(--border)] opacity-75 hover:opacity-100"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {shape === "cake" ? (
        <div ref={mountRef} style={{ height: numericHeight }} className="w-full" />
      ) : (
        <ThreeShowcaseCanvas shape={shape} color={color} exploded={activeStep.exploded} height={numericHeight} />
      )}
    </div>
  );
}
`;

const UI_BLOCKS = `import React, { useState, useEffect } from "react";
import { Check, ChevronDown, Star, Terminal } from "lucide-react";
import {
  Badge,
  Button,
  GlowingBorderCard,
  ShimmerButton,
  SpotlightCard,
  Card,
  cn,
  safeNode,
} from "./ui-core";
import { Floating3DCard } from "./ui-3d";

export function BentoGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-3 gap-4", className)}>
      {children}
    </div>
  );
}

export function BentoCard({
  title,
  description,
  icon,
  badge,
  span = 1,
  onClick,
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string;
  span?: 1 | 2 | 3;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  const spanClass = span === 3 ? "md:col-span-3" : span === 2 ? "md:col-span-2" : "";
  return (
    <SpotlightCard onClick={onClick} className={spanClass}>
      <div className="flex items-start justify-between gap-3">
        {icon && (
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            {renderIconNode(icon)}
          </div>
        )}
        {badge && <Badge variant="indigo">{badge}</Badge>}
      </div>
      <h3 className="mt-3 font-semibold text-[var(--text)] text-base">{title}</h3>
      {description && <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">{description}</p>}
      {children && <div className="mt-4">{children}</div>}
    </SpotlightCard>
  );
}

export function NumberTicker({
  value,
  prefix = "",
  suffix = "",
  durationMs = 1400,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setHasStarted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasStarted) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / Math.max(200, durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasStarted, value, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export function Marquee({
  items,
  children,
  className = "",
  speedSeconds = 28,
  pauseOnHover = true,
}: {
  items?: React.ReactNode[];
  children?: React.ReactNode;
  className?: string;
  speedSeconds?: number;
  pauseOnHover?: boolean;
}) {
  const list = Array.isArray(items) ? items : [];
  const trackItems =
    list.length > 0
      ? list.map((item, i) => (
          <div
            key={i}
            className="text-xs font-medium text-[var(--muted)] shrink-0 px-6"
          >
            {safeNode(item)}
          </div>
        ))
      : children;

  return (
    <div
      className={cn(
        "relative overflow-hidden py-4 border-y border-[var(--border)]",
        pauseOnHover ? "orriv-marquee-pause" : "",
        className
      )}
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
      }}
    >
      <style>{"@keyframes orrivMarquee { 0% { transform: translate3d(0, 0, 0); } 100% { transform: translate3d(-50%, 0, 0); } } .orriv-marquee-pause:hover .orriv-marquee-track { animation-play-state: paused !important; } @media (prefers-reduced-motion: reduce) { .orriv-marquee-track { animation: none !important; } }"}</style>
      <div
        className="orriv-marquee-track flex w-max items-center"
        style={{
          animation: "orrivMarquee " + speedSeconds + "s linear infinite",
        }}
      >
        <div className="flex items-center shrink-0">{trackItems}</div>
        <div className="flex items-center shrink-0" aria-hidden="true">
          {trackItems}
        </div>
      </div>
    </div>
  );
}

export function InteractiveIndexRows({
  rows = [],
  className = "",
}: {
  rows: {
    id?: string;
    number?: string;
    icon?: React.ReactNode;
    title: string;
    description?: string;
    ctaLabel?: string;
    href?: string;
    onClick?: () => void;
  }[];
  className?: string;
}) {
  const list = Array.isArray(rows) ? rows : [];
  return (
    <div
      className={cn(
        "divide-y divide-[var(--border)] border-y border-[var(--border)]",
        className
      )}
    >
      {list.map((row, idx) => {
        const inner = (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-center py-7 px-4 md:px-6">
            <div className="md:col-span-5 flex items-center gap-4 min-w-0">
              {row.number ? (
                <span className="text-xs font-mono tracking-widest text-[var(--muted)] shrink-0">
                  {row.number}
                </span>
              ) : null}
              {row.icon ? (
                <span className="text-[var(--muted)] group-hover:text-[var(--accent)] transition-colors duration-300 shrink-0">
                  {safeNode(row.icon)}
                </span>
              ) : null}
              <h3 className="text-xl md:text-2xl font-medium tracking-tight text-[var(--text)] transition-all duration-300 group-hover:italic group-hover:text-[var(--accent)] group-hover:translate-x-2 truncate">
                {row.title}
              </h3>
            </div>
            <div className="md:col-span-5">
              {row.description ? (
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  {row.description}
                </p>
              ) : null}
            </div>
            <div className="md:col-span-2 flex md:justify-end">
              {row.ctaLabel ? (
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--text)] group-hover:text-[var(--accent)] transition-colors duration-300">
                  <span>{safeNode(row.ctaLabel)}</span>
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1.5">
                    →
                  </span>
                </span>
              ) : (
                <span className="inline-block text-sm text-[var(--muted)] group-hover:text-[var(--accent)] transition-transform duration-300 group-hover:translate-x-1.5">
                  →
                </span>
              )}
            </div>
          </div>
        );

        const baseClass =
          "group block w-full text-left transition-colors duration-300 hover:bg-[var(--surface)]";

        if (row.href) {
          return (
            <a key={row.id || idx} href={row.href} className={baseClass}>
              {inner}
            </a>
          );
        }
        if (row.onClick) {
          return (
            <button
              key={row.id || idx}
              type="button"
              onClick={row.onClick}
              className={baseClass}
            >
              {inner}
            </button>
          );
        }
        return (
          <div key={row.id || idx} className={baseClass}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export function EditorialSplitHero({
  eyebrow,
  headlineLead,
  headlineItalic,
  headlineEnd,
  subtitle,
  primaryAction,
  secondaryAction,
  imageUrl,
  imageAlt = "Editorial showcase",
  calloutTitle = "Progress, by design.",
  onCalloutClick,
  className = "",
}: {
  eyebrow?: string;
  headlineLead: string;
  headlineItalic?: string;
  headlineEnd?: string;
  subtitle?: string;
  primaryAction?: { label: string; onClick?: () => void };
  secondaryAction?: { label: string; onClick?: () => void };
  imageUrl: string;
  imageAlt?: string;
  calloutTitle?: string;
  onCalloutClick?: () => void;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative py-16 md:py-24 px-5 md:px-10 max-w-7xl mx-auto",
        className
      )}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        <div className="lg:col-span-6 min-w-0">
          {eyebrow ? (
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span>{eyebrow}</span>
            </div>
          ) : null}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.06] text-[var(--text)]">
            {headlineLead}{" "}
            {headlineItalic ? (
              <span
                className="italic font-normal text-[var(--accent)]"
                style={{ fontFamily: "'Playfair Display', 'Cormorant Garamond', Georgia, serif" }}
              >
                {headlineItalic}
              </span>
            ) : null}{" "}
            {headlineEnd || ""}
          </h1>
          {subtitle ? (
            <p className="mt-6 text-base md:text-lg text-[var(--muted)] max-w-xl leading-relaxed">
              {subtitle}
            </p>
          ) : null}
          {(primaryAction || secondaryAction) ? (
            <div className="mt-9 flex flex-wrap items-center gap-4">
              {primaryAction ? (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  className="inline-flex items-center gap-3 px-6 py-3.5 text-xs font-semibold uppercase tracking-widest bg-[var(--primary)] text-[var(--primary-fg)] hover:opacity-90 transition-opacity"
                >
                  <span>{primaryAction.label}</span>
                  <span>↗</span>
                </button>
              ) : null}
              {secondaryAction ? (
                <button
                  type="button"
                  onClick={secondaryAction.onClick}
                  className="inline-flex items-center gap-3 px-6 py-3.5 text-xs font-semibold uppercase tracking-widest border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
                >
                  <span>{secondaryAction.label}</span>
                  <span>↗</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-6 relative min-w-0">
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -top-5 -right-3 text-lg font-mono text-[var(--accent)] select-none"
          >
            +
          </span>
          <div className="relative border border-[var(--border)] p-3 bg-[var(--surface)]">
            <div className="aspect-[4/4.3] w-full overflow-hidden bg-[var(--bg)]">
              <img
                src={imageUrl}
                alt={imageAlt}
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          </div>
          {calloutTitle ? (
            <button
              type="button"
              onClick={onCalloutClick}
              className="group relative sm:absolute sm:-bottom-6 sm:-left-6 mt-4 sm:mt-0 w-full sm:w-52 bg-[var(--bg)] border border-[var(--border)] p-5 text-left shadow-xl transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="flex justify-end mb-4 text-sm text-[var(--text)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                ↗
              </div>
              <p className="text-sm font-medium leading-snug text-[var(--text)]">
                {calloutTitle}
              </p>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function CaseStudyShowcase({
  items = [],
  className = "",
}: {
  items: {
    id?: string;
    category?: string;
    year?: string;
    title: string;
    summary: string;
    metricLabel?: string;
    metricValue?: string;
    imageUrl: string;
    ctaLabel?: string;
    onSelect?: () => void;
  }[];
  className?: string;
}) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className={cn("space-y-16 md:space-y-24", className)}>
      {list.map((item, idx) => {
        const reversed = idx % 2 === 1;
        return (
          <div
            key={item.id || idx}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
          >
            <div
              className={cn(
                "lg:col-span-7 overflow-hidden border border-[var(--border)] bg-[var(--surface)]",
                reversed ? "lg:order-2" : ""
              )}
            >
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            </div>
            <div
              className={cn(
                "lg:col-span-5 min-w-0",
                reversed ? "lg:order-1" : ""
              )}
            >
              {(item.category || item.year) ? (
                <div className="flex items-center gap-3 mb-4 text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--muted)]">
                  {item.category ? (
                    <span className="px-2.5 py-1 bg-[var(--surface)] border border-[var(--border)]">
                      {item.category}
                    </span>
                  ) : null}
                  {item.year ? <span>{item.year}</span> : null}
                </div>
              ) : null}
              <h3 className="text-2xl md:text-3xl font-semibold tracking-tight text-[var(--text)] leading-tight">
                {item.title}
              </h3>
              <p className="mt-4 text-sm md:text-base text-[var(--muted)] leading-relaxed">
                {item.summary}
              </p>
              {item.metricValue ? (
                <div className="mt-6 p-4 bg-[var(--surface)] border border-[var(--border)]">
                  {item.metricLabel ? (
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-1">
                      {item.metricLabel}
                    </div>
                  ) : null}
                  <div className="text-base md:text-lg font-semibold text-[var(--text)]">
                    {item.metricValue}
                  </div>
                </div>
              ) : null}
              {item.ctaLabel ? (
                <button
                  type="button"
                  onClick={item.onSelect}
                  className="group mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                >
                  <span>{safeNode(item.ctaLabel)}</span>
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1.5">
                    →
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function GlassNavbar({
  logo,
  links = [],
  actions,
}: {
  logo: React.ReactNode;
  links?: { label: string; onClick?: () => void }[];
  actions?: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <nav className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 text-[var(--text)] backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <div className="font-bold text-[var(--text)] flex items-center gap-2 min-w-0 truncate">{safeNode(logo)}</div>
        <div className="hidden md:flex items-center gap-6">
          {links.map((l, i) => (
            <button
              key={i}
              type="button"
              onClick={l.onClick}
              className="text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] transition cursor-pointer"
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {safeNode(actions)}
          {links.length > 0 && (
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface)] transition cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {mobileOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <path d="M3 12h18M3 6h18M3 18h18" />
                )}
              </svg>
            </button>
          )}
        </div>
      </div>
      {mobileOpen && links.length > 0 && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3 flex flex-col gap-2">
          {links.map((l, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                l.onClick?.();
              }}
              className="text-left py-2 px-2 rounded-lg text-sm font-medium text-[var(--text)] hover:bg-[var(--surface)] transition cursor-pointer"
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}

export function HeroSplit({
  badge,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  rightSlot,
}: {
  badge?: string;
  title: React.ReactNode;
  subtitle: string;
  primaryCta?: React.ReactNode;
  secondaryCta?: React.ReactNode;
  rightSlot?: React.ReactNode;
}) {
  return (
    <section className="max-w-6xl mx-auto px-4 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      <div className="lg:col-span-7 space-y-5">
        {badge && <Badge variant="indigo">{safeNode(badge)}</Badge>}
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text)] leading-[1.1]">
          {safeNode(title)}
        </h1>
        <p className="text-sm sm:text-base text-[var(--muted)] max-w-xl leading-relaxed">
          {safeNode(subtitle)}
        </p>
        {(primaryCta || secondaryCta) && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {safeNode(primaryCta)}
            {safeNode(secondaryCta)}
          </div>
        )}
      </div>
      {rightSlot && <div className="lg:col-span-5">{safeNode(rightSlot)}</div>}
    </section>
  );
}

export function HeroCentered({
  badge,
  title,
  subtitle,
  actions,
}: {
  badge?: string;
  title: React.ReactNode;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <section className="max-w-4xl mx-auto px-4 py-16 text-center space-y-5">
      {badge && <Badge variant="indigo">{badge}</Badge>}
      <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-[var(--text)] leading-[1.08]">
        {title}
      </h1>
      <p className="text-sm sm:text-base text-[var(--muted)] max-w-2xl mx-auto leading-relaxed">
        {subtitle}
      </p>
      {actions && <div className="flex justify-center gap-3 pt-2">{safeNode(actions)}</div>}
    </section>
  );
}

export function PricingCard({
  name,
  price,
  period = "/mo",
  description,
  features,
  highlighted = false,
  ctaLabel = "Get Started",
  onSelect,
}: {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  ctaLabel?: string;
  onSelect?: () => void;
}) {
  const inner = (
    <div className="flex flex-col h-full justify-between space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[var(--text)]">{name}</h3>
          {highlighted && <Badge variant="indigo">Popular</Badge>}
        </div>
        <p className="text-xs text-[var(--muted)] mt-1">{description}</p>
        <div className="mt-4 flex items-baseline gap-1">
          <span className="text-3xl font-bold text-[var(--text)] tabular-nums">{price}</span>
          <span className="text-xs text-[var(--muted)]">{period}</span>
        </div>
        <ul className="mt-5 space-y-2.5">
          {features.map((f, idx) => (
            <li key={idx} className="flex items-center gap-2 text-xs opacity-85">
              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              {safeNode(f)}
            </li>
          ))}
        </ul>
      </div>
      {highlighted ? (
        <ShimmerButton onClick={onSelect} className="w-full">{safeNode(ctaLabel)}</ShimmerButton>
      ) : (
        <Button variant="secondary" onClick={onSelect} className="w-full">{safeNode(ctaLabel)}</Button>
      )}
    </div>
  );
  return highlighted ? <GlowingBorderCard>{inner}</GlowingBorderCard> : <Card className="p-5">{inner}</Card>;
}

export function TestimonialCard({
  quote,
  author,
  role,
}: {
  quote: string;
  author: string;
  role: string;
}) {
  return (
    <SpotlightCard className="flex flex-col justify-between space-y-4">
      <div className="flex gap-1 text-amber-400">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="w-3.5 h-3.5 fill-current" />
        ))}
      </div>
      <p className="text-xs text-[var(--text)] opacity-85 leading-relaxed">"{quote}"</p>
      <div className="flex items-center gap-2.5 pt-2 border-t border-[var(--border)]">
        <div className="w-7 h-7 rounded-full bg-[var(--accent)]/20 border border-[var(--border)] flex items-center justify-center text-[11px] font-bold text-[var(--text)]">
          {author.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div className="text-xs font-semibold text-[var(--text)]">{author}</div>
          <div className="text-[11px] text-[var(--muted)]">{role}</div>
        </div>
      </div>
    </SpotlightCard>
  );
}

export function AccordionFAQ({ items }: { items: { q: string; a: string }[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="space-y-2.5">
      {(Array.isArray(items) ? items : []).map((item, idx) => (
        <div key={idx} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <button
            type="button"
            onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
            className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            {item.q}
            <ChevronDown className={cn("w-4 h-4 text-[var(--muted)] transition-transform", openIdx === idx && "rotate-180")} />
          </button>
          {openIdx === idx && <div className="px-4 pb-3 text-xs text-[var(--muted)] leading-relaxed">{item.a}</div>}
        </div>
      ))}
    </div>
  );
}

export function CTASection({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <GlowingBorderCard className="p-8 sm:p-10 text-center">
      <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">{title}</h2>
      <p className="text-xs sm:text-sm text-[var(--muted)] mt-2 max-w-lg mx-auto">{description}</p>
      <div className="mt-6 flex justify-center">{action}</div>
    </GlowingBorderCard>
  );
}

export function Footer({
  brand,
  tagline,
  columns = [],
}: {
  brand: React.ReactNode;
  tagline?: string;
  columns?: {
    title: string;
    links?: (string | { label: string; href?: string; onClick?: () => void })[];
    items?: (string | { label: string; href?: string; onClick?: () => void })[];
  }[];
}) {
  const safeCols = Array.isArray(columns) ? columns : [];
  return (
    <footer className="border-t border-white/10 py-10 px-4 mt-12">
      <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1 space-y-2">
          <div className="font-bold">{brand}</div>
          {tagline && <p className="text-xs opacity-65">{tagline}</p>}
        </div>
        {safeCols.map((col, i) => {
          const colLinks = Array.isArray(col?.links)
            ? col.links
            : Array.isArray(col?.items)
              ? col.items
              : [];
          return (
            <div key={i} className="space-y-2">
              <div className="text-xs font-semibold">{col?.title}</div>
              <ul className="space-y-1.5 text-xs opacity-70">
                {colLinks.map((l, j) => {
                  const label = typeof l === "string" ? l : l.label;
                  const onClick = typeof l === "string" ? undefined : l.onClick;
                  return (
                    <li key={j} onClick={onClick} className="hover:opacity-100 cursor-pointer">
                      {label}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </footer>
  );
}

export function TerminalWindow({
  title = "terminal",
  lines,
}: {
  title?: string;
  lines: (string | { text?: string; label?: string; type?: string })[];
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950 overflow-hidden font-mono text-xs">
      <div className="px-4 py-2 border-b border-white/10 bg-zinc-900 flex items-center gap-2 text-zinc-400">
        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
        <span>{title}</span>
      </div>
      <div className="p-4 space-y-1.5 text-zinc-300">
        {lines.map((l, i) => {
          const isObj = typeof l === "object" && l !== null;
          const prefix = isObj && l.type === "output" ? ">" : "$";
          return (
            <div key={i} className="flex gap-2">
              <span className={prefix === "$" ? "text-emerald-400" : "text-zinc-500"}>
                {prefix}
              </span>
              <span>{safeNode(l)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProductCard({
  title,
  price,
  category,
  badge,
  onAdd,
}: {
  title: string;
  price: string;
  category: string;
  badge?: string;
  onAdd?: () => void;
}) {
  return (
    <Floating3DCard className="p-4 flex flex-col justify-between space-y-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-zinc-500 uppercase">{category}</span>
          {badge && <Badge variant="indigo">{badge}</Badge>}
        </div>
        <h3 className="font-semibold text-sm text-zinc-100">{title}</h3>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
        <span className="font-bold text-base text-zinc-100 tabular-nums">{price}</span>
        {onAdd && <Button size="sm" onClick={onAdd}>Add to Cart</Button>}
      </div>
    </Floating3DCard>
  );
}

export function TelemetryHUD({
  title = "System Telemetry",
  metrics = [
    { label: "Latency P99", value: "11.4 ms", delta: "-18%", status: "nominal" as const },
    { label: "Throughput", value: "142k/s", delta: "+24%", status: "nominal" as const },
    { label: "Uptime SLA", value: "99.99%", delta: "30d", status: "nominal" as const },
    { label: "Active Nodes", value: "64", delta: "Global", status: "nominal" as const },
  ],
  className = "",
}: {
  title?: string;
  metrics?: { label: string; value: string; delta?: string; status?: "nominal" | "warn" | "critical" }[];
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4", className)}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">{title}</span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          LIVE STREAM
        </span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(Array.isArray(metrics) ? metrics : []).map((m, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 p-3.5 space-y-1.5"
          >
            <div className="text-[11px] font-mono text-[var(--muted)] uppercase">{m.label}</div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-[var(--text)]">{m.value}</div>
            {m.delta && (
              <div className={cn("text-[11px] font-mono", m.status === "warn" ? "text-amber-400" : "text-[var(--accent)]")}>
                {m.delta}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TerminalCommandDeck({
  title = "Quickstart SDK",
  tabs = [
    { label: "CLI", command: "npx @orriv/sdk init --prod" },
    { label: "TypeScript", command: "import { createClient } from '@orriv/sdk';\\nconst client = createClient({ region: 'global' });" },
    { label: "cURL", command: "curl -X POST https://api.example.com/v1/infer -H 'Authorization: Bearer $KEY'" },
  ],
  className = "",
}: {
  title?: string;
  tabs?: { label: string; command: string }[];
  className?: string;
}) {
  const safeTabs = Array.isArray(tabs) && tabs.length > 0 ? tabs : [{ label: "CLI", command: "npm install" }];
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = safeTabs[Math.min(active, safeTabs.length - 1)];

  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-zinc-950 text-zinc-100 overflow-hidden", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/70">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span className="text-xs font-mono text-zinc-300">{title}</span>
        </div>
        <div className="flex items-center gap-1">
          {safeTabs.map((t, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setActive(i);
                setCopied(false);
              }}
              className={cn(
                "px-2.5 py-1 rounded-md text-[11px] font-mono transition cursor-pointer",
                active === i ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(current.command).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="ml-2 px-2.5 py-1 rounded-md text-[11px] font-mono border border-zinc-700 hover:bg-zinc-800 transition cursor-pointer"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <pre className="p-4 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed whitespace-pre-wrap">
        {current.command}
      </pre>
    </div>
  );
}

export function SystemArchitectureFlow({
  title = "Inference & Data Pipeline",
  nodes = [
    { id: "ingest", label: "Edge Ingest", metric: "0.4 ms", detail: "Zero-copy WebSocket & gRPC stream validation" },
    { id: "route", label: "Policy Router", metric: "1.1 ms", detail: "Deterministic model & region routing" },
    { id: "compute", label: "GPU Mesh", metric: "8.2 ms", detail: "Quantized tensor execution across isolated nodes" },
    { id: "audit", label: "Telemetry Sink", metric: "0.9 ms", detail: "Real-time trace export & anomaly scoring" },
  ],
  className = "",
}: {
  title?: string;
  nodes?: { id: string; label: string; metric: string; detail: string }[];
  className?: string;
}) {
  const safeNodes = Array.isArray(nodes) && nodes.length > 0 ? nodes : [];
  const [selected, setSelected] = useState(0);
  const current = safeNodes[Math.min(selected, Math.max(0, safeNodes.length - 1))];

  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4", className)}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">{title}</span>
        <span className="text-[11px] font-mono text-[var(--accent)]">Click stage to inspect</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {safeNodes.map((n, i) => (
          <button
            key={n.id || i}
            type="button"
            onClick={() => setSelected(i)}
            className={cn(
              "text-left rounded-xl border p-3.5 transition cursor-pointer",
              selected === i
                ? "border-[var(--primary)] bg-[var(--primary)]/10"
                : "border-[var(--border)] bg-[var(--bg)]/50 hover:border-[var(--muted)]"
            )}
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
              <span>0{i + 1}</span>
              <span className="text-[var(--accent)]">{n.metric}</span>
            </div>
            <div className="mt-1.5 font-semibold text-sm text-[var(--text)]">{n.label}</div>
          </button>
        ))}
      </div>
      {current && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 px-4 py-3 text-xs text-[var(--muted)] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-[var(--text)]">{current.label}:</strong> {current.detail}
          </span>
          <span className="font-mono text-[var(--accent)]">{current.metric}</span>
        </div>
      )}
    </div>
  );
}

export function InteractiveSpecComparator({
  title = "Architecture Comparison",
  tiers = [
    { name: "Core Edge", latency: 92, throughput: 78, efficiency: 88, price: "$49/mo" },
    { name: "Cluster Pro", latency: 98, throughput: 95, efficiency: 94, price: "$249/mo" },
  ],
  className = "",
}: {
  title?: string;
  tiers?: { name: string; latency: number; throughput: number; efficiency: number; price: string }[];
  className?: string;
}) {
  const safeTiers = Array.isArray(tiers) ? tiers : [];
  const [selected, setSelected] = useState(0);
  const current = safeTiers[Math.min(selected, Math.max(0, safeTiers.length - 1))];

  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--text)]">{title}</span>
        <div className="flex flex-wrap gap-1.5">
          {safeTiers.map((t, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(i)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer border",
                selected === i
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                  : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>
      {current && (
        <div className="space-y-3">
          {[
            { label: "Latency Score", val: current.latency },
            { label: "Throughput Index", val: current.throughput },
            { label: "Energy Efficiency", val: current.efficiency },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--muted)]">{row.label}</span>
                <span className="font-mono text-[var(--text)] tabular-nums">{row.val}%</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                  style={{ width: Math.max(0, Math.min(100, row.val)) + "%" }}
                />
              </div>
            </div>
          ))}
          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--muted)]">Deployment Tier</span>
            <span className="font-mono font-semibold text-[var(--text)]">{current.price}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function AriaDialogModal({
  triggerLabel = "Open Details",
  title = "System Configuration",
  description,
  children,
  className = "",
}: {
  triggerLabel?: string;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <RAC.DialogTrigger>
      <RAC.Button
        className={cn(
          "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium bg-[var(--primary)] text-[var(--primary-fg)] hover:opacity-90 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
          className
        )}
      >
        {triggerLabel}
      </RAC.Button>
      <RAC.ModalOverlay
        isDismissable
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <RAC.Modal className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-6 shadow-2xl outline-none">
          <RAC.Dialog className="outline-none space-y-4">
            {({ close }: { close: () => void }) => (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <RAC.Heading slot="title" className="text-lg font-semibold">
                      {title}
                    </RAC.Heading>
                    {description && (
                      <p className="text-xs text-[var(--muted)]">{description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Close modal"
                    className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div>{children}</div>
              </>
            )}
          </RAC.Dialog>
        </RAC.Modal>
      </RAC.ModalOverlay>
    </RAC.DialogTrigger>
  );
}

export function AriaSelect({
  label = "Select Option",
  options = [
    { id: "prod", label: "Production Cluster" },
    { id: "staging", label: "Staging Environment" },
  ],
  value,
  onChange,
  className = "",
}: {
  label?: string;
  options?: { id: string; label: string }[];
  value?: string;
  onChange?: (val: string) => void;
  className?: string;
}) {
  const safeOpts = Array.isArray(options) ? options : [];
  return (
    <RAC.Select
      selectedKey={value}
      onSelectionChange={(key: React.Key | null) => {
        if (key != null && onChange) onChange(String(key));
      }}
      className={cn("flex flex-col gap-1.5 w-full", className)}
    >
      <RAC.Label className="text-xs font-medium text-[var(--muted)]">{label}</RAC.Label>
      <RAC.Button className="flex items-center justify-between gap-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
        <RAC.SelectValue />
        <ChevronDown className="w-4 h-4 opacity-60" />
      </RAC.Button>
      <RAC.Popover className="z-50 w-[var(--trigger-width)] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-1 shadow-xl">
        <RAC.ListBox className="outline-none space-y-0.5">
          {safeOpts.map((opt) => (
            <RAC.ListBoxItem
              key={opt.id}
              id={opt.id}
              textValue={opt.label}
              className="px-3 py-2 rounded-lg text-sm cursor-pointer outline-none data-[focused]:bg-[var(--primary)]/15 data-[selected]:font-semibold"
            >
              {opt.label}
            </RAC.ListBoxItem>
          ))}
        </RAC.ListBox>
      </RAC.Popover>
    </RAC.Select>
  );
}

export function AriaTabs({
  items = [
    { id: "overview", label: "Overview", content: "System metrics and cluster topology." },
    { id: "logs", label: "Audit Logs", content: "Real-time immutable event stream." },
  ],
  className = "",
}: {
  items?: { id: string; label: string; content: React.ReactNode }[];
  className?: string;
}) {
  const safeItems = Array.isArray(items) ? items : [];
  return (
    <RAC.Tabs className={cn("w-full space-y-3", className)}>
      <RAC.TabList className="inline-flex flex-wrap gap-1 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        {safeItems.map((item) => (
          <RAC.Tab
            key={item.id}
            id={item.id}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[var(--muted)] cursor-pointer outline-none transition data-[selected]:bg-[var(--primary)] data-[selected]:text-[var(--primary-fg)]"
          >
            {item.label}
          </RAC.Tab>
        ))}
      </RAC.TabList>
      {safeItems.map((item) => (
        <RAC.TabPanel
          key={item.id}
          id={item.id}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--text)] outline-none"
        >
          {item.content}
        </RAC.TabPanel>
      ))}
    </RAC.Tabs>
  );
}

export function ActivityGauge({
  value = 84,
  label = "System Health",
  sublabel = "Optimal throughput",
  size = 128,
  className = "",
}: {
  value?: number;
  label?: string;
  sublabel?: string;
  size?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-center gap-4", className)}>
      <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <span className="absolute font-mono text-lg font-bold tabular-nums text-[var(--text)]">{clamped}%</span>
      </div>
      <div className="space-y-1 min-w-0">
        <div className="text-sm font-semibold text-[var(--text)]">{label}</div>
        <div className="text-xs text-[var(--muted)]">{sublabel}</div>
      </div>
    </div>
  );
}

export function MetricSparklineCard({
  label = "Requests / sec",
  value = "48,920",
  delta = "+14.2%",
  points = [24, 31, 28, 42, 39, 54, 62, 58, 76],
  className = "",
}: {
  label?: string;
  value?: string;
  delta?: string;
  points?: number[];
  className?: string;
}) {
  const pts = Array.isArray(points) && points.length > 1 ? points : [20, 40, 35, 60];
  const min = Math.min(...pts);
  const max = Math.max(...pts) || 1;
  const poly = pts
    .map((v, i) => {
      const x = (i / (pts.length - 1)) * 120;
      const y = 36 - ((v - min) / (max - min || 1)) * 28;
      return x.toFixed(1) + "," + y.toFixed(1);
    })
    .join(" ");
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-end justify-between gap-3", className)}>
      <div className="space-y-1">
        <div className="text-xs text-[var(--muted)]">{label}</div>
        <div className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text)]">{value}</div>
        <span className="inline-block text-[11px] font-mono text-emerald-500">{delta}</span>
      </div>
      <svg viewBox="0 0 120 40" className="w-28 h-10 shrink-0 overflow-visible">
        <polyline
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={poly}
        />
      </svg>
    </div>
  );
}

export function CommandMenu({
  items = [
    { id: "deploy", label: "Deploy Production Cluster", shortcut: "⌘D", category: "Actions" },
    { id: "logs", label: "Inspect Live Telemetry", shortcut: "⌘L", category: "Observability" },
    { id: "keys", label: "Rotate API Credentials", shortcut: "⌘K", category: "Security" },
  ],
  onSelect,
  className = "",
}: {
  items?: { id: string; label: string; shortcut?: string; category?: string }[];
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const safeItems = Array.isArray(items) ? items : [];
  const filtered = safeItems.filter(
    (it) =>
      it.label.toLowerCase().includes(query.toLowerCase()) ||
      (it.category || "").toLowerCase().includes(query.toLowerCase())
  );
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-lg", className)}>
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[var(--border)]">
        <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a command or search..."
          className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] outline-none"
        />
      </div>
      <div className="p-1.5 max-h-60 overflow-y-auto space-y-0.5">
        {filtered.map((it) => (
          <button
            key={it.id}
            type="button"
            onClick={() => {
              setPicked(it.label);
              onSelect?.(it.id);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs hover:bg-[var(--primary)]/10 text-[var(--text)] transition cursor-pointer"
          >
            <span>{it.label}</span>
            <span className="font-mono text-[10px] text-[var(--muted)]">{it.shortcut || it.category}</span>
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="px-3 py-4 text-center text-xs text-[var(--muted)]">No matching commands</div>
        )}
      </div>
      {picked && (
        <div className="px-3.5 py-1.5 border-t border-[var(--border)] text-[11px] font-mono text-[var(--accent)]">
          Executed: {picked}
        </div>
      )}
    </div>
  );
}

export function FilterableDataTable({
  title = "Active Nodes",
  rows = [
    { name: "us-east-01", status: "Healthy", latency: "9 ms", load: "42%" },
    { name: "eu-central-02", status: "Healthy", latency: "14 ms", load: "61%" },
    { name: "ap-south-01", status: "Degraded", latency: "38 ms", load: "89%" },
  ],
  className = "",
}: {
  title?: string;
  rows?: { name: string; status: string; latency: string; load: string }[];
  className?: string;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const safeRows = Array.isArray(rows) ? rows : [];
  const statuses = ["All", ...Array.from(new Set(safeRows.map((r) => r.status)))];
  const visible = safeRows.filter((r) => {
    const okStatus = statusFilter === "All" || r.status === statusFilter;
    const okQuery = !search || r.name.toLowerCase().includes(search.toLowerCase());
    return okStatus && okQuery;
  });
  return (
    <div className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden", className)}>
      <div className="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--text)]">{title}</span>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter..."
            className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--text)] outline-none"
          />
          <div className="flex gap-1">
            {statuses.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border transition",
                  statusFilter === st
                    ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                    : "border-[var(--border)] text-[var(--muted)]"
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] text-[var(--muted)] uppercase font-mono text-[10px]">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Latency</th>
              <th className="px-4 py-2.5">Load</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {visible.map((r, i) => (
              <tr key={i} className="hover:bg-[var(--bg)]/40">
                <td className="px-4 py-2.5 font-mono font-medium text-[var(--text)]">{r.name}</td>
                <td className="px-4 py-2.5 text-[var(--accent)]">{r.status}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums text-[var(--muted)]">{r.latency}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums text-[var(--text)]">{r.load}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
`;

const UI_DATA = `import React from "react";
import { UploadCloud } from "lucide-react";
import { Badge, SpotlightCard, cn } from "./ui-core";

export function StatCard({
  label,
  value,
  trend,
  icon,
}: {
  label: string;
  value: string | number;
  trend?: string;
  icon?: React.ReactNode;
}) {
  return (
    <SpotlightCard className="p-4">
      <div className="flex items-center justify-between text-xs text-[var(--muted)]">
        <span>{label}</span>
        {icon && <span style={{ color: "var(--accent, #6366f1)" }}>{renderIconNode(icon)}</span>}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold tracking-tight tabular-nums text-[var(--text)]">{value}</span>
        {trend && <Badge variant="indigo">{trend}</Badge>}
      </div>
    </SpotlightCard>
  );
}

export function Sparkline({
  values,
  color = "#818cf8",
}: {
  values: number[];
  color?: string;
}) {
  if (!values.length) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 120;
      const y = 32 - ((v - min) / Math.max(1, max - min)) * 26;
      return \`\${x},\${y}\`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 120 36" className="w-28 h-8 overflow-visible">
      <polyline fill="none" stroke={color} strokeWidth="2" points={pts} />
    </svg>
  );
}

export function MetricRing({
  value,
  label,
  color,
}: {
  value: number;
  label?: string;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 30;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="inline-flex flex-col items-center gap-1.5 shrink-0">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <svg className="w-20 h-20 -rotate-90">
          <circle cx="40" cy="40" r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="6" fill="none" />
          <circle
            cx="40"
            cy="40"
            r={r}
            stroke={color || "var(--accent, #6366f1)"}
            strokeWidth="6"
            fill="none"
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-sm font-bold tabular-nums text-current">
          {clamped}%
        </span>
      </div>
      {label && <span className="text-[11px] opacity-70 whitespace-nowrap">{label}</span>}
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  color,
}: {
  value: number;
  label?: string;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex justify-between text-[11px] opacity-75">
          <span>{label}</span>
          <span className="tabular-nums font-medium">{clamped}%</span>
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: \`\${clamped}%\`,
            backgroundColor: color || "var(--accent, #6366f1)",
          }}
        />
      </div>
    </div>
  );
}

export function SidebarLayout({
  brand,
  navItems,
  activeId,
  onSelect,
  headerActions,
  children,
}: {
  brand: React.ReactNode;
  navItems: { id: string; label: string; icon?: React.ReactNode }[];
  activeId: string;
  onSelect: (id: string) => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-inherit text-inherit">
      <aside className="w-60 border-r border-white/10 bg-black/20 p-4 hidden md:flex flex-col gap-2 shrink-0">
        <div className="font-bold text-sm px-2 py-2 flex items-center gap-2">{brand}</div>
        <div className="space-y-1 mt-2">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                style={
                  isActive
                    ? {
                        borderColor: "var(--accent, #6366f1)",
                        color: "var(--accent, #a5b4fc)",
                      }
                    : undefined
                }
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer border",
                  isActive
                    ? "bg-white/10 font-semibold"
                    : "border-transparent opacity-70 hover:opacity-100 hover:bg-white/5"
                )}
              >
                {renderIconNode(item.icon)}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        {headerActions && (
          <header className="border-b border-white/10 px-6 py-3 flex items-center justify-end gap-2">
            {headerActions}
          </header>
        )}
        <main className="p-6 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

export function DataTable<T extends Record<string, unknown>>({
  columns = [],
  rows = [],
  onRowClick,
}: {
  columns?: { key: keyof T; label: string; render?: (row: T) => React.ReactNode }[];
  rows?: T[];
  onRowClick?: (row: T) => void;
}) {
  const safeColumns = Array.isArray(columns) ? columns : [];
  const safeRows = Array.isArray(rows) ? rows : [];
  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <table className="w-full text-left text-xs">
        <thead className="bg-black/10 text-[var(--muted)] uppercase text-[11px] border-b border-[var(--border)]">
          <tr>
            {safeColumns.map((c) => (
              <th key={String(c.key)} className="px-4 py-3 font-medium">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {safeRows.map((row, i) => (
            <tr
              key={i}
              onClick={() => onRowClick?.(row)}
              className={cn("hover:bg-black/5 transition", onRowClick && "cursor-pointer")}
            >
              {safeColumns.map((c) => (
                <td key={String(c.key)} className="px-4 py-3 text-[var(--text)]">
                  {c.render ? c.render(row) : String(row?.[c.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KanbanColumn({
  title,
  count,
  children,
}: {
  title: React.ReactNode;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-3 flex flex-col gap-2.5 min-h-[320px]">
      <div className="flex items-center justify-between px-1 gap-2">
        <span className="text-xs font-semibold truncate">{title}</span>
        {typeof count === "number" && <Badge>{count}</Badge>}
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

export function Timeline({
  items,
}: {
  items: { title: string; time: string; description?: string }[];
}) {
  return (
    <div className="space-y-4 border-l border-[var(--border)] pl-4 ml-2">
      {(Array.isArray(items) ? items : []).map((item, i) => (
        <div key={i} className="relative">
          <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[var(--primary)] ring-4 ring-[var(--surface)]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--text)]">{item.title}</span>
            <span className="text-[11px] text-[var(--muted)]">{item.time}</span>
          </div>
          {item.description && <p className="text-xs text-[var(--muted)] mt-0.5">{item.description}</p>}
        </div>
      ))}
    </div>
  );
}

export function FileDropzone({
  label = "Drop files here or click to browse",
  onSelect,
}: {
  label?: string;
  onSelect?: (file: File) => void;
}) {
  return (
    <label className="flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 hover:border-indigo-500/60 cursor-pointer transition">
      <UploadCloud className="w-6 h-6 text-indigo-400 mb-2" />
      <span className="text-xs text-zinc-300">{label}</span>
      <input
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelect?.(f);
        }}
      />
    </label>
  );
}

export function InteractiveWorkflowMockup({
  title = "Autonomous Pipeline",
  nodes = [
    { id: "n1", label: "Trigger Event", meta: "Webhook / Cron", status: "Ready" },
    { id: "n2", label: "AI Reasoning", meta: "Structured JSON", status: "Active" },
    { id: "n3", label: "Edge Action", meta: "Postgres + Alert", status: "Synced" },
  ],
}: {
  title?: string;
  nodes?: { id: string; label: string; meta: string; status: string }[];
}) {
  const [activeId, setActiveId] = useState(nodes[1]?.id || nodes[0]?.id || "n1");
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text)]">{title}</span>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[var(--border)] text-[var(--primary)]">
          LIVE GRAPH
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        {(Array.isArray(nodes) ? nodes : []).map((n, idx) => {
          const active = activeId === n.id;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => setActiveId(n.id)}
              className={cn(
                "text-left p-3.5 rounded-xl border transition cursor-pointer space-y-1",
                active
                  ? "border-[var(--primary)] bg-[var(--bg)] shadow-sm"
                  : "border-[var(--border)] bg-[var(--bg)]/60 hover:border-[var(--primary)]/50"
              )}
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-[var(--muted)]">
                <span>0{idx + 1}</span>
                <span className={active ? "text-[var(--primary)] font-semibold" : ""}>{n.status}</span>
              </div>
              <div className="text-xs font-semibold text-[var(--text)]">{n.label}</div>
              <div className="text-[11px] text-[var(--muted)]">{n.meta}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LiveApiPlayground({
  endpoint = "/v1/analyze",
  method = "POST",
  samplePayload = '{\\n  "model": "orriv-core",\\n  "stream": true\\n}',
  sampleResponse = '{\\n  "status": "ok",\\n  "latencyMs": 42,\\n  "score": 98.4\\n}',
}: {
  endpoint?: string;
  method?: string;
  samplePayload?: string;
  sampleResponse?: string;
}) {
  const [ran, setRan] = useState(false);
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2 bg-[var(--bg)]">
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-fg)] text-[10px] font-bold">
            {method}
          </span>
          <span className="text-[var(--text)] truncate">{endpoint}</span>
        </div>
        <button
          type="button"
          onClick={() => setRan(true)}
          className="px-3 py-1 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] text-[11px] font-semibold cursor-pointer hover:opacity-90 transition"
        >
          {ran ? "200 OK · Re-run" : "Run Request"}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] font-mono text-[11px]">
        <pre className="p-4 text-[var(--muted)] overflow-x-auto">{samplePayload}</pre>
        <pre className="p-4 text-[var(--text)] overflow-x-auto">
          {ran ? sampleResponse : "// Click 'Run Request' to inspect live response"}
        </pre>
      </div>
    </div>
  );
}

export function ProductFinishConfigurator({
  title = "Bespoke Edition",
  basePrice = 2400,
  finishes = [
    { name: "Smoked Oak", hex: "#5C4033", delta: 0 },
    { name: "Raw Travertine", hex: "#E5DEC9", delta: 350 },
    { name: "Brushed Bronze", hex: "#8C6D46", delta: 550 },
  ],
  sizes = ["Standard", "Atelier Large", "Custom Fit"],
  onConfirm,
}: {
  title?: string;
  basePrice?: number;
  finishes?: { name: string; hex: string; delta?: number }[];
  sizes?: string[];
  onConfirm?: (selection: { finish: string; size: string; total: number }) => void;
}) {
  const [finishIdx, setFinishIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const safeFinishes = Array.isArray(finishes) && finishes.length > 0 ? finishes : [{ name: "Signature", hex: "#24231F", delta: 0 }];
  const safeSizes = Array.isArray(sizes) && sizes.length > 0 ? sizes : ["Standard"];
  const activeFinish = safeFinishes[Math.min(finishIdx, safeFinishes.length - 1)];
  const total = basePrice + (activeFinish.delta || 0) + sizeIdx * 200;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">Configurator</div>
          <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>
        </div>
        <div className="text-lg font-bold font-mono text-[var(--text)]">
          {"$" + total.toLocaleString()}
        </div>
      </div>
      <div className="space-y-2">
        <div className="text-xs font-medium text-[var(--muted)]">
          Finish: <span className="text-[var(--text)] font-semibold">{activeFinish.name}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {safeFinishes.map((f, i) => (
            <button
              key={f.name}
              type="button"
              onClick={() => { setFinishIdx(i); setConfirmed(false); }}
              aria-label={"Select " + f.name}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition",
                finishIdx === i
                  ? "border-[var(--primary)] bg-[var(--bg)] text-[var(--text)] font-semibold"
                  : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: f.hex }} />
              <span>{f.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="text-xs font-medium text-[var(--muted)]">Edition / Size</div>
        <div className="flex flex-wrap gap-2">
          {safeSizes.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => { setSizeIdx(i); setConfirmed(false); }}
              className={cn(
                "px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition",
                sizeIdx === i
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)] font-semibold"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setConfirmed(true);
          onConfirm?.({ finish: activeFinish.name, size: safeSizes[sizeIdx], total });
        }}
        className="w-full py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
      >
        {confirmed ? ("Reserved · " + activeFinish.name + " (" + safeSizes[sizeIdx] + ")") : "Reserve Configuration"}
      </button>
    </div>
  );
}

export function ReservationSlotPicker({
  title = "Private Appointment",
  slots = ["09:30 AM", "11:30 AM", "02:00 PM", "04:30 PM"],
  onBook,
}: {
  title?: string;
  slots?: string[];
  onBook?: (booking: { name: string; date: string; slot: string }) => void;
}) {
  const safeSlots = Array.isArray(slots) && slots.length > 0 ? slots : ["10:00 AM", "02:00 PM"];
  const [slot, setSlot] = useState(safeSlots[0]);
  const [date, setDate] = useState("Tomorrow");
  const [name, setName] = useState("");
  const [booked, setBooked] = useState(false);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setBooked(true);
        onBook?.({ name: name.trim(), date, slot });
      }}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[var(--text)]">{title}</h3>
        <span className="text-[10px] font-mono text-[var(--muted)]">{date} · {slot}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["Today", "Tomorrow", "This Weekend"].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => { setDate(d); setBooked(false); }}
            className={cn(
              "py-1.5 rounded-lg border text-xs cursor-pointer transition",
              date === d
                ? "bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)] font-semibold"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
            )}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {safeSlots.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => { setSlot(s); setBooked(false); }}
            className={cn(
              "py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer transition",
              slot === s
                ? "border-[var(--primary)] bg-[var(--bg)] text-[var(--primary)] font-semibold"
                : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
            )}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setBooked(false); }}
          placeholder="Your full name"
          required
          className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
        >
          {booked ? "Confirmed ✓" : "Book Slot"}
        </button>
      </div>
    </form>
  );
}
`;

const UI_SINGLE_BUNDLE =
  UI_CORE +
  "\n" +
  UI_3D.replace(/^import .*from "\.\/ui-core";\n?/gm, "").replace(
    /^import React.*from "react";\n?/gm,
    ""
  ) +
  "\n" +
  UI_BLOCKS.replace(/^import[\s\S]*?from "\.\/ui-core";\n?/gm, "")
    .replace(/^import[\s\S]*?from "\.\/ui-3d";\n?/gm, "")
    .replace(/^import React.*from "react";\n?/gm, "")
    .replace(
      'import { Check, ChevronDown, Star, Terminal } from "lucide-react";',
      ""
    ) +
  "\n" +
  UI_DATA.replace(/^import[\s\S]*?from "\.\/ui-core";\n?/gm, "")
    .replace(/^import React.*from "react";\n?/gm, "")
    .replace('import { UploadCloud } from "lucide-react";', "");

const UI_HEADER_IMPORTS = `import React, { useState, useEffect, useRef } from "react";
import { Search, X, Check, ChevronDown, Star, Terminal, UploadCloud } from "lucide-react";
import * as THREE from "three";
import * as RAC from "react-aria-components";
`;

const CLEAN_BUNDLE =
  UI_HEADER_IMPORTS +
  UI_SINGLE_BUNDLE.replace(
    'import React, { useState } from "react";\nimport { Search, X } from "lucide-react";\n',
    ""
  );

export const UI_KIT_FILES: GeneratedFiles = {
  "/components/ui.tsx": CLEAN_BUNDLE,
};
