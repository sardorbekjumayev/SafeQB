"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { SeverityBadge } from "@/components/SeverityBadge";
import { useSocLiveData } from "@/components/SocShell";
import { formatBytes, formatDateTime } from "@/lib/utils";

function IncidentDetailsContent() {
  const { incidents, blockIp } = useSocLiveData();
  const searchParams = useSearchParams();
  const incidentId = searchParams.get("incidentId");

  const incident = useMemo(() => {
    if (incidentId) return incidents.find((item) => item.incidentId === incidentId) ?? incidents[0];
    return incidents[0];
  }, [incidents, incidentId]);

  return (
    <main className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Incidents</div>
        <h1 className="mt-2 text-4xl font-semibold text-white">Detection reasoning and response guidance</h1>
      </div>
      {!incident ? (
        <div className="rounded-[2rem] border border-dashed border-white/10 p-10 text-center text-slate-400">
          SafeQB SOC is standing by. Waiting for live telemetry or uploaded log file.
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <section data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-[0.22em] text-slate-400">{incident.incidentId}</div>
                <h2 className="mt-2 text-3xl font-semibold text-white">{incident.attackType}</h2>
              </div>
              <div className="flex items-center gap-2">
                {incident.blocked ? (
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
                    BLOCKED
                  </span>
                ) : null}
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-100">
                  {incident.status}
                </span>
                <SeverityBadge severity={incident.severity} />
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                ["Attacker IP", incident.attackerIp],
                ["Start time", formatDateTime(incident.startTime)],
                ["End time", formatDateTime(incident.endTime)],
                ["Duration", incident.duration],
                ["Request count", String(incident.requestCount)],
                ["Successful requests", String(incident.successfulRequests)],
                ["Failed requests", String(incident.failedRequests)],
                ["Total bytes", formatBytes(incident.totalBytesTransferred)],
                ["Estimated stolen bytes", formatBytes(incident.estimatedStolenBytes)],
                ["Confidence", `${incident.confidenceScore}%`]
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-slate-950/55 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
                  <div className="mt-2 text-sm text-white">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Affected endpoints</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {incident.affectedEndpoints.map((endpoint) => (
                  <span key={endpoint} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-cyan-100">
                    {endpoint}
                  </span>
                ))}
              </div>
            </div>
            <button onClick={() => blockIp(incident)} className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-5 py-3 text-sm text-white">
              Block IP
            </button>
          </section>

          <section className="space-y-6">
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Detection rules triggered</div>
              <ul className="mt-4 space-y-3 text-sm text-slate-200">
                {incident.detectionRulesTriggered.map((rule) => (
                  <li key={rule} className="rounded-2xl bg-slate-950/55 px-4 py-3">{rule}</li>
                ))}
              </ul>
            </div>
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Why this was detected</div>
              <p className="mt-4 text-sm leading-7 text-slate-200">{incident.whyDetected}</p>
            </div>
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Recommended SOC actions</div>
              <ul className="mt-4 space-y-3 text-sm text-slate-200">
                {incident.recommendedActions.map((action) => (
                  <li key={action} className="rounded-2xl bg-slate-950/55 px-4 py-3">{action}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default function IncidentDetailsPage() {
  return (
    <Suspense fallback={<main className="space-y-6"><div className="rounded-[2rem] border border-white/10 bg-white/5 p-10 text-center text-slate-400">Loading incident context...</div></main>}>
      <IncidentDetailsContent />
    </Suspense>
  );
}
