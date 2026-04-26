"use client";

import { useMemo } from "react";
import { SocReport } from "@/components/SocReport";
import { useSocLiveData } from "@/components/SocShell";

export default function SocReportPage() {
  const { incidents } = useSocLiveData();

  const incident = useMemo(() => incidents[0], [incidents]);

  return (
    <main className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Reports</div>
        <h1 className="mt-2 text-4xl font-semibold text-white">Analyst narrative and export center</h1>
      </div>
      <SocReport incident={incident} />
    </main>
  );
}
