"use client";

import Link from "next/link";
import { DetectedIncident } from "@/types/security";
import { formatBytes, formatDateTime, getSeverityTheme } from "@/lib/utils";

interface AlertModalProps {
  incident: DetectedIncident | null;
  muted: boolean;
  onMute: () => void;
  onDismiss: () => void;
  onBlockIp: (incident: DetectedIncident) => Promise<void>;
}

export function AlertModal({ incident, muted, onMute, onDismiss, onBlockIp }: AlertModalProps) {
  if (!incident) return null;

  const theme = getSeverityTheme(incident.severity);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm">
      <div className={`alert-shake ${incident.severity === "Severe" ? "severe-pulse" : ""} w-full max-w-3xl rounded-[2rem] border ${theme.border} ${theme.bg} p-6 ${theme.glow}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className={`text-xs uppercase tracking-[0.3em] ${theme.text}`}>Live Website Alert</div>
            <h2 className="mt-2 text-2xl font-semibold text-white">SafeQB Alert: Attack Detected</h2>
          </div>
          <button onClick={onDismiss} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white">
            Dismiss
          </button>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Attack type: <span className="text-white">{incident.attackType}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Attacker IP: <span className="text-white">{incident.attackerIp}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Risk level: <span className="text-white">{incident.severity}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Start time: <span className="text-white">{formatDateTime(incident.startTime)}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">End time: <span className="text-white">{formatDateTime(incident.endTime)}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Duration: <span className="text-white">{incident.duration}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Request count: <span className="text-white">{incident.requestCount}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Estimated stolen bytes: <span className="text-white">{formatBytes(incident.estimatedStolenBytes)}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Payloads: <span className="text-white">{incident.payloads?.length ? incident.payloads.join(", ") : "None"}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Target endpoint: <span className="text-white">{incident.affectedEndpoints[0] ?? "Unknown"}</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">Confidence: <span className="text-white">{incident.confidenceScore}%</span></div>
          <div className="rounded-2xl bg-black/25 p-4 text-sm text-slate-200">First action: <span className="text-white">{incident.recommendedActions[0] ?? "Review incident"}</span></div>
        </div>
        <div className="mt-4 rounded-2xl bg-black/25 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Handling process</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {incident.recommendedActions.map((action) => <span key={action} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white">{action}</span>)}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/soc/incident-details?incidentId=${incident.incidentId}`} onClick={onDismiss} className="rounded-2xl border border-red-400/30 bg-red-500/15 px-5 py-3 text-sm text-white">
            View Timeline
          </Link>
          <Link href="/soc/report" onClick={onDismiss} className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-5 py-3 text-sm text-white">
            Export PDF Report
          </Link>
          <button onClick={() => onBlockIp(incident).then(onDismiss)} className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-5 py-3 text-sm text-white">
            Block IP
          </button>
          <button onClick={onMute} className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 text-sm text-white">
            {muted ? "Siren Muted" : "Mute Siren"}
          </button>
          <button onClick={onDismiss} className="rounded-2xl border border-white/10 bg-black/25 px-5 py-3 text-sm text-white">
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
