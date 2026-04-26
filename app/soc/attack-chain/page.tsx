"use client";

import { useMemo } from "react";
import { AttackTimeline } from "@/components/AttackTimeline";
import { useSocLiveData } from "@/components/SocShell";

export default function AttackChainPage() {
  const { incidents } = useSocLiveData();

  const chainIncident = useMemo(
    () => incidents.find((incident) => incident.attackType === "Combined Attack Chain"),
    [incidents]
  );

  return (
    <main className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Attack Chain</div>
        <h1 className="mt-2 text-4xl font-semibold text-white">Credential Stuffing to SQL Injection to Data Exfiltration</h1>
        <p className="mt-2 max-w-3xl text-slate-400">
          This view highlights the strongest multi-phase SafeQB incident and maps the simulated attack chain into an analyst-friendly timeline.
        </p>
      </div>
      <AttackTimeline phases={chainIncident?.timeline ?? []} />
    </main>
  );
}
