"use client";

import { useMemo, useState } from "react";
import { WebsiteLogEvent } from "@/types/security";
import { formatBytes, formatDateTime } from "@/lib/utils";

interface EventTableProps {
  events: WebsiteLogEvent[];
}

function labelFor(event: WebsiteLogEvent) {
  if (event.attackIndicators.includes("BLOCKED_IP")) return "Blocked";
  if (event.attackIndicators.some((indicator) => indicator.startsWith("SQLI_"))) return "SQLi";
  if (event.endpoint === "/api/bank/login" && [401, 403].includes(event.statusCode)) return "Credential";
  if (event.endpoint === "/api/bank/customer-search" && /SQLI_|union select|or 1=1|drop table/i.test(event.query ?? "")) return "SQLi";
  if ((event.endpoint.includes("export") || event.endpoint.includes("accounts-list")) && event.statusCode === 200) return "Export";
  if (event.statusCode === 403) return "Blocked";
  return "Normal";
}

export function EventTable({ events }: EventTableProps) {
  const [ip, setIp] = useState("");
  const [status, setStatus] = useState("");
  const [endpoint, setEndpoint] = useState("");

  const filtered = useMemo(() => {
    return events.filter((event) => {
      return (
        (!ip || event.ip.toLowerCase().includes(ip.toLowerCase())) &&
        (!status || String(event.statusCode) === status) &&
        (!endpoint || event.endpoint === endpoint)
      );
    });
  }, [events, ip, status, endpoint]);

  const uniqueEndpoints = [...new Set(events.map((event) => event.endpoint))];
  const statuses = [...new Set(events.map((event) => event.statusCode))].sort((a, b) => a - b);

  return (
    <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5 shadow-glow">
      <div className="grid gap-3 md:grid-cols-3">
        <input value={ip} onChange={(event) => setIp(event.target.value)} placeholder="Filter IP" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none" />
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none">
          <option value="">All statuses</option>
          {statuses.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={endpoint} onChange={(event) => setEndpoint(event.target.value)} className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none">
          <option value="">All endpoints</option>
          {uniqueEndpoints.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-slate-400">No website logs match.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.18em] text-slate-400">
              <tr>
                <th className="pb-3">Timestamp</th>
                <th className="pb-3">IP</th>
                <th className="pb-3">Endpoint</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Size</th>
                <th className="pb-3">Label</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((event, index) => (
                <tr key={event.id} className="animate-fade-up border-t border-white/5 text-slate-200" style={{ animationDelay: `${index * 20}ms` }}>
                  <td className="py-3 pr-4">{formatDateTime(event.timestamp)}</td>
                  <td className="py-3 pr-4 font-medium text-cyan-200">{event.ip}</td>
                  <td className="py-3 pr-4">{event.endpoint}</td>
                  <td className={`py-3 pr-4 font-semibold ${event.statusCode >= 400 ? "text-red-300" : "text-emerald-300"}`}>{event.statusCode}</td>
                  <td className="py-3 pr-4">{formatBytes(event.responseSize)}</td>
                  <td className="py-3 pr-4">{labelFor(event)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
