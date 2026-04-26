"use client";

import { SeverityBadge } from "@/components/SeverityBadge";
import { useSocLiveData } from "@/components/SocShell";

export function TopStatusBar() {
  const { incidents, blockedIps, muted, toggleMute, currentTime, hasSevere, threatLevel, telemetryStatus } = useSocLiveData();

  return (
    <div data-soc-card="true" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-white/10 bg-white/5 px-5 py-4 backdrop-blur-xl">
      <div>
        <div className="text-xs uppercase tracking-[0.26em] text-cyan-200">SafeQB SOC Analytics Platform</div>
        <div className="mt-1 text-lg font-semibold text-white">
          {hasSevere ? "SafeQB SOC - Severe Incident Active" : telemetryStatus}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-slate-300">
          System Status: <span className="text-white">{hasSevere ? "Emergency Response Mode Enabled" : "Monitoring"}</span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-slate-300">
          Current Time: <span className="text-white">{currentTime}</span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-slate-300">
          Active Incidents: <span className="text-white">{incidents.length}</span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-slate-300">
          Blocked IPs: <span className="text-white">{blockedIps.length}</span>
        </div>
        <button onClick={toggleMute} className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-white">
          {muted ? "Unmute Siren" : "Mute Siren"}
        </button>
        <SeverityBadge severity={threatLevel} />
      </div>
    </div>
  );
}
