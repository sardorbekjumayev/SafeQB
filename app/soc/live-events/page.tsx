"use client";

import { EventTable } from "@/components/EventTable";
import { useSocLiveData } from "@/components/SocShell";

export default function LiveEventsPage() {
  const { events } = useSocLiveData();

  return (
    <main className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Live Events</div>
        <h1 className="mt-2 text-4xl font-semibold text-white">Website telemetry feed</h1>
        <p className="mt-2 text-slate-400">Live SQB Digital Bank Demo requests.</p>
      </div>
      <EventTable events={events.slice().reverse()} />
    </main>
  );
}
