"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useSocLiveData } from "@/components/SocShell";
import { formatReferenceStyleResult } from "@/lib/logDetectionEngine";
import { formatBytes } from "@/lib/utils";
import { LogAnalysisResult } from "@/types/security";

const severityColors: Record<string, string> = {
  Low: "#34d399",
  Medium: "#facc15",
  High: "#f97316",
  Severe: "#ef4444"
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function LogAnalyzerPage() {
  const { resetDashboard, setUploadedLogAnalysis } = useSocLiveData();
  const [analysis, setAnalysis] = useState<LogAnalysisResult | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<string>("");

  async function onFileChange(file: File | null) {
    if (!file) return;
    setLoading(true);
    setAnalysis(null);
    setFileName(file.name);
    setUploadedLogAnalysis(null);
    setProgress("Uploading file...");
    await resetDashboard();
    await sleep(250);
    setProgress("Analyzing...");
    await sleep(250);
    setProgress("Parsing Nginx logs...");
    await sleep(400);
    setProgress("Grouping by IP...");
    await sleep(350);
    setProgress("Detecting Credential Stuffing...");
    await sleep(350);
    setProgress("Detecting SQL Injection...");
    await sleep(350);
    setProgress("Detecting Data Exfiltration...");
    await sleep(350);
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/analyze-log", { method: "POST", body: formData });
    const nextAnalysis = (await response.json()) as LogAnalysisResult;
    setProgress("Building SOC report...");
    await sleep(400);
    setAnalysis(nextAnalysis);
    setUploadedLogAnalysis(nextAnalysis);
    setProgress("Analysis complete.");
    setLoading(false);
  }

  const attackDistribution = useMemo(() => {
    if (!analysis) return [];
    return Array.from(
      analysis.attacks.reduce((map, attack) => {
        map.set(attack.attackType, (map.get(attack.attackType) ?? 0) + 1);
        return map;
      }, new Map<string, number>())
    ).map(([name, value]) => ({ name, value }));
  }, [analysis]);

  const requestsByIp = useMemo(() => {
    if (!analysis) return [];
    return analysis.attacks.map((attack) => ({ ip: attack.ip, requests: attack.requestCount }));
  }, [analysis]);

  const severityDistribution = useMemo(() => {
    if (!analysis) return [];
    return Array.from(
      analysis.attacks.reduce((map, attack) => {
        map.set(attack.severity, (map.get(attack.severity) ?? 0) + 1);
        return map;
      }, new Map<string, number>())
    ).map(([name, value]) => ({ name, value }));
  }, [analysis]);

  const bytesByEndpoint = useMemo(() => {
    if (!analysis) return [];
    const sums = new Map<string, number>();
    analysis.attacks
      .filter((attack) => attack.attackType === "Data Exfiltration")
      .forEach((attack) => attack.endpoints.forEach((endpoint) => sums.set(endpoint, (sums.get(endpoint) ?? 0) + attack.totalBytes)));
    return Array.from(sums.entries()).map(([endpoint, bytes]) => ({ endpoint, bytes: Math.round(bytes / (1024 * 1024)) }));
  }, [analysis]);

  const referenceStyleResult = useMemo(() => (analysis ? formatReferenceStyleResult(analysis) : ""), [analysis]);

  return (
    <main className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">AI Log Analyzer</div>
        <h1 className="mt-2 text-4xl font-semibold text-white">AI Log Analyzer</h1>
        <p className="mt-2 text-slate-400">Algorithm first. AI SOC Summary explains calculated results only.</p>
      </div>

      <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-[2rem] border border-dashed border-white/10 px-6 py-12 text-center text-slate-300">
          <span className="text-lg font-semibold text-white">Upload Nginx access log</span>
          <span className="mt-2 text-sm text-slate-400">Accepted formats: .log, .txt</span>
          <input type="file" accept=".log,.txt,text/plain" className="hidden" onChange={(e) => onFileChange(e.target.files?.[0] ?? null)} />
        </label>
        {loading || progress ? <div className="mt-4 text-sm text-cyan-200">{progress || "Analyzing..."}</div> : null}
      </div>

      {!analysis ? (
        <div data-soc-card="true" className="rounded-[2rem] border border-dashed border-white/10 p-10 text-center text-slate-400">
          Waiting for live telemetry or uploaded log file...
        </div>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <div data-soc-card="true" className="rounded-3xl border border-white/10 bg-white/5 p-5"><div className="text-xs uppercase tracking-[0.18em] text-slate-500">Total log lines</div><div className="mt-3 text-3xl text-white">{analysis.totalLines}</div></div>
            <div data-soc-card="true" className="rounded-3xl border border-white/10 bg-white/5 p-5"><div className="text-xs uppercase tracking-[0.18em] text-slate-500">Parsed events</div><div className="mt-3 text-3xl text-white">{analysis.parsedEvents}</div></div>
            <div data-soc-card="true" className="rounded-3xl border border-white/10 bg-white/5 p-5"><div className="text-xs uppercase tracking-[0.18em] text-slate-500">Detected attacks</div><div className="mt-3 text-3xl text-white">{analysis.attacks.length}</div></div>
            <div data-soc-card="true" className="rounded-3xl border border-white/10 bg-white/5 p-5"><div className="text-xs uppercase tracking-[0.18em] text-slate-500">Severe incidents</div><div className="mt-3 text-3xl text-white">{analysis.attacks.filter((attack) => attack.severity === "Severe").length}</div></div>
            <div data-soc-card="true" className="rounded-3xl border border-white/10 bg-white/5 p-5"><div className="text-xs uppercase tracking-[0.18em] text-slate-500">Total stolen bytes</div><div className="mt-3 text-3xl text-white">{formatBytes(analysis.totalStolenBytes)}</div></div>
            <div data-soc-card="true" className="rounded-3xl border border-white/10 bg-white/5 p-5"><div className="text-xs uppercase tracking-[0.18em] text-slate-500">Suspicious IPs</div><div className="mt-3 text-3xl text-white">{analysis.suspiciousIps}</div></div>
          </section>

          <div className="flex justify-end">
            <button onClick={() => window.print()} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white">
              Export PDF Report
            </button>
          </div>

          <div data-soc-card="true" className="rounded-[2rem] border border-cyan-300/20 bg-cyan-300/5 p-5 shadow-glow">
            <div className="text-sm uppercase tracking-[0.22em] text-cyan-200">AI SOC Summary</div>
            <div className="mt-3 text-slate-200">{analysis.aiSummary ?? "Summary unavailable."}</div>
            {analysis.aiInsights?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {analysis.aiInsights.map((insight) => <span key={insight} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-slate-200">{insight}</span>)}
              </div>
            ) : null}
          </div>

          <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Keyes-style result</div>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-3xl border border-white/10 bg-slate-950/70 p-5 text-sm leading-7 text-slate-200">
              {referenceStyleResult}
            </pre>
          </div>

          <section className="grid gap-6 xl:grid-cols-2">
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
              <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Attack type distribution</div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={attackDistribution} dataKey="value" nameKey="name" outerRadius={100} label>
                      {attackDistribution.map((entry) => (
                        <Cell key={entry.name} fill={{ "Credential Stuffing": "#3cf2ff", "SQL Injection": "#9b5cff", "Data Exfiltration": "#ef4444" }[entry.name] ?? "#f97316"} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
              <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Requests per attacker IP</div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={requestsByIp}>
                    <XAxis dataKey="ip" stroke="#8ea1c1" />
                    <YAxis stroke="#8ea1c1" />
                    <Tooltip />
                    <Bar dataKey="requests" fill="#3cf2ff" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
              <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Bytes exfiltrated by endpoint</div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart layout="vertical" data={bytesByEndpoint}>
                    <XAxis type="number" stroke="#8ea1c1" />
                    <YAxis dataKey="endpoint" type="category" width={140} stroke="#8ea1c1" />
                    <Tooltip />
                    <Bar dataKey="bytes" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
              <div className="mb-4 text-sm uppercase tracking-[0.22em] text-slate-400">Severity distribution</div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={severityDistribution}>
                    <XAxis dataKey="name" stroke="#8ea1c1" />
                    <YAxis stroke="#8ea1c1" />
                    <Tooltip />
                    <Bar dataKey="value">
                      {severityDistribution.map((entry) => (
                        <Cell key={entry.name} fill={severityColors[entry.name] ?? "#3cf2ff"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-sm uppercase tracking-[0.22em] text-slate-400">Attack results table</div>
                <div className="mt-1 text-sm text-slate-500">Uploaded file: {fileName || analysis.fileName}</div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  <tr>
                    <th className="pb-3">Attack Type</th>
                    <th className="pb-3">IP Address</th>
                    <th className="pb-3">Start Time</th>
                    <th className="pb-3">End Time</th>
                    <th className="pb-3">Duration</th>
                    <th className="pb-3">Requests</th>
                    <th className="pb-3">Total Bytes</th>
                    <th className="pb-3">Severity</th>
                    <th className="pb-3">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.attacks.map((attack) => (
                    <tr key={attack.id} className="border-t border-white/5 text-slate-200">
                      <td className="py-3 pr-4">{attack.attackType}</td>
                      <td className="py-3 pr-4">{attack.ip}</td>
                      <td className="py-3 pr-4">{attack.startTime}</td>
                      <td className="py-3 pr-4">{attack.endTime}</td>
                      <td className="py-3 pr-4">{attack.durationHuman}</td>
                      <td className="py-3 pr-4">{attack.requestCount}</td>
                      <td className="py-3 pr-4">{formatBytes(attack.totalBytes)}</td>
                      <td className="py-3 pr-4">{attack.severity}</td>
                      <td className="py-3 pr-4">{attack.confidence}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div data-soc-card="true" className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <div className="text-sm uppercase tracking-[0.22em] text-slate-400">SOC Recommendations</div>
            <div className="mt-4 space-y-4">
              {analysis.attacks.map((attack) => (
                <div key={attack.id} className="rounded-2xl bg-slate-950/55 p-4 text-sm text-slate-200">
                  <div className="text-lg font-semibold text-white">{attack.attackType} | {attack.ip}</div>
                  <div className="mt-2 text-slate-400">Endpoints: {attack.endpoints.join(", ")}</div>
                  {attack.payloads?.length ? <div className="mt-2 text-slate-400">Payloads: {attack.payloads.join(", ")}</div> : null}
                  <ul className="mt-3 space-y-2">
                    {attack.recommendedActions.map((action) => (
                      <li key={action} className="rounded-2xl bg-black/25 px-4 py-3">{action}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
