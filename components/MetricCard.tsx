import { ReactNode } from "react";
import { Severity } from "@/types/security";
import { cn, getSeverityTheme } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  hint: string;
  icon?: ReactNode;
  severity?: Severity;
}

export function MetricCard({ label, value, hint, icon, severity = "Low" }: MetricCardProps) {
  const theme = getSeverityTheme(severity);
  return (
    <div
      data-soc-card="true"
      className={cn(
        "rounded-3xl border bg-white/5 p-5 backdrop-blur-xl",
        theme.border,
        theme.glow
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.24em] text-slate-400">{label}</div>
          <div className="mt-3 text-3xl font-semibold text-white">{value}</div>
          <div className="mt-2 text-sm text-slate-400">{hint}</div>
        </div>
        {icon ? <div className={cn("rounded-2xl bg-white/10 p-3", theme.text)}>{icon}</div> : null}
      </div>
    </div>
  );
}
