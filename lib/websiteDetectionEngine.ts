import { DetectedIncident, IncidentPhase, LiveAttackType, Severity, WebsiteLogEvent } from "@/types/security";
import { durationBetween, highestSeverity, severityScore } from "@/lib/utils";
import { getBlockedIps } from "@/lib/websiteLogStore";

const SQLI_SIGNATURES = [
  "SQLI_UNION_SELECT",
  "SQLI_UNION_SELECT_TEST",
  "SQLI_OR_TRUE",
  "SQLI_OR_TRUE_TEST",
  "SQLI_DROP_TABLE",
  "SQLI_DROP_TABLE_TEST",
  "union select",
  "or 1=1",
  "drop table"
];

const EXFIL_ENDPOINTS = [
  "/api/bank/clients-export",
  "/api/bank/transactions-export",
  "/api/bank/accounts-list"
];

function groupByIp(logs: WebsiteLogEvent[]) {
  const map = new Map<string, WebsiteLogEvent[]>();
  for (const log of logs) {
    const list = map.get(log.ip) ?? [];
    list.push(log);
    map.set(log.ip, list);
  }
  return map;
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

function sortLogs(logs: WebsiteLogEvent[]) {
  return [...logs].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function botLike(logs: WebsiteLogEvent[]) {
  return logs.some((log) => /python|requests|curl|bot|scanner|masscan|sqlmap|wget|safeqb-simulator/i.test(log.userAgent));
}

function severityByCount(count: number): Severity {
  if (count >= 40) return "Severe";
  if (count >= 20) return "High";
  if (count >= 10) return "Medium";
  return "Low";
}

function exfilSeverity(bytes: number): Severity {
  if (bytes > 10_000_000) return "Severe";
  if (bytes >= 1_000_000) return "High";
  return "Medium";
}

function recommendedActions(type: DetectedIncident["attackType"]) {
  if (type === "Credential Stuffing") {
    return ["Block IP", "Rate limit login", "Force MFA", "Lock affected accounts", "Review successful login attempts"];
  }
  if (type === "SQL Injection") {
    return ["Block IP", "Add WAF rule", "Patch query validation", "Use parameterized queries", "Review DB logs"];
  }
  if (type === "Data Exfiltration") {
    return ["Block IP", "Revoke session/token", "Disable export temporarily", "Identify affected fake records", "Start incident response workflow"];
  }
  return ["Block IP", "Contain active session", "Review full timeline", "Export SOC report"];
}

function buildIncident(
  attackType: DetectedIncident["attackType"],
  ip: string,
  logs: WebsiteLogEvent[],
  severity: Severity,
  evidence: string[],
  payloads: string[] = [],
  phases: IncidentPhase[] = []
): DetectedIncident {
  const sorted = sortLogs(logs);
  const startTime = sorted[0]?.timestamp ?? new Date().toISOString();
  const endTime = sorted[sorted.length - 1]?.timestamp ?? startTime;
  const totalBytes = sorted.reduce((sum, log) => sum + log.responseSize, 0);
  const stolenBytes = attackType === "Data Exfiltration" || attackType === "Combined Attack Chain"
    ? sorted.filter((log) => EXFIL_ENDPOINTS.includes(log.endpoint) && log.statusCode === 200).reduce((sum, log) => sum + log.responseSize, 0)
    : 0;
  const blocked = getBlockedIps().some((entry) => entry.ip === ip);
  const endpoints = unique(sorted.map((log) => log.endpoint));
  const timeline: IncidentPhase[] = phases.length > 0
    ? phases
    : [{
        name: attackType === "Combined Attack Chain" ? "Data Exfiltration" : attackType as LiveAttackType,
        startTime,
        endTime,
        requestCount: sorted.length,
        endpoint: endpoints.join(", "),
        result: payloads.length ? payloads.join(", ") : `${totalBytes} bytes observed`,
        severity
      }];

  const confidence = Math.min(99, 58 + evidence.length * 8 + severityScore(severity) * 7 + Math.min(18, sorted.length));
  const incidentId = `${attackType}-${ip}-${startTime}`;
  const duration = durationBetween(startTime, endTime);

  return {
    id: incidentId,
    incidentId,
    attackType,
    attackerIp: ip,
    startTime,
    endTime,
    durationHuman: duration,
    duration,
    requestCount: sorted.length,
    successfulRequests: sorted.filter((log) => log.statusCode >= 200 && log.statusCode < 300).length,
    failedRequests: sorted.filter((log) => log.statusCode >= 400).length,
    totalBytes,
    stolenBytes,
    totalBytesTransferred: totalBytes,
    estimatedStolenBytes: stolenBytes,
    endpoints,
    affectedEndpoints: endpoints,
    payloads,
    severity,
    confidence,
    confidenceScore: confidence,
    evidence,
    detectionRulesTriggered: evidence,
    whyDetected: evidence.join(". "),
    recommendedActions: recommendedActions(attackType),
    timeline,
    status: blocked ? "Contained" : "Active",
    blocked
  };
}

export function detectWebsiteIncidents(logs: WebsiteLogEvent[]) {
  const incidents: DetectedIncident[] = [];

  for (const [ip, ipLogs] of groupByIp(logs).entries()) {
    const phases: IncidentPhase[] = [];
    const credentialLogs = sortLogs(ipLogs.filter((log) => log.endpoint === "/api/bank/login"));
    const failedCredentialLogs = credentialLogs.filter((log) => [401, 403].includes(log.statusCode));
    const credentialFailureRate = failedCredentialLogs.length / Math.max(credentialLogs.length, 1);
    const credentialDurationSeconds = credentialLogs.length > 1
      ? Math.max(1, (new Date(credentialLogs[credentialLogs.length - 1].timestamp).getTime() - new Date(credentialLogs[0].timestamp).getTime()) / 1000)
      : 1;
    const credentialFrequency = credentialLogs.length / credentialDurationSeconds;
    const credentialDetected =
      credentialLogs.length >= 5 &&
      credentialFailureRate >= 0.5 &&
      (botLike(credentialLogs) || credentialFrequency >= 0.05);

    if (credentialDetected) {
      const severity = severityByCount(credentialLogs.length);
      phases.push({
        name: "Credential Stuffing",
        startTime: credentialLogs[0].timestamp,
        endTime: credentialLogs[credentialLogs.length - 1].timestamp,
        requestCount: credentialLogs.length,
        endpoint: "/api/bank/login",
        result: `${failedCredentialLogs.length} failed login responses`,
        severity
      });
      incidents.push(buildIncident("Credential Stuffing", ip, credentialLogs, severity, [
        `${credentialLogs.length} login requests`,
        `${Math.round(credentialFailureRate * 100)}% failed responses`,
        botLike(credentialLogs) ? "Bot-like simulator user agent" : "High frequency login pattern"
      ]));
    }

    const sqliMatches = sortLogs(ipLogs.filter((log) => {
      const haystack = `${log.query ?? ""} ${log.endpoint} ${(log.attackIndicators ?? []).join(" ")}`.toLowerCase();
      return SQLI_SIGNATURES.some((signature) => haystack.includes(signature.toLowerCase()));
    }));
    const payloads = unique(sqliMatches.flatMap((log) =>
      [
        ...(log.attackIndicators ?? []).filter((indicator) => indicator.startsWith("SQLI_")),
        ...SQLI_SIGNATURES.filter((signature) => `${log.query ?? ""} ${log.endpoint}`.toLowerCase().includes(signature.toLowerCase()))
      ]
    ));

    if (sqliMatches.length >= 2) {
      const severePayload = payloads.some((payload) => /drop_table|drop table/i.test(payload));
      const severity: Severity = severePayload || sqliMatches.length >= 15 ? "Severe" : sqliMatches.length >= 5 ? "High" : "Medium";
      phases.push({
        name: "SQL Injection",
        startTime: sqliMatches[0].timestamp,
        endTime: sqliMatches[sqliMatches.length - 1].timestamp,
        requestCount: sqliMatches.length,
        endpoint: "/api/bank/customer-search",
        result: payloads.join(", "),
        severity
      });
      incidents.push(buildIncident("SQL Injection", ip, sqliMatches, severity, [
        `${sqliMatches.length} customer-search requests with SQLi test signatures`,
        `Payloads: ${payloads.join(", ")}`
      ], payloads));
    }

    const exfilLogs = sortLogs(ipLogs.filter((log) => EXFIL_ENDPOINTS.includes(log.endpoint) && log.statusCode === 200));
    const stolenBytes = exfilLogs.reduce((sum, log) => sum + log.responseSize, 0);
    if (exfilLogs.length >= 5) {
      const severity = exfilSeverity(stolenBytes);
      phases.push({
        name: "Data Exfiltration",
        startTime: exfilLogs[0].timestamp,
        endTime: exfilLogs[exfilLogs.length - 1].timestamp,
        requestCount: exfilLogs.length,
        endpoint: unique(exfilLogs.map((log) => log.endpoint)).join(", "),
        result: `${stolenBytes} bytes exported`,
        severity
      });
      incidents.push(buildIncident("Data Exfiltration", ip, exfilLogs, severity, [
        `${exfilLogs.length} successful export/list responses`,
        `${stolenBytes} response bytes from sensitive endpoints`
      ]));
    }

    if (phases.length >= 2) {
      const phaseNames = unique(phases.map((phase) => phase.name));
      const chainLogs = sortLogs(ipLogs.filter((log) => {
        if (phaseNames.includes("Credential Stuffing") && log.endpoint === "/api/bank/login") return true;
        if (phaseNames.includes("SQL Injection") && log.endpoint === "/api/bank/customer-search") return true;
        if (phaseNames.includes("Data Exfiltration") && EXFIL_ENDPOINTS.includes(log.endpoint)) return true;
        return false;
      }));
      const severity: Severity = phaseNames.includes("Data Exfiltration") ? "Severe" : highestSeverity(phases.map((phase) => phase.severity));
      incidents.push(buildIncident("Combined Attack Chain", ip, chainLogs, severity, [
        `${phaseNames.length} attack phases correlated from the same IP`,
        `Phases: ${phaseNames.join(", ")}`
      ], [], phases));
    }
  }

  return incidents.sort((a, b) => {
    const diff = severityScore(b.severity) - severityScore(a.severity);
    if (diff !== 0) return diff;
    return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
  });
}
