import Link from "next/link";
import { DetectedIncident } from "@/types/security";
import { cn, formatBytes, formatDateTime, getSeverityTheme } from "@/lib/utils";
import { SeverityBadge } from "@/components/SeverityBadge";

export function IncidentCard({ incident }: { incident: DetectedIncident }) {
  const theme = getSeverityTheme(incident.severity);

  return (
    <div data-soc-card="true" className={cn("rounded-3xl border bg-white/5 p-5 backdrop-blur-xl", theme.border, theme.glow)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-slate-400">{incident.incidentId}</div>
          <h3 className="mt-2 text-2xl font-semibold text-white">{incident.attackType}</h3>
          <p className="mt-1 text-sm text-slate-400">
            {incident.attackerIp} | {formatDateTime(incident.startTime)} to {formatDateTime(incident.endTime)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {incident.blocked ? (
            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
              BLOCKED
            </span>
          ) : null}
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200">
            {incident.status}
          </span>
          <SeverityBadge severity={incident.severity} />
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <div className="rounded-2xl bg-slate-950/50 p-3">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Requests</div>
          <div className="mt-2 text-xl text-white">{incident.requestCount}</div>
        </div>
        <div className="rounded-2xl bg-slate-950/50 p-3">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Total Bytes</div>
          <div className="mt-2 text-xl text-white">{formatBytes(incident.totalBytesTransferred)}</div>
        </div>
        <div className="rounded-2xl bg-slate-950/50 p-3">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Estimated Stolen</div>
          <div className="mt-2 text-xl text-white">{formatBytes(incident.estimatedStolenBytes)}</div>
        </div>
        <div className="rounded-2xl bg-slate-950/50 p-3">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Confidence</div>
          <div className="mt-2 text-xl text-white">{incident.confidenceScore}%</div>
        </div>
      </div>
      <p className="mt-4 text-sm text-slate-300">{incident.whyDetected}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {incident.affectedEndpoints.map((endpoint) => (
          <span key={endpoint} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-cyan-100">
            {endpoint}
          </span>
        ))}
      </div>
      <div className="mt-5">
        <Link href={`/soc/incident-details?incidentId=${incident.incidentId}`} className="inline-flex rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm text-white">
          Open Incident Details
        </Link>
      </div>
    </div>
  );
}
