"use client";

import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { IncidentCard } from "@/components/IncidentCard";
import { LiveSocConsole } from "@/components/LiveSocConsole";
import { MetricCard } from "@/components/MetricCard";
import { useSocLiveData } from "@/components/SocShell";
import { formatBytes } from "@/lib/utils";

const attackTypeColors: Record<string, string> = {
  "Credential Stuffing": "#3cf2ff",
  "SQL Injection": "#9b5cff",
  "Data Exfiltration": "#ef4444",
  "Combined Attack Chain": "#f97316"
};

const severityColors: Record<string, string> = {
  Low: "#34d399",
  Medium: "#facc15",
  High: "#f97316",
  Severe: "#ef4444"
};

export default function SocDashboardPage() {
  const {
    events,
    incidents,
    blockedIps,
    hasSevere,
    threatLevel,
    telemetryStatus,
    clearAllEvents,
    dismissCurrentIncidents,
    resetDashboard,
    clearLocalCache,
    loadDemoScenario,
    unblockIp
  } = useSocLiveData();

  const severeIncidents = incidents.filter((incident) => incident.severity === "Severe").length;
  const suspiciousIps = new Set(events.filter((event) => event.source === "simulator").map((event) => event.ip)).size;
  const estimatedStolen = incidents.reduce((sum, incident) => sum + incident.estimatedStolenBytes, 0);
  const eventsPerMinute = events.length > 1
    ? Math.round(
        events.length /
          Math.max(
            1,
            (new Date(events[events.length - 1].timestamp).getTime() - new Date(events[0].timestamp).getTime()) / 60000
          )
      )
    : events.length;

  const eventsOverTime = Array.from(
    events.reduce((map, event) => {
      const key = new Date(event.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      map.set(key, (map.get(key) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  ).map(([time, count]) => ({ time, count }));

  const attackDistribution = Array.from(
    incidents.reduce((map, incident) => {
      map.set(incident.attackType, (map.get(incident.attackType) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  ).map(([name, value]) => ({ name, value }));

  const severityDistribution = Array.from(
    incidents.reduce((map, incident) => {
      map.set(incident.severity, (map.get(incident.severity) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  ).map(([name, value]) => ({ name, value }));

  const topIps = Array.from(
    events.reduce((map, event) => {
      map.set(event.ip, (map.get(event.ip) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  )
    .map(([ip, count]) => ({ ip, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const exfilByEndpoint = Array.from(
    events.reduce((map, event) => {
      if ((event.endpoint.includes("export") || event.endpoint.includes("accounts-list")) && event.statusCode === 200) {
        map.set(event.endpoint, (map.get(event.endpoint) ?? 0) + event.responseSize);
      }
      return map;
    }, new Map<string, number>())
  ).map(([endpoint, bytes]) => ({ endpoint, bytes: Math.round(bytes / (1024 * 1024)) }));

  const checklist = incidents.length === 0
    ? [
        "Clean dashboard",
        "No response actions required yet."
      ]
    : [
        "Review active incident cards",
        "Block high-risk attacker IPs",
        "Validate affected endpoints",
        "Export SOC report"
      ];

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Overview</div>
          <h1 className="mt-2 text-4xl font-semibold text-white">SafeQB SOC Analytics Platform</h1>
          <p className="mt-2 text-slate-400">Connected to SQB Digital Bank Demo</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={clearAllEvents} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">Clear Logs</button>
          <button onClick={dismissCurrentIncidents} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">Clear Incidents</button>
          <button onClick={resetDashboard} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">Reset</button>
          <button onClick={clearLocalCache} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">Clear Cache</button>
          <button onClick={loadDemoScenario} className={`rounded-2xl border px-4 py-3 text-sm text-white ${hasSevere ? "border-red-500/50 bg-red-500/10" : "border-cyan-300/30 bg-cyan-300/10 shadow-glow"}`}>
            Demo Guide
          </button>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Website Requests" value={String(events.length)} hint="SQB Digital Bank Demo logs" severity={events.length > 0 ? "Medium" : "Low"} />
        <MetricCard label="Active Incidents" value={String(incidents.length)} hint="Detections crossing active thresholds" severity={incidents.length > 0 ? "High" : "Low"} />
        <MetricCard label="Attacker IPs" value={String(suspiciousIps)} hint="Simulator-origin sources" severity={suspiciousIps > 0 ? "Medium" : "Low"} />
        <MetricCard label="Blocked IPs" value={String(blockedIps.length)} hint="Bank API containment" severity={blockedIps.length > 0 ? "Medium" : "Low"} />
        <MetricCard label="Log Bytes" value={formatBytes(estimatedStolen)} hint="Estimated from website export logs" severity={estimatedStolen > 10 * 1024 * 1024 ? "Severe" : estimatedStolen > 0 ? "High" : "Low"} />
        <MetricCard label="Threat Level" value={threatLevel} hint="Current SOC severity posture" severity={threatLevel} />
      </section>

      {events.length === 0 && incidents.length === 0 ? (
        <div data-soc-card="true" className="rounded-[2rem] border border-dashed border-white/10 p-10 text-center text-slate-400">
          SafeQB SOC is standing by. Waiting for SQB Digital Bank Demo telemetry.
        </div>
      ) : null}

      {events.length > 0 && incidents.length === 0 ? (
        <div data-soc-card="true" className="rounded-[2rem] border border-yellow-400/30 bg-yellow-500/10 px-5 py-4 text-sm text-yellow-100">
          {telemetryStatus}
        </div>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-2">
        <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
          <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Events Per Minute</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={eventsOverTime}>
                <XAxis dataKey="time" stroke="#8ea1c1" />
                <YAxis stroke="#8ea1c1" allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke={hasSevere ? "#ef4444" : "#3cf2ff"} strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
          <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Attack Type Breakdown</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={attackDistribution} dataKey="value" nameKey="name" outerRadius={100} label>
                  {attackDistribution.map((entry) => (
                    <Cell key={entry.name} fill={hasSevere && entry.name !== "Credential Stuffing" ? "#ef4444" : attackTypeColors[entry.name] ?? "#3cf2ff"} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
          <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Severity Distribution</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityDistribution}>
                <XAxis dataKey="name" stroke="#8ea1c1" />
                <YAxis stroke="#8ea1c1" allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {severityDistribution.map((entry) => (
                    <Cell key={entry.name} fill={severityColors[entry.name] ?? "#3cf2ff"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
          <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Top Attacking IPs</div>
          <div className="space-y-3">
            {topIps.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-slate-400">No attacker IPs available yet.</div>
            ) : (
              topIps.map((item) => (
                <div key={item.ip} className="flex items-center justify-between rounded-2xl bg-slate-950/50 px-4 py-3 text-sm">
                  <span className="font-medium text-cyan-200">{item.ip}</span>
                  <span className="text-slate-300">{item.count} events</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="text-sm uppercase tracking-[0.22em] text-slate-400">Detected Incidents</div>
          {incidents.length === 0 ? (
            <div data-soc-card="true" className="rounded-[2rem] border border-dashed border-white/10 p-10 text-center text-slate-400">
              SafeQB SOC is standing by. Waiting for SQB Digital Bank Demo telemetry.
            </div>
          ) : (
            incidents.map((incident) => <IncidentCard key={incident.incidentId} incident={incident} />)
          )}
        </div>
        <div className="space-y-6">
          <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Data Exfiltration Bytes by Endpoint</div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={exfilByEndpoint}>
                  <XAxis type="number" stroke="#8ea1c1" />
                  <YAxis dataKey="endpoint" type="category" width={140} stroke="#8ea1c1" />
                  <Tooltip />
                  <Bar dataKey="bytes" fill={hasSevere ? "#ef4444" : "#f97316"} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Firewall Actions</div>
            {blockedIps.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-slate-400">
                No blocked IPs yet.
              </div>
            ) : (
              <div className="space-y-3">
                {blockedIps.map((entry) => (
                  <div key={entry.ip} className="rounded-2xl bg-slate-950/55 p-4 text-sm text-slate-200">
                    <div className="font-semibold text-white">{entry.ip}</div>
                    <div className="mt-1 text-slate-400">{entry.reason} | {entry.attackType}</div>
                    <div className="mt-1 text-slate-400">Blocked at {new Date(entry.blockedAt).toLocaleString()}</div>
                    <button onClick={() => unblockIp(entry.ip)} className="mt-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-white">
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Incident Response Checklist</div>
            <div className="space-y-3">
              {checklist.map((item) => (
                <div key={item} className="rounded-2xl bg-slate-950/55 px-4 py-3 text-sm text-slate-200">{item}</div>
              ))}
            </div>
          </div>

          <LiveSocConsole />
        </div>
      </section>
    </main>
  );
}
