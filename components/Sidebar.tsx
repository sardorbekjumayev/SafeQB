"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/bank", label: "SQB Bank" },
  { href: "/simulator", label: "Attack Simulator" },
  { href: "/soc", label: "Overview" },
  { href: "/bank/admin", label: "Bank Admin" },
  { href: "/soc/live-events", label: "Live Events" },
  { href: "/soc/incident-details", label: "Incidents" },
  { href: "/soc/attack-chain", label: "Attack Chain" },
  { href: "/soc/report", label: "Reports" },
  { href: "/soc/log-analyzer", label: "AI Log Analyzer" }
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 h-screen w-full max-w-72 border-r border-white/10 bg-black/45 backdrop-blur-xl">
      <div className="border-b border-white/10 p-6">
        <div className="text-xs uppercase tracking-[0.35em] text-cyan-300">SafeQB SOC</div>
        <div className="mt-2 text-2xl font-semibold text-white">SOC Analytics Platform</div>
        <div className="mt-2 text-sm text-slate-400">Connected to SQB Digital Bank Demo</div>
      </div>
      <nav className="space-y-2 p-4">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "block rounded-2xl border px-4 py-3 text-sm transition",
                active
                  ? "border-cyan-300/40 bg-cyan-300/10 text-white shadow-glow"
                  : "border-transparent bg-white/5 text-slate-300 hover:border-white/10 hover:bg-white/10 hover:text-white"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
