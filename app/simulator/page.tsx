"use client";

import { useMemo, useRef, useState } from "react";
import { AttackType, Severity } from "@/types/security";
import { formatBytes, formatClock } from "@/lib/utils";

const attackTypes: AttackType[] = ["Credential Stuffing", "SQL Injection", "Data Exfiltration", "Combined Attack Chain"];
const severities: Severity[] = ["Low", "Medium", "High", "Severe"];
const requestOptions = [5, 10, 15, 20, 30, 40, 50];
const attackerIps = ["91.240.118.172", "103.76.120.88", "178.128.42.19", "212.83.146.233", "198.51.100.24", "203.0.113.77"];
const exfilEndpoints = ["/api/bank/clients-export", "/api/bank/transactions-export", "/api/bank/accounts-list"];
const sqliPayloads = ["SQLI_UNION_SELECT_TEST", "SQLI_OR_TRUE_TEST", "SQLI_DROP_TABLE_TEST", "' OR '1'='1", "UNION SELECT", "DROP TABLE"];
const delayMap: Record<Severity, number> = { Low: 900, Medium: 600, High: 300, Severe: 150 };

type RequestRow = {
  id: string;
  time: string;
  endpoint: string;
  status: number;
  size: number;
};

function randomItem<T>(values: T[]) {
  return values[Math.floor(Math.random() * values.length)];
}

function splitChain(total: number) {
  const credential = Math.max(5, Math.floor(total * 0.35));
  const sqli = Math.max(2, Math.floor(total * 0.25));
  const exfil = Math.max(5, total - credential - sqli);
  return { credential, sqli, exfil };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function SimulatorPage() {
  const [attackType, setAttackType] = useState<AttackType>("Data Exfiltration");
  const [attackerIp, setAttackerIp] = useState("178.128.42.19");
  const [severity, setSeverity] = useState<Severity>("High");
  const [requestCount, setRequestCount] = useState(20);
  const [multiIp, setMultiIp] = useState(false);
  const [userAgent, setUserAgent] = useState("SafeQB-Simulator/1.0");
  const [leakedCredentialSuccess, setLeakedCredentialSuccess] = useState(false);
  const [progress, setProgress] = useState({ sent: 0, total: 0, running: false });
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const stopRef = useRef(false);

  const progressPercent = progress.total > 0 ? Math.round((progress.sent / progress.total) * 100) : 0;
  const totalBytes = useMemo(() => requests.reduce((sum, row) => sum + row.size, 0), [requests]);

  function randomScenario() {
    const nextType = randomItem(attackTypes);
    setAttackType(nextType);
    setSeverity(randomItem(severities));
    setAttackerIp(randomItem(attackerIps));
    setRequestCount(randomItem(requestOptions));
    setRequests([]);
    setProgress({ sent: 0, total: 0, running: false });
  }

  function mixedScenario() {
    setAttackType("Combined Attack Chain");
    setSeverity("Severe");
    setRequestCount(40);
    setMultiIp(false);
    setRequests([]);
  }

  async function send(endpoint: string, ip: string, init?: RequestInit) {
    const response = await fetch(endpoint, {
      ...init,
      headers: {
        ...(init?.headers ?? {}),
        "x-simulated-ip": ip,
        "x-simulated-user-agent": userAgent
      }
    });
    const data = await response.json().catch(() => ({}));
    setRequests((current) => [{
      id: crypto.randomUUID(),
      time: formatClock(new Date()),
      endpoint: endpoint.split("?")[0],
      status: response.status,
      size: Number(data.responseSize ?? 0)
    }, ...current].slice(0, 80));
    return response.status;
  }

  async function runCredentialStuffing(count: number, ip: string) {
    for (let index = 0; index < count; index += 1) {
      if (stopRef.current) return;
      const useLeakedCredential = leakedCredentialSuccess && index === Math.max(0, count - 2);
      await send("/api/bank/login", ip, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: useLeakedCredential ? "admin" : `demo-user-${index % 6}`,
          password: useLeakedCredential ? "SafeQB2026!" : `wrong-${index}`
        })
      });
      tick();
      await sleep(delayMap[severity]);
    }
  }

  async function runSqlInjection(count: number, ip: string) {
    for (let index = 0; index < count; index += 1) {
      if (stopRef.current) return;
      const payload = sqliPayloads[index % sqliPayloads.length];
      await send(`/api/bank/customer-search?q=${encodeURIComponent(payload)}`, ip);
      tick();
      await sleep(delayMap[severity]);
    }
  }

  async function runDataExfiltration(count: number, ip: string) {
    for (let index = 0; index < count; index += 1) {
      if (stopRef.current) return;
      await send(exfilEndpoints[index % exfilEndpoints.length], ip);
      tick();
      await sleep(delayMap[severity]);
    }
  }

  function tick() {
    setProgress((current) => ({ ...current, sent: Math.min(current.total, current.sent + 1), running: true }));
  }

  async function launch() {
    stopRef.current = false;
    setRequests([]);
    setProgress({ sent: 0, total: requestCount, running: true });

    if (attackType === "Credential Stuffing") await runCredentialStuffing(requestCount, attackerIp);
    if (attackType === "SQL Injection") await runSqlInjection(requestCount, attackerIp);
    if (attackType === "Data Exfiltration") await runDataExfiltration(requestCount, attackerIp);
    if (attackType === "Combined Attack Chain") {
      const phases = splitChain(requestCount);
      const ips = multiIp ? [attackerIp, randomItem(attackerIps.filter((ip) => ip !== attackerIp)), randomItem(attackerIps.filter((ip) => ip !== attackerIp))] : [attackerIp, attackerIp, attackerIp];
      await runCredentialStuffing(phases.credential, ips[0]);
      await runSqlInjection(phases.sqli, ips[1]);
      await runDataExfiltration(phases.exfil, ips[2]);
    }

    setProgress((current) => ({ ...current, running: false }));
  }

  function stop() {
    stopRef.current = true;
    setProgress((current) => ({ ...current, running: false }));
  }

  return (
    <main className="min-h-screen px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Simulator</div>
            <h1 className="mt-2 text-4xl font-semibold text-white">SafeQB Attack Simulator</h1>
            <p className="mt-2 text-slate-400">Sending simulated traffic to SQB Digital Bank Demo...</p>
          </div>
          <div className="flex gap-2">
            <a href="/bank" className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">Bank</a>
            <a href="/soc" className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-3 text-sm text-white">SOC</a>
          </div>
        </div>

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow backdrop-blur">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2">
                <span className="text-sm text-slate-300">Attack type</span>
                <select value={attackType} onChange={(event) => setAttackType(event.target.value as AttackType)} className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none">
                  {attackTypes.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm text-slate-300">Severity</span>
                <select value={severity} onChange={(event) => setSeverity(event.target.value as Severity)} className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none">
                  {severities.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm text-slate-300">Attacker IP</span>
                <div className="flex gap-2">
                  <input value={attackerIp} onChange={(event) => setAttackerIp(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none" />
                  <button onClick={() => setAttackerIp(randomItem(attackerIps))} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">Random IP</button>
                </div>
              </label>
              <label className="space-y-2">
                <span className="text-sm text-slate-300">Requests</span>
                <select value={requestCount} onChange={(event) => setRequestCount(Number(event.target.value))} className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none">
                  {requestOptions.map((count) => <option key={count}>{count}</option>)}
                </select>
              </label>
              <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Delay</div>
                <div className="mt-2 text-lg text-white">{delayMap[severity]}ms</div>
              </div>
              <label className="space-y-2">
                <span className="text-sm text-slate-300">User agent</span>
                <input value={userAgent} onChange={(event) => setUserAgent(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none" />
              </label>
              <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-sm text-slate-200">
                <input type="checkbox" checked={multiIp} onChange={(event) => setMultiIp(event.target.checked)} />
                Multiple IPs for chain
              </label>
              <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-sm text-slate-200">
                <input type="checkbox" checked={leakedCredentialSuccess} onChange={(event) => setLeakedCredentialSuccess(event.target.checked)} />
                Leaked Credential Success
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={launch} disabled={progress.running} className="rounded-2xl border border-cyan-300/40 bg-cyan-300/10 px-6 py-3 text-white shadow-glow disabled:opacity-60">Launch</button>
              <button onClick={stop} disabled={!progress.running} className="rounded-2xl border border-red-400/40 bg-red-500/10 px-6 py-3 text-white disabled:opacity-60">Stop</button>
              <button onClick={randomScenario} disabled={progress.running} className="rounded-2xl border border-white/10 bg-white/10 px-6 py-3 text-white disabled:opacity-60">Random Attack</button>
              <button onClick={mixedScenario} disabled={progress.running} className="rounded-2xl border border-white/10 bg-white/10 px-6 py-3 text-white disabled:opacity-60">Mixed Scenario</button>
            </div>

            <div className="mt-6 rounded-3xl border border-white/10 bg-black/30 p-4">
              <div className="mb-3 flex items-center justify-between text-sm text-slate-300">
                <span>{progress.running ? "Streaming logs to SafeQB SOC..." : "Ready"}</span>
                <span>{progress.sent}/{progress.total || requestCount}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-900">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-orange-400 to-red-500 transition-all" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow backdrop-blur">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="text-sm uppercase tracking-[0.22em] text-slate-400">Live Requests</div>
              <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-slate-200">{formatBytes(totalBytes)}</div>
            </div>
            <div className="max-h-[34rem] overflow-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  <tr><th className="pb-3">Time</th><th className="pb-3">Endpoint</th><th className="pb-3">Status</th><th className="pb-3">Size</th></tr>
                </thead>
                <tbody>
                  {requests.map((row) => (
                    <tr key={row.id} className="border-t border-white/5 text-slate-200">
                      <td className="py-3 pr-4 text-cyan-200">{row.time}</td>
                      <td className="py-3 pr-4">{row.endpoint}</td>
                      <td className={`py-3 pr-4 font-semibold ${row.status === 403 ? "text-red-300" : row.status >= 400 ? "text-orange-300" : "text-emerald-300"}`}>{row.status}</td>
                      <td className="py-3 pr-4">{formatBytes(row.size)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {requests.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-slate-400">No requests sent yet.</div> : null}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
