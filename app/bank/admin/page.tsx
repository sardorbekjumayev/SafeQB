"use client";

import { useEffect, useMemo, useState } from "react";
import { BlockedIpEntry, WebsiteLogEvent } from "@/types/security";
import { formatBytes, formatDateTime } from "@/lib/utils";

export default function BankAdminPage() {
  const [logs, setLogs] = useState<WebsiteLogEvent[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIpEntry[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loginStatus, setLoginStatus] = useState("");

  async function refresh() {
    const [logResponse, blockedResponse] = await Promise.all([
      fetch("/api/website-logs", { cache: "no-store" }),
      fetch("/api/blocked-ips", { cache: "no-store" })
    ]);
    setLogs((await logResponse.json()).logs ?? []);
    setBlockedIps((await blockedResponse.json()).blockedIps ?? []);
  }

  useEffect(() => {
    setAuthenticated(localStorage.getItem("safeqb-bank-admin-auth") === "true");
    refresh();
    const interval = setInterval(refresh, 1000);
    return () => clearInterval(interval);
  }, []);

  async function loginAdmin() {
    setLoginStatus("Checking...");
    const response = await fetch("/api/bank/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: username, password })
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.ok) {
      localStorage.setItem("safeqb-bank-admin-auth", "true");
      setAuthenticated(true);
      setLoginStatus("Admin access granted");
      return;
    }
    setLoginStatus(data.message ?? "Invalid demo credentials");
  }

  function logoutAdmin() {
    localStorage.removeItem("safeqb-bank-admin-auth");
    setAuthenticated(false);
    setPassword("");
  }

  const stats = useMemo(() => ({
    total: logs.length,
    loginFailures: logs.filter((log) => log.endpoint === "/api/bank/login" && [401, 403].includes(log.statusCode)).length,
    exports: logs.filter((log) => log.endpoint.includes("export") || log.endpoint.includes("accounts-list")).length,
    blocked: blockedIps.length
  }), [logs, blockedIps]);

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-slate-100 px-6 py-10 text-slate-950">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">SQB Bank</div>
          <h1 className="mt-2 text-2xl font-bold">Admin Login</h1>
          <div className="mt-5 space-y-3">
            <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="username" className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="password" type="password" className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
            <button onClick={loginAdmin} className="w-full rounded-2xl bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800">Login</button>
          </div>
          {loginStatus ? <div className="mt-4 rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">{loginStatus}</div> : null}
          <div className="mt-5 flex gap-2">
            <a href="/bank" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">Bank</a>
            <a href="/soc" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">SafeQB SOC</a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">SQB Bank</div>
            <h1 className="text-2xl font-bold">Website Admin</h1>
          </div>
          <div className="flex gap-2">
            <a href="/bank" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">Bank</a>
            <a href="/soc" className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white">SafeQB SOC</a>
            <button onClick={logoutAdmin} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">Logout</button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-4 px-6 py-8 md:grid-cols-4">
        {[
          ["Total Requests", stats.total],
          ["Login Failures", stats.loginFailures],
          ["Export Requests", stats.exports],
          ["Blocked IPs", stats.blocked]
        ].map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</div>
            <div className="mt-3 text-3xl font-bold">{value}</div>
          </div>
        ))}
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 pb-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Recent Requests</div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.16em] text-slate-500">
                <tr><th className="pb-3">Time</th><th className="pb-3">IP</th><th className="pb-3">Endpoint</th><th className="pb-3">Status</th><th className="pb-3">Size</th><th className="pb-3">Indicators</th></tr>
              </thead>
              <tbody>
                {logs.slice().reverse().slice(0, 20).map((log) => (
                  <tr key={log.id} className="border-t border-slate-100">
                    <td className="py-3 pr-4">{formatDateTime(log.timestamp)}</td>
                    <td className="py-3 pr-4 font-semibold text-blue-700">{log.ip}</td>
                    <td className="py-3 pr-4">{log.endpoint}</td>
                    <td className={`py-3 pr-4 font-semibold ${log.statusCode >= 400 ? "text-red-600" : "text-emerald-600"}`}>{log.statusCode}</td>
                    <td className="py-3 pr-4">{formatBytes(log.responseSize)}</td>
                    <td className="py-3 pr-4 text-xs text-slate-500">{log.attackIndicators.join(", ") || "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-500">No website requests yet.</div> : null}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Blocked IPs</div>
          <div className="space-y-3">
            {blockedIps.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-500">No blocks yet.</div> : blockedIps.map((entry) => (
              <div key={entry.ip} className="rounded-2xl bg-slate-50 p-4 text-sm">
                <div className="font-bold text-slate-950">{entry.ip}</div>
                <div className="mt-1 text-slate-600">{entry.reason}</div>
                <div className="mt-1 text-slate-500">{entry.attackType} - {entry.severity}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
