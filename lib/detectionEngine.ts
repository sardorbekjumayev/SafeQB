import { DetectedIncident, IncidentPhase, LiveAttackType, SecurityEvent, Severity } from "@/types/security";
import { durationBetween, highestSeverity, safeDecodeURIComponent, severityScore } from "@/lib/utils";

const SQL_PATTERNS = [
  { label: "UNION SELECT", test: /union\s+select|SQLI_PATTERN_UNION/i },
  { label: "OR 1=1", test: /or\s+1\s*=\s*1|SQLI_PATTERN_OR/i },
  { label: "DROP TABLE", test: /drop\s+table/i },
  { label: "INFORMATION_SCHEMA", test: /information_schema/i },
  { label: "SLEEP/BENCHMARK", test: /sleep\s*\(|benchmark\s*\(/i },
  { label: "SELECT *", test: /select\s+\*/i },
  { label: "INSERT INTO", test: /insert\s+into/i },
  { label: "DELETE FROM", test: /delete\s+from/i },
  { label: "UPDATE SET", test: /update\s+set/i },
  { label: "COMMENT", test: /--|\/\*/i },
  { label: "QUOTE", test: /%27|'/i },
  { label: "CHAR/CONCAT", test: /char\s*\(|concat\s*\(/i }
];

const BOT_USER_AGENT = /python|requests|curl|bot|scanner|masscan|sqlmap/i;
const SENSITIVE_KEYWORDS = ["export", "clients", "accounts", "transactions", "cards", "list", "download", "statement", "profile"];

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

function mostCommon(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? values[0] ?? "";
}

function sortEvents(events: SecurityEvent[]) {
  return [...events].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function eventSeverity(events: SecurityEvent[], fallback: Severity) {
  const hinted = events.map((event) => event.severityHint).filter(Boolean) as Severity[];
  return hinted.length > 0 ? highestSeverity(hinted) : fallback;
}

function credentialSeverity(events: SecurityEvent[], failedEvents: SecurityEvent[]): Severity {
  const successAfterFailures = failedEvents.length >= 5 && events.some((event) => event.statusCode === 200);
  if (events.length > 300 || successAfterFailures) return "Severe";
  if (events.length > 100) return "High";
  return "Medium";
}

function sqlSeverity(events: SecurityEvent[], payloads: string[]): Severity {
  if ((payloads.includes("DROP TABLE") || payloads.includes("INFORMATION_SCHEMA")) && events.length > 20) return "Severe";
  if (events.length >= 5) return "High";
  return "Medium";
}

function exfilSeverity(totalBytes: number): Severity {
  if (totalBytes >= 10_000_000) return "Severe";
  if (totalBytes >= 1_000_000) return "High";
  return "Medium";
}

function recommendedActions(type: DetectedIncident["attackType"]) {
  if (type === "Credential Stuffing") {
    return [
      "Block attacker IP",
      "Enable rate limiting on login endpoints",
      "Force MFA for affected accounts",
      "Check successful logins from attacker IP",
      "Rotate compromised credentials",
      "Add bot detection rule"
    ];
  }
  if (type === "SQL Injection") {
    return [
      "Block attacker IP",
      "Add WAF rule for detected payloads",
      "Patch vulnerable endpoint",
      "Review backend query parameterization",
      "Check database logs",
      "Run integrity check"
    ];
  }
  if (type === "Data Exfiltration") {
    return [
      "Block attacker IP immediately",
      "Revoke active sessions and tokens",
      "Disable export endpoint temporarily",
      "Identify affected records",
      "Notify incident response team",
      "Start regulatory reporting workflow if needed"
    ];
  }
  return [
    "Emergency containment",
    "Block attacker IP",
    "Rotate tokens",
    "Freeze suspicious sessions",
    "Review full attack chain",
    "Export SOC report",
    "Start post-incident investigation"
  ];
}

function buildIncident(
  attackType: DetectedIncident["attackType"],
  attackerIp: string,
  events: SecurityEvent[],
  severity: Severity,
  rules: string[],
  whyDetected: string,
  timeline: IncidentPhase[]
): DetectedIncident {
  const sorted = sortEvents(events);
  const startTime = sorted[0]?.timestamp ?? new Date().toISOString();
  const endTime = sorted[sorted.length - 1]?.timestamp ?? startTime;
  const successfulRequests = sorted.filter((event) => event.statusCode === 200).length;
  const failedRequests = sorted.length - successfulRequests;
  const totalBytesTransferred = sorted.reduce((sum, event) => sum + event.responseSize, 0);
  const estimatedStolenBytes =
    attackType === "Data Exfiltration" || attackType === "Combined Attack Chain"
      ? sorted
          .filter((event) => event.statusCode === 200 && SENSITIVE_KEYWORDS.some((keyword) => event.endpoint.toLowerCase().includes(keyword)))
          .reduce((sum, event) => sum + event.responseSize, 0)
      : 0;
  const confidenceScore = Math.min(
    99,
    Math.max(
      55,
      45 +
        rules.length * 8 +
        Math.min(24, Math.round(sorted.length / 2)) +
        Math.min(18, Math.round(estimatedStolenBytes / (1024 * 1024))) +
        severityScore(severity) * 4
    )
  );

  return {
    incidentId: `${attackType}-${attackerIp}-${startTime}`,
    attackType,
    attackerIp,
    startTime,
    endTime,
    duration: durationBetween(startTime, endTime),
    requestCount: sorted.length,
    successfulRequests,
    failedRequests,
    totalBytesTransferred,
    estimatedStolenBytes,
    affectedEndpoints: unique(sorted.map((event) => event.endpoint)).slice(0, 8),
    severity,
    confidenceScore,
    detectionRulesTriggered: rules,
    whyDetected,
    recommendedActions: recommendedActions(attackType),
    timeline,
    status: "Active",
    blocked: false
  };
}

function sqlPayloads(event: SecurityEvent) {
  const decoded = safeDecodeURIComponent(`${event.endpoint} ${event.payloadSignature}`).toLowerCase();
  return SQL_PATTERNS.filter((pattern) => pattern.test.test(decoded)).map((pattern) => pattern.label);
}

function isSensitiveEvent(event: SecurityEvent) {
  const endpoint = event.endpoint.toLowerCase();
  return event.statusCode === 200 && SENSITIVE_KEYWORDS.some((keyword) => endpoint.includes(keyword));
}

function groupByIp(events: SecurityEvent[]) {
  const grouped = new Map<string, SecurityEvent[]>();
  for (const event of events) {
    if (event.attackType === "Normal Traffic") continue;
    const list = grouped.get(event.attackerIp) ?? [];
    list.push(event);
    grouped.set(event.attackerIp, list);
  }
  return grouped;
}

export function detectLiveSimulationIncidents(events: SecurityEvent[]) {
  const incidents: DetectedIncident[] = [];

  for (const [attackerIp, ipEvents] of groupByIp(events).entries()) {
    const sorted = sortEvents(ipEvents);

    const credentialEvents = sorted.filter((event) => event.endpoint.toLowerCase().includes("login"));
    const credentialFailures = credentialEvents.filter((event) => [400, 401, 403, 404, 429].includes(event.statusCode));
    const credentialFailedRate = credentialFailures.length / Math.max(credentialEvents.length, 1);
    const credentialBotUa = credentialEvents.some((event) => BOT_USER_AGENT.test(event.userAgent));
    const credentialTriggered = credentialEvents.length >= 5 && (credentialFailedRate >= 0.5 || credentialBotUa);

    const sqliEvents = sorted.filter((event) => event.attackType === "SQL Injection" || sqlPayloads(event).length > 0);
    const payloads = unique(sqliEvents.flatMap(sqlPayloads));
    const sqliTriggered = sqliEvents.length >= 2;

    const exfilEvents = sorted.filter(isSensitiveEvent);
    const exfilBytes = exfilEvents.reduce((sum, event) => sum + event.responseSize, 0);
    const exfilTriggered = exfilEvents.length >= 5 && exfilBytes >= 50_000;

    const triggeredTypes = [credentialTriggered, sqliTriggered, exfilTriggered].filter(Boolean).length;
    const phases: IncidentPhase[] = [];

    if (credentialTriggered) {
      const severity = eventSeverity(credentialEvents, credentialSeverity(credentialEvents, credentialFailures));
      phases.push({
        name: "Credential Stuffing",
        startTime: credentialEvents[0].timestamp,
        endTime: credentialEvents[credentialEvents.length - 1].timestamp,
        requestCount: credentialEvents.length,
        endpoint: mostCommon(credentialEvents.map((event) => event.endpoint)),
        result: `${credentialFailures.length} failed login attempts`,
        severity
      });
      incidents.push(
        buildIncident(
          "Credential Stuffing",
          attackerIp,
          credentialEvents,
          severity,
          [
            "At least 5 login events from the same IP",
            `Failed login rate ${Math.round(credentialFailedRate * 100)}%`,
            credentialBotUa ? "Bot-like user agent observed" : "Repeated login failures observed"
          ],
          "SafeQB observed repeated failed login telemetry from one source IP.",
          [phases[phases.length - 1]]
        )
      );
    }

    if (sqliTriggered) {
      const severity = eventSeverity(sqliEvents, sqlSeverity(sqliEvents, payloads));
      phases.push({
        name: "SQL Injection",
        startTime: sqliEvents[0].timestamp,
        endTime: sqliEvents[sqliEvents.length - 1].timestamp,
        requestCount: sqliEvents.length,
        endpoint: unique(sqliEvents.map((event) => event.endpoint)).join(", "),
        result: payloads.length ? payloads.join(", ") : "SQL injection signature events",
        severity
      });
      incidents.push(
        buildIncident(
          "SQL Injection",
          attackerIp,
          sqliEvents,
          severity,
          [
            "At least 2 SQL injection signature events",
            payloads.length ? `Payloads observed: ${payloads.join(", ")}` : "Safe simulated SQLi signature observed",
            "Repeated query endpoint abuse from one IP"
          ],
          "SafeQB observed repeated SQL injection telemetry from the same attacker IP.",
          [phases[phases.length - 1]]
        )
      );
    }

    if (exfilTriggered) {
      const severity = eventSeverity(exfilEvents, exfilSeverity(exfilBytes));
      phases.push({
        name: "Data Exfiltration",
        startTime: exfilEvents[0].timestamp,
        endTime: exfilEvents[exfilEvents.length - 1].timestamp,
        requestCount: exfilEvents.length,
        endpoint: unique(exfilEvents.map((event) => event.endpoint)).slice(0, 5).join(", "),
        result: `${exfilBytes} bytes transferred`,
        severity
      });
      incidents.push(
        buildIncident(
          "Data Exfiltration",
          attackerIp,
          exfilEvents,
          severity,
          [
            "At least 5 successful sensitive endpoint events",
            "Total response size at least 50000 bytes",
            `Total bytes transferred: ${exfilBytes}`
          ],
          "SafeQB observed repeated successful sensitive data downloads from one source IP.",
          [phases[phases.length - 1]]
        )
      );
    }

    if (triggeredTypes >= 2) {
      const chainEvents = [
        ...(credentialTriggered ? credentialEvents : []),
        ...(sqliTriggered ? sqliEvents : []),
        ...(exfilTriggered ? exfilEvents : [])
      ];
      const chainSeverity = eventSeverity(chainEvents, exfilTriggered ? exfilSeverity(exfilBytes) : "High");
      incidents.push(
        buildIncident(
          "Combined Attack Chain",
          attackerIp,
          chainEvents,
          chainSeverity,
          [
            "Same IP crossed at least two live attack thresholds",
            credentialTriggered ? "Credential stuffing threshold exceeded" : "Credential stuffing threshold pending",
            sqliTriggered ? "SQL injection threshold exceeded" : "SQL injection threshold pending",
            exfilTriggered ? "Data exfiltration threshold exceeded" : "Data exfiltration threshold pending"
          ],
          "SafeQB correlated multiple attack phases from the same source IP.",
          phases
        )
      );
    }
  }

  const uniqueIncidents = new Map<string, DetectedIncident>();
  for (const incident of incidents) uniqueIncidents.set(incident.incidentId, incident);

  return [...uniqueIncidents.values()].sort((a, b) => {
    const diff = severityScore(b.severity) - severityScore(a.severity);
    if (diff !== 0) return diff;
    return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
  });
}

export function detectIncidents(events: SecurityEvent[]) {
  return detectLiveSimulationIncidents(events);
}
