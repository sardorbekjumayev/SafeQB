import { DetectedLogAttack, LogAnalysisResult, ParsedLogEvent, Severity } from "@/types/security";
import { formatIsoLocal, humanDurationFromSeconds, safeDecodeURIComponent } from "@/lib/utils";
import { parseNginxLogText } from "@/lib/nginxLogParser";

const BOT_USER_AGENT = /python|requests|curl|bot|scanner|masscan|sqlmap/i;

const SQL_PATTERNS = [
  { label: "UNION SELECT", test: /union\s+select/i },
  { label: "OR 1=1", test: /or\s+1\s*=\s*1/i },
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

const SENSITIVE_ENDPOINT_KEYWORDS = [
  "export",
  "clients",
  "accounts",
  "transactions",
  "cards",
  "list",
  "download",
  "statement",
  "profile"
];

function groupBy<T>(values: T[], keyFn: (value: T) => string) {
  const grouped = new Map<string, T[]>();
  for (const value of values) {
    const key = keyFn(value);
    const list = grouped.get(key) ?? [];
    list.push(value);
    grouped.set(key, list);
  }
  return grouped;
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

function sortEvents(events: ParsedLogEvent[]) {
  return [...events].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function mostCommon(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? values[0] ?? "";
}

function safeDecode(value: string) {
  return safeDecodeURIComponent(value);
}

function buildAttack(
  attackType: DetectedLogAttack["attackType"],
  ip: string,
  events: ParsedLogEvent[],
  severity: Severity,
  payloads: string[] | undefined,
  evidence: string[],
  recommendedActions: string[]
): DetectedLogAttack {
  const sorted = sortEvents(events);
  const startTime = sorted[0]?.timestamp ?? new Date().toISOString();
  const endTime = sorted[sorted.length - 1]?.timestamp ?? startTime;
  const durationSeconds = Math.max(0, Math.round((new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000));
  const totalBytes = sorted.reduce((sum, event) => sum + event.responseSize, 0);
  const confidence = Math.min(
    99,
    Math.max(60, 52 + evidence.length * 7 + Math.min(24, Math.round(sorted.length / 20)) + (payloads?.length ?? 0) * 3)
  );

  return {
    id: `${attackType}-${ip}-${startTime}`,
    attackType,
    ip,
    startTime: formatIsoLocal(startTime),
    endTime: formatIsoLocal(endTime),
    durationSeconds,
    durationHuman: humanDurationFromSeconds(durationSeconds),
    requestCount: sorted.length,
    endpoints: unique(sorted.map((event) => event.path)).slice(0, 8),
    payloads,
    totalBytes,
    severity,
    confidence,
    evidence,
    recommendedActions
  };
}

function detectCredentialStuffing(byIp: Map<string, ParsedLogEvent[]>) {
  const attacks: DetectedLogAttack[] = [];

  for (const [ip, events] of byIp.entries()) {
    const sorted = sortEvents(events);
    const loginEvents = sorted.filter((event) => event.path.toLowerCase().includes("login"));
    if (loginEvents.length === 0) continue;

    const failedLoginEvents = loginEvents.filter((event) => [400, 401, 403, 404, 429].includes(event.statusCode));
    const failedRate = failedLoginEvents.length / Math.max(loginEvents.length, 1);
    const botUA = loginEvents.some((event) => BOT_USER_AGENT.test(event.userAgent));
    const start = new Date(loginEvents[0].timestamp).getTime();
    const end = new Date(loginEvents[loginEvents.length - 1].timestamp).getTime();
    const durationSeconds = Math.max((end - start) / 1000, 1);
    const requestRate = loginEvents.length / durationSeconds;
    const successfulAfterFailures = failedLoginEvents.length >= 10 && loginEvents.some((event) => event.statusCode === 200);

    const detected =
      (loginEvents.length >= 20 && failedRate >= 0.6) ||
      (loginEvents.length >= 10 && botUA && failedRate >= 0.5) ||
      (requestRate >= 1.5 && loginEvents.length >= 10);

    if (!detected) continue;

    const severity: Severity = successfulAfterFailures || loginEvents.length > 300 ? "Severe" : loginEvents.length > 100 ? "High" : "Medium";
    attacks.push(
      buildAttack(
        "Credential Stuffing",
        ip,
        loginEvents,
        severity,
        undefined,
        [
          `Login requests: ${loginEvents.length}`,
          `Failed authentication rate: ${Math.round(failedRate * 100)}%`,
          `Request rate: ${requestRate.toFixed(2)} per second`,
          botUA ? "Bot-like user agent observed" : "Browser-like user agent observed"
        ],
        [
          "Block attacker IP",
          "Enable rate limiting on login endpoints",
          "Force MFA for affected accounts",
          "Check successful logins from attacker IP",
          "Rotate compromised credentials",
          "Add bot detection rule"
        ]
      )
    );
  }

  return attacks;
}

function sqlPayloads(event: ParsedLogEvent) {
  const decoded = safeDecode(event.url).toLowerCase();
  return SQL_PATTERNS.filter((pattern) => pattern.test.test(decoded)).map((pattern) => pattern.label);
}

function detectSqlInjection(byIp: Map<string, ParsedLogEvent[]>) {
  const attacks: DetectedLogAttack[] = [];

  for (const [ip, events] of byIp.entries()) {
    const sorted = sortEvents(events);
    const sqliEvents = sorted.filter((event) => sqlPayloads(event).length > 0);
    if (sqliEvents.length < 3) continue;

    const payloads = unique(sqliEvents.flatMap(sqlPayloads));
    const severity: Severity =
      (payloads.includes("DROP TABLE") || payloads.includes("INFORMATION_SCHEMA")) && sqliEvents.length > 20
        ? "Severe"
        : sqliEvents.length >= 5
          ? "High"
          : "Medium";

    attacks.push(
      buildAttack(
        "SQL Injection",
        ip,
        sqliEvents,
        severity,
        payloads,
        [
          `SQL injection signature events: ${sqliEvents.length}`,
          `Payloads observed: ${payloads.join(", ")}`,
          `Endpoints: ${unique(sqliEvents.map((event) => event.path)).join(", ")}`
        ],
        [
          "Block attacker IP",
          "Add WAF rule for detected payloads",
          "Patch vulnerable endpoint",
          "Review backend query parameterization",
          "Check database logs",
          "Run integrity check"
        ]
      )
    );
  }

  return attacks;
}

function detectDataExfiltration(byIp: Map<string, ParsedLogEvent[]>) {
  const attacks: DetectedLogAttack[] = [];

  for (const [ip, events] of byIp.entries()) {
    const sorted = sortEvents(events);
    const sensitive200 = sorted.filter(
      (event) =>
        event.statusCode === 200 &&
        SENSITIVE_ENDPOINT_KEYWORDS.some((keyword) => event.path.toLowerCase().includes(keyword))
    );
    if (sensitive200.length === 0) continue;

    const totalBytes = sensitive200.reduce((sum, event) => sum + event.responseSize, 0);
    const uniqueSensitiveEndpoints = unique(sensitive200.map((event) => event.path));
    const hasExportEndpoint = uniqueSensitiveEndpoints.some((endpoint) => endpoint.toLowerCase().includes("export"));

    const detected =
      (sensitive200.length >= 30 && totalBytes >= 1_000_000) ||
      (sensitive200.length >= 10 && totalBytes >= 500_000 && hasExportEndpoint);

    if (!detected) continue;

    const severity: Severity = totalBytes >= 10_000_000 ? "Severe" : totalBytes >= 1_000_000 ? "High" : "Medium";
    attacks.push(
      buildAttack(
        "Data Exfiltration",
        ip,
        sensitive200,
        severity,
        undefined,
        [
          `Sensitive successful requests: ${sensitive200.length}`,
          `Total bytes transferred: ${totalBytes}`,
          `Endpoints: ${uniqueSensitiveEndpoints.slice(0, 5).join(", ")}`
        ],
        [
          "Block attacker IP immediately",
          "Revoke active sessions and tokens",
          "Disable export endpoint temporarily",
          "Identify affected records",
          "Notify incident response team",
          "Start regulatory reporting workflow if needed"
        ]
      )
    );
  }

  return attacks;
}

function pickAttack(attacks: DetectedLogAttack[], type: DetectedLogAttack["attackType"]) {
  return attacks
    .filter((attack) => attack.attackType === type)
    .sort((a, b) => b.requestCount - a.requestCount || b.totalBytes - a.totalBytes)[0];
}

export function analyzeParsedEvents(parsed: ParsedLogEvent[], fileName?: string, totalLines = parsed.length): LogAnalysisResult {
  const byIp = groupBy(parsed, (event) => event.ip);
  const attacks = [
    ...detectCredentialStuffing(byIp),
    ...detectSqlInjection(byIp),
    ...detectDataExfiltration(byIp)
  ];
  const uniqueAttacks = [...new Map(attacks.map((attack) => [attack.id, attack])).values()];

  return {
    fileName,
    totalLines,
    parsedEvents: parsed.length,
    suspiciousIps: new Set(uniqueAttacks.map((attack) => attack.ip)).size,
    totalStolenBytes: uniqueAttacks
      .filter((attack) => attack.attackType === "Data Exfiltration")
      .reduce((sum, attack) => sum + attack.totalBytes, 0),
    attacks: uniqueAttacks,
    parsed,
    generatedAt: new Date().toISOString()
  };
}

export function analyzeLogFile(logText: string, fileName?: string): LogAnalysisResult {
  const totalLines = logText.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
  const parsed = parseNginxLogText(logText);
  return analyzeParsedEvents(parsed, fileName, totalLines);
}

export function formatReferenceStyleResult(result: LogAnalysisResult) {
  const credential = pickAttack(result.attacks, "Credential Stuffing");
  const sqli = pickAttack(result.attacks, "SQL Injection");
  const exfil = pickAttack(result.attacks, "Data Exfiltration");

  return `KEYES STYLE RESULT
====================================
1. Credential Stuffing:
${credential ? `   IP: ${credential.ip}
   Boshlanish: ${credential.startTime}
   Tugash: ${credential.endTime}
   Davomiylik: ${credential.durationHuman}
   So'rovlar: ${credential.requestCount}
   Endpoint: ${mostCommon(credential.endpoints)}` : "   Not detected"}

2. SQL Injection:
${sqli ? `   IP: ${sqli.ip}
   Boshlanish: ${sqli.startTime}
   Tugash: ${sqli.endTime}
   Davomiylik: ${sqli.durationHuman}
   So'rovlar: ${sqli.requestCount}
   Payloadlar: ${(sqli.payloads ?? []).join(", ") || "Unknown"}` : "   Not detected"}

3. Data Exfiltration:
${exfil ? `   IP: ${exfil.ip}
   Boshlanish: ${exfil.startTime}
   Tugash: ${exfil.endTime}
   Davomiylik: ${exfil.durationHuman}
   So'rovlar: ${exfil.requestCount}
   Jami hajm: ${exfil.totalBytes} bayt
   Endpoint: ${exfil.endpoints.slice(0, 5).join(", ")}` : "   Not detected"}`;
}
