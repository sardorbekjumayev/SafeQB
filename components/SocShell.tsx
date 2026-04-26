"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertModal } from "@/components/AlertModal";
import { Sidebar } from "@/components/Sidebar";
import { TopStatusBar } from "@/components/TopStatusBar";
import { playSiren } from "@/lib/alertSound";
import { formatClock, highestSeverity } from "@/lib/utils";
import { BlockedIpEntry, DetectedIncident, LogAnalysisResult, SocConsoleLine, WebsiteLogEvent } from "@/types/security";

interface SocLiveContextValue {
  events: WebsiteLogEvent[];
  incidents: DetectedIncident[];
  blockedIps: BlockedIpEntry[];
  consoleLines: SocConsoleLine[];
  telemetryStatus: string;
  muted: boolean;
  toggleMute: () => void;
  currentTime: string;
  hasSevere: boolean;
  threatLevel: "Low" | "Medium" | "High" | "Severe";
  refreshData: () => Promise<void>;
  blockIp: (incident: DetectedIncident) => Promise<void>;
  unblockIp: (ip: string) => Promise<void>;
  dismissCurrentIncidents: () => Promise<void>;
  resetDashboard: () => Promise<void>;
  clearAllEvents: () => Promise<void>;
  clearLocalCache: () => Promise<void>;
  loadDemoScenario: () => Promise<void>;
  setUploadedLogAnalysis: (result: LogAnalysisResult | null) => void;
  toast: string | null;
  clearToast: () => void;
}

const EMPTY_STATUS = "SafeQB SOC is standing by. Waiting for live website telemetry.";
const CACHE_KEYS = ["safeqb-events", "safeqb-incidents", "safeqb-demo", "safeqb-analysis", "safeqb-report"];
const SocLiveContext = createContext<SocLiveContextValue | null>(null);

async function fetchJson<T>(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  return (await response.json()) as T;
}

function clearBrowserCache() {
  if (typeof window === "undefined") return;
  for (const key of CACHE_KEYS) localStorage.removeItem(key);
}

function logAnalysisToIncidents(result: LogAnalysisResult): DetectedIncident[] {
  return result.attacks.map((attack) => {
    const incidentId = `${attack.attackType}-${attack.ip}-${attack.startTime}`;
    const stolenBytes = attack.attackType === "Data Exfiltration" ? attack.totalBytes : 0;

    return {
      id: incidentId,
      incidentId,
      attackType: attack.attackType,
      attackerIp: attack.ip,
      startTime: attack.startTime,
      endTime: attack.endTime,
      durationHuman: attack.durationHuman,
      duration: attack.durationHuman,
      requestCount: attack.requestCount,
      successfulRequests: attack.attackType === "Data Exfiltration" ? attack.requestCount : 0,
      failedRequests: attack.attackType === "Credential Stuffing" ? attack.requestCount : 0,
      totalBytes: attack.totalBytes,
      stolenBytes,
      totalBytesTransferred: attack.totalBytes,
      estimatedStolenBytes: stolenBytes,
      endpoints: attack.endpoints,
      affectedEndpoints: attack.endpoints,
      payloads: attack.payloads ?? [],
      severity: attack.severity,
      confidence: attack.confidence,
      confidenceScore: attack.confidence,
      evidence: attack.evidence,
      detectionRulesTriggered: attack.evidence,
      whyDetected: attack.evidence.join(" "),
      recommendedActions: attack.recommendedActions,
      timeline: [{
        name: attack.attackType,
        startTime: attack.startTime,
        endTime: attack.endTime,
        requestCount: attack.requestCount,
        endpoint: attack.endpoints.join(", "),
        result: attack.payloads?.length ? attack.payloads.join(", ") : `${attack.totalBytes} bytes`,
        severity: attack.severity
      }],
      status: "Active",
      blocked: false
    };
  });
}

export function useSocLiveData() {
  const context = useContext(SocLiveContext);
  if (!context) throw new Error("useSocLiveData must be used within SocShell");
  return context;
}

export function SocShell({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<WebsiteLogEvent[]>([]);
  const [websiteIncidents, setWebsiteIncidents] = useState<DetectedIncident[]>([]);
  const [uploadedAnalysis, setUploadedAnalysis] = useState<LogAnalysisResult | null>(null);
  const [blockedIps, setBlockedIps] = useState<BlockedIpEntry[]>([]);
  const [consoleLines, setConsoleLines] = useState<SocConsoleLine[]>([]);
  const [telemetryStatus, setTelemetryStatus] = useState(EMPTY_STATUS);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(formatClock(new Date()));
  const [alertIncident, setAlertIncident] = useState<DetectedIncident | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const seenAlertIds = useRef<Set<string>>(new Set());
  const previousLogCount = useRef(0);

  const incidents = uploadedAnalysis ? logAnalysisToIncidents(uploadedAnalysis) : websiteIncidents;
  const hasSevere = incidents.some((incident) => incident.severity === "Severe");
  const threatLevel = highestSeverity(incidents.map((incident) => incident.severity));

  function queueNewIncidentAlerts(nextIncidents: DetectedIncident[]) {
    const nextIncident = nextIncidents.find((incident) => !seenAlertIds.current.has(incident.incidentId));
    if (!nextIncident) return;
    seenAlertIds.current.add(nextIncident.incidentId);
    setTelemetryStatus("Attack detected on SQB Digital Bank Demo.");
    window.setTimeout(() => {
      setAlertIncident(nextIncident);
      if (!muted) playSiren();
    }, 1500);
  }

  const refreshData = async () => {
    const [logsData, incidentsData, blockedData] = await Promise.all([
      fetchJson<{ logs: WebsiteLogEvent[] }>("/api/website-logs"),
      fetchJson<{ incidents: DetectedIncident[] }>("/api/website-incidents"),
      fetchJson<{ blockedIps: BlockedIpEntry[] }>("/api/blocked-ips")
    ]);

    const logs = logsData.logs ?? [];
    const nextIncidents = incidentsData.incidents ?? [];
    setEvents(logs);
    setWebsiteIncidents(nextIncidents);
    setBlockedIps(blockedData.blockedIps ?? []);

    if (!uploadedAnalysis) {
      if (logs.length === 0 && nextIncidents.length === 0) {
        setTelemetryStatus(EMPTY_STATUS);
      } else if (logs.length > previousLogCount.current && nextIncidents.length === 0) {
        setTelemetryStatus("Analyzing website telemetry...");
      } else if (nextIncidents.length > 0) {
        setTelemetryStatus("Website incident report ready.");
      }
    }

    if (nextIncidents.length > 0) queueNewIncidentAlerts(nextIncidents);
    previousLogCount.current = logs.length;

    const lines = nextIncidents.slice(0, 8).map<SocConsoleLine>((incident) => ({
      id: `incident-${incident.incidentId}`,
      timestamp: incident.startTime,
      message: `${incident.attackType} detected from ${incident.attackerIp}`,
      severity: incident.severity
    }));
    setConsoleLines(lines);
  };

  async function clearAllEvents() {
    await fetch("/api/website-logs", { method: "DELETE" });
    setEvents([]);
    setWebsiteIncidents([]);
    setUploadedAnalysis(null);
    setAlertIncident(null);
    setConsoleLines([]);
    previousLogCount.current = 0;
    seenAlertIds.current.clear();
    setTelemetryStatus(EMPTY_STATUS);
    setToast("Website telemetry cleared");
  }

  async function dismissCurrentIncidents() {
    setAlertIncident(null);
    seenAlertIds.current.clear();
    setWebsiteIncidents([]);
    setUploadedAnalysis(null);
    setTelemetryStatus(events.length > 0 ? "Analyzing website telemetry..." : EMPTY_STATUS);
    setToast("Current incident view cleared");
  }

  async function resetDashboard() {
    await fetch("/api/reset-dashboard", { method: "POST" });
    clearBrowserCache();
    setEvents([]);
    setWebsiteIncidents([]);
    setUploadedAnalysis(null);
    setBlockedIps([]);
    setConsoleLines([]);
    setAlertIncident(null);
    previousLogCount.current = 0;
    seenAlertIds.current.clear();
    setTelemetryStatus(EMPTY_STATUS);
    setToast("SafeQB dashboard reset");
  }

  async function clearLocalCache() {
    clearBrowserCache();
    setToast("SafeQB local cache cleared");
  }

  async function loadDemoScenario() {
    setToast("Use the simulator to run a connected bank demo");
  }

  async function blockIp(incident: DetectedIncident) {
    await fetch("/api/block-ip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ip: incident.attackerIp,
        reason: `${incident.attackType} containment`,
        attackType: incident.attackType,
        severity: incident.severity
      })
    });
    setToast(`IP ${incident.attackerIp} blocked`);
    await refreshData();
  }

  async function unblockIp(ip: string) {
    await fetch(`/api/blocked-ips/${encodeURIComponent(ip)}`, { method: "DELETE" });
    setToast(`IP ${ip} unblocked`);
    await refreshData();
  }

  function setUploadedLogAnalysis(result: LogAnalysisResult | null) {
    setUploadedAnalysis(result);
    setAlertIncident(null);
    clearBrowserCache();
    if (result) {
      localStorage.setItem("safeqb-analysis", JSON.stringify(result));
      setTelemetryStatus("Uploaded log analysis completed.");
      queueNewIncidentAlerts(logAnalysisToIncidents(result));
    } else {
      setTelemetryStatus(events.length > 0 ? "Analyzing website telemetry..." : EMPTY_STATUS);
    }
  }

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 500);
    return () => clearInterval(interval);
  }, [muted, uploadedAnalysis]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(formatClock(new Date())), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    document.body.classList.toggle("severe-mode", hasSevere);
    return () => document.body.classList.remove("severe-mode");
  }, [hasSevere]);

  const value = useMemo<SocLiveContextValue>(() => ({
    events,
    incidents,
    blockedIps,
    consoleLines,
    telemetryStatus,
    muted,
    toggleMute: () => setMuted((current) => !current),
    currentTime,
    hasSevere,
    threatLevel,
    refreshData,
    blockIp,
    unblockIp,
    dismissCurrentIncidents,
    resetDashboard,
    clearAllEvents,
    clearLocalCache,
    loadDemoScenario,
    setUploadedLogAnalysis,
    toast,
    clearToast: () => setToast(null)
  }), [events, incidents, blockedIps, consoleLines, telemetryStatus, muted, currentTime, hasSevere, threatLevel, toast]);

  return (
    <SocLiveContext.Provider value={value}>
      <div className={`min-h-screen ${hasSevere ? "bg-black/80" : ""}`}>
        {hasSevere ? <div className="scan-line" /> : null}
        <div className="lg:grid lg:grid-cols-[18rem_1fr]">
          <Sidebar />
          <div className="min-h-screen px-6 py-6 lg:px-8">
            <TopStatusBar />
            {hasSevere ? (
              <div className="severe-pulse mb-6 rounded-3xl border border-red-500/70 bg-red-950/75 px-5 py-4 text-sm font-semibold uppercase tracking-[0.24em] text-red-200">
                SafeQB SOC - Severe Attack Active on SQB Digital Bank Demo
              </div>
            ) : null}
            {children}
          </div>
        </div>
        <AlertModal incident={alertIncident} muted={muted} onMute={() => setMuted(true)} onDismiss={() => setAlertIncident(null)} onBlockIp={blockIp} />
        {toast ? (
          <div className="fixed bottom-6 right-6 z-50 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
            {toast}
          </div>
        ) : null}
      </div>
    </SocLiveContext.Provider>
  );
}
