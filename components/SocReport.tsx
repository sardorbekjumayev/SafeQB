"use client";

import { useMemo } from "react";
import { DetectedIncident } from "@/types/security";
import { formatBytes, formatDateTime } from "@/lib/utils";

interface SocReportProps {
  incident?: DetectedIncident;
}

export function SocReport({ incident }: SocReportProps) {
  const reportText = useMemo(() => {
    if (!incident) return "";
    return `SafeQB SOC Report
Target: SQB Digital Bank Demo

Executive summary:
At ${new Date(incident.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}, attacker IP ${incident.attackerIp} initiated ${incident.attackType.toLowerCase()} activity. The incident lasted ${incident.duration}, generated ${incident.requestCount} requests, and reached ${incident.severity} severity with ${incident.confidenceScore}% confidence.

Technical analysis:
Affected endpoints: ${incident.affectedEndpoints.join(", ")}
Successful requests: ${incident.successfulRequests}
Failed requests: ${incident.failedRequests}
Total bytes transferred: ${formatBytes(incident.totalBytesTransferred)}
Estimated stolen bytes: ${formatBytes(incident.estimatedStolenBytes)}
Blocked IP status: ${incident.blocked ? "Blocked / Contained" : "Not blocked"}

Attack timeline:
${incident.timeline.map((phase) => `- ${phase.name}: ${formatDateTime(phase.startTime)} to ${formatDateTime(phase.endTime)} | ${phase.requestCount} requests | ${phase.result}`).join("\n")}

Recommended SOC actions:
${incident.recommendedActions.map((action) => `- ${action}`).join("\n")}

Actions taken:
${incident.blocked ? `- Blocked ${incident.attackerIp}` : "- Pending containment"}

Conclusion:
SafeQB recommends containment and further investigation of ${incident.attackerIp} based on the correlated evidence above.`;
  }, [incident]);

  if (!incident) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 p-8 text-center text-slate-400">
        SafeQB SOC is standing by. Waiting for SQB Digital Bank Demo telemetry.
      </div>
    );
  }

  return (
    <div data-soc-card="true" className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-glow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-slate-400">SafeQB SOC Report</div>
          <h2 className="mt-1 text-2xl font-semibold text-white">SQB Digital Bank Demo</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-sm text-white">
            Export PDF Report
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(reportText)}
            className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm text-white"
          >
            Copy report
          </button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl bg-slate-950/55 p-4 text-sm text-slate-300">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Attacker IP</div>
          <div className="mt-2 text-lg text-white">{incident.attackerIp}</div>
        </div>
        <div className="rounded-2xl bg-slate-950/55 p-4 text-sm text-slate-300">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Duration</div>
          <div className="mt-2 text-lg text-white">{incident.duration}</div>
        </div>
        <div className="rounded-2xl bg-slate-950/55 p-4 text-sm text-slate-300">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Estimated Stolen</div>
          <div className="mt-2 text-lg text-white">{formatBytes(incident.estimatedStolenBytes)}</div>
        </div>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-3xl border border-white/10 bg-slate-950/70 p-5 text-sm leading-7 text-slate-200">
        {reportText}
      </pre>
    </div>
  );
}
