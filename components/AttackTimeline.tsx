import { IncidentPhase } from "@/types/security";
import { formatDateTime } from "@/lib/utils";
import { SeverityBadge } from "@/components/SeverityBadge";

export function AttackTimeline({ phases }: { phases: IncidentPhase[] }) {
  if (phases.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 p-8 text-center text-slate-400">
        No combined attack chain has been detected yet.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 shadow-glow">
      <div className="absolute inset-y-12 left-11 w-px bg-gradient-to-b from-cyan-400 via-fuchsia-400 to-rose-400" />
      <div className="space-y-8">
        {phases.map((phase, index) => (
          <div key={`${phase.name}-${phase.startTime}`} className="relative flex gap-4">
            <div className="relative z-10 mt-1 flex h-8 w-8 items-center justify-center rounded-full border border-cyan-300/40 bg-slate-900 text-sm text-cyan-200 shadow-glow">
              {index + 1}
            </div>
            <div className="flex-1 rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.22em] text-slate-400">Phase {index + 1}</div>
                  <h3 className="mt-1 text-xl font-semibold text-white">{phase.name}</h3>
                </div>
                <SeverityBadge severity={phase.severity} />
              </div>
              <div className="mt-3 text-sm text-slate-300">
                {formatDateTime(phase.startTime)} to {formatDateTime(phase.endTime)}
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-950/55 p-3 text-sm text-slate-300">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Requests</div>
                  <div className="mt-1 text-white">{phase.requestCount}</div>
                </div>
                <div className="rounded-2xl bg-slate-950/55 p-3 text-sm text-slate-300">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Endpoint</div>
                  <div className="mt-1 text-white">{phase.endpoint}</div>
                </div>
                <div className="rounded-2xl bg-slate-950/55 p-3 text-sm text-slate-300">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Result</div>
                  <div className="mt-1 text-white">{phase.result}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
