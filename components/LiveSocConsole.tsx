"use client";

import { useSocLiveData } from "@/components/SocShell";
import { formatClock, getSeverityTheme } from "@/lib/utils";

export function LiveSocConsole() {
  const { consoleLines } = useSocLiveData();

  return (
    <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-black/45 p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm uppercase tracking-[0.22em] text-slate-400">Live SOC Console</div>
        <div className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-emerald-200">
          Streaming
        </div>
      </div>
      <div className="space-y-2 font-mono text-sm">
        {consoleLines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-slate-500">
            SafeQB SOC is standing by. Waiting for SQB Digital Bank Demo telemetry.
          </div>
        ) : (
          consoleLines.slice().reverse().map((line) => {
            const theme = getSeverityTheme(line.severity);
            return (
              <div key={line.id} className="rounded-2xl border border-white/5 bg-slate-950/70 px-4 py-3 text-slate-300">
                <span className="text-cyan-300">[{formatClock(new Date(line.timestamp))}]</span>{" "}
                <span className={theme.text}>{line.message}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
