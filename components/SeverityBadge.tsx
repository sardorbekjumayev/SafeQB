import { Severity } from "@/types/security";
import { cn, getSeverityTheme } from "@/lib/utils";

export function SeverityBadge({ severity }: { severity: Severity }) {
  const theme = getSeverityTheme(severity);
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em]", theme.border, theme.bg, theme.text, severity === "Severe" && "animate-soft-pulse")}>
      {severity}
    </span>
  );
}
