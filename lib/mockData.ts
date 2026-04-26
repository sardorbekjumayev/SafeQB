import {
  AttackIntensity,
  AttackType,
  LiveAttackType,
  SecurityEvent,
  Severity,
  SimulatorScenarioInput
} from "@/types/security";
import { clamp, randomInt, randomIp, timestampSpread } from "@/lib/utils";

export const attackerIps = [
  "91.240.118.172",
  "103.76.120.88",
  "178.128.42.19",
  "212.83.146.233",
  "198.51.100.24",
  "203.0.113.77"
];

const ENDPOINTS = [
  "/api/v1/login",
  "/api/v1/customer/search",
  "/api/v1/accounts",
  "/api/v1/cards",
  "/api/v1/clients/export",
  "/transactions/export",
  "/accounts/list",
  "/api/v1/profile",
  "/api/v1/statements/download"
];

const USER_AGENTS = [
  "python-requests/2.28.0",
  "curl/8.0.1",
  "Mozilla/5.0",
  "Botnet-Agent",
  "sqlmap/1.7",
  "SafeQB-Simulated-Browser"
];

const SQL_PAYLOADS = [
  { signature: "SQLI_PATTERN_UNION_SELECT", query: "q=%27%20UNION%20SELECT%20account_id,balance%20FROM%20accounts--" },
  { signature: "SQLI_PATTERN_OR_TRUE", query: "q=%27%20OR%201%3D1--" },
  { signature: "SQLI_PATTERN_INFORMATION_SCHEMA", query: "q=%27%20UNION%20SELECT%20table_name%20FROM%20information_schema.tables--" },
  { signature: "SQLI_PATTERN_SLEEP", query: "q=%27%20OR%20SLEEP(2)--" }
];

function baseSeverity(intensity: AttackIntensity): Severity {
  return intensity;
}

function createEvent(partial: Omit<SecurityEvent, "id">): SecurityEvent {
  return {
    id: crypto.randomUUID(),
    ...partial
  };
}

export function randomAttackerIp() {
  return attackerIps[randomInt(0, attackerIps.length - 1)];
}

function chooseDifferentIps(count: number, preferredIp: string) {
  const pool = [preferredIp, ...attackerIps.filter((ip) => ip !== preferredIp)].filter(Boolean);
  while (pool.length < count) pool.push(randomIp());
  return pool.slice(0, count);
}

function generatedResponseSize(intensity: AttackIntensity, inputSize?: number) {
  if (inputSize && inputSize > 0) return inputSize;
  const defaults: Record<AttackIntensity, number> = {
    Low: 12_000,
    Medium: 45_000,
    High: 160_000,
    Severe: 900_000
  };
  return defaults[intensity];
}

function generateCredentialStuffing(input: SimulatorScenarioInput): SecurityEvent[] {
  const events: SecurityEvent[] = [];
  const successEvery = input.intensity === "Severe" ? 9 : input.intensity === "High" ? 17 : 0;

  for (let index = 0; index < input.requests; index += 1) {
    const success = successEvery > 0 && index > 4 && index % successEvery === 0;
    events.push(
      createEvent({
        timestamp: timestampSpread(input.startTime, input.endTime, index, input.requests),
        attackerIp: input.attackerIp,
        method: "POST",
        endpoint: "/api/v1/login",
        statusCode: success ? 200 : [401, 403, 404, 429][index % 4],
        responseSize: success ? randomInt(650, 1800) : randomInt(180, 560),
        userAgent: input.userAgent,
        attackType: "Credential Stuffing",
        payloadSignature: "CRED_STUFF_PATTERN_PASSWORD_SPRAY",
        severityHint: baseSeverity(input.intensity)
      })
    );
  }

  return events;
}

function generateSqlInjection(input: SimulatorScenarioInput): SecurityEvent[] {
  const events: SecurityEvent[] = [];
  const statusPool = input.intensity === "Low" ? [400, 403, 400, 200] : input.intensity === "Severe" ? [500, 500, 200, 400] : [400, 500, 403, 200];
  const baseEndpoint = input.endpoint.includes("search") ? input.endpoint.split("?")[0] : "/api/v1/customer/search";

  for (let index = 0; index < input.requests; index += 1) {
    const payload = SQL_PAYLOADS[index % SQL_PAYLOADS.length];
    events.push(
      createEvent({
        timestamp: timestampSpread(input.startTime, input.endTime, index, input.requests),
        attackerIp: input.attackerIp,
        method: "GET",
        endpoint: `${baseEndpoint}?${payload.query}`,
        statusCode: statusPool[index % statusPool.length],
        responseSize: randomInt(250, 2400),
        userAgent: input.userAgent,
        attackType: "SQL Injection",
        payloadSignature: payload.signature,
        severityHint: baseSeverity(input.intensity)
      })
    );
  }

  return events;
}

function generateDataExfiltration(input: SimulatorScenarioInput): SecurityEvent[] {
  const events: SecurityEvent[] = [];
  const avgSize = clamp(generatedResponseSize(input.intensity, input.avgResponseSize), 5000, 6_000_000);
  const recordFactor = clamp(input.recordCount ?? 800, 10, 50_000);
  const endpoint = SENSITIVE_ENDPOINT(input.endpoint);

  for (let index = 0; index < input.requests; index += 1) {
    const variance = randomInt(-Math.floor(avgSize * 0.12), Math.floor(avgSize * 0.25));
    events.push(
      createEvent({
        timestamp: timestampSpread(input.startTime, input.endTime, index, input.requests),
        attackerIp: input.attackerIp,
        method: "GET",
        endpoint,
        statusCode: 200,
        responseSize: Math.max(4096, avgSize + variance + Math.floor(recordFactor * 4)),
        userAgent: input.userAgent,
        attackType: "Data Exfiltration",
        payloadSignature: "EXFIL_PATTERN_BULK_EXPORT",
        severityHint: baseSeverity(input.intensity)
      })
    );
  }

  return events;
}

function SENSITIVE_ENDPOINT(endpoint: string) {
  if (["export", "clients", "accounts", "transactions", "cards", "list", "download", "statement", "profile"].some((keyword) => endpoint.toLowerCase().includes(keyword))) {
    return endpoint;
  }
  return "/api/v1/clients/export";
}

function generateNormalTraffic(input: SimulatorScenarioInput) {
  const benignIpCount = randomInt(10, 30);
  const benignIps = Array.from({ length: benignIpCount }, () => randomIp());
  const normalEvents: SecurityEvent[] = [];
  const totalEvents = randomInt(benignIpCount, benignIpCount * 3);

  for (let index = 0; index < totalEvents; index += 1) {
    const endpoint = ENDPOINTS[randomInt(0, ENDPOINTS.length - 1)];
    normalEvents.push(
      createEvent({
        timestamp: timestampSpread(input.startTime, input.endTime, index, totalEvents),
        attackerIp: benignIps[index % benignIps.length],
        method: endpoint.includes("login") ? "POST" : "GET",
        endpoint,
        statusCode: [200, 200, 200, 304, 404][index % 5],
        responseSize: randomInt(300, 9000),
        userAgent: "Mozilla/5.0",
        attackType: "Normal Traffic",
        payloadSignature: "NONE",
        severityHint: "Low"
      })
    );
  }

  return normalEvents;
}

function generateSingleAttack(input: SimulatorScenarioInput): SecurityEvent[] {
  if (input.attackType === "Credential Stuffing") return generateCredentialStuffing(input);
  if (input.attackType === "SQL Injection") return generateSqlInjection(input);
  if (input.attackType === "Data Exfiltration") return generateDataExfiltration(input);
  return generateCombinedAttackChain(input);
}

function generateMixedTraffic(input: SimulatorScenarioInput) {
  return [...generateNormalTraffic(input), ...generateSingleAttack({ ...input, attackType: input.attackType === "Combined Attack Chain" ? "Data Exfiltration" : input.attackType })].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

function splitRequests(total: number) {
  const credential = Math.max(1, Math.floor(total * 0.4));
  const sqli = Math.max(1, Math.floor(total * 0.25));
  const exfil = Math.max(1, total - credential - sqli);
  return { credential, sqli, exfil };
}

function phaseWindow(start: number, totalWindow: number, phaseStart: number, phaseEnd: number) {
  return {
    startTime: new Date(start + totalWindow * phaseStart).toISOString(),
    endTime: new Date(start + totalWindow * phaseEnd).toISOString()
  };
}

function generateCombinedAttackChain(input: SimulatorScenarioInput): SecurityEvent[] {
  const start = new Date(input.startTime).getTime();
  const end = new Date(input.endTime).getTime();
  const totalWindow = Math.max(60_000, end - start);
  const { credential, sqli, exfil } = splitRequests(input.requests);
  const useSameIp = input.chainIpMode !== "Different IPs";
  const [credentialIp, sqliIp, exfilIp] = useSameIp
    ? [input.attackerIp, input.attackerIp, input.attackerIp]
    : chooseDifferentIps(3, input.attackerIp);

  return [
    ...generateCredentialStuffing({
      ...input,
      attackType: "Credential Stuffing",
      attackerIp: credentialIp,
      endpoint: "/api/v1/login",
      requests: credential,
      ...phaseWindow(start, totalWindow, 0, 0.35)
    }),
    ...generateSqlInjection({
      ...input,
      attackType: "SQL Injection",
      attackerIp: sqliIp,
      endpoint: "/api/v1/customer/search",
      requests: sqli,
      ...phaseWindow(start, totalWindow, 0.38, 0.62)
    }),
    ...generateDataExfiltration({
      ...input,
      attackType: "Data Exfiltration",
      attackerIp: exfilIp,
      endpoint: "/api/v1/clients/export",
      requests: exfil,
      avgResponseSize: generatedResponseSize(input.intensity, input.avgResponseSize),
      recordCount: input.recordCount ?? randomInt(3000, 12000),
      ...phaseWindow(start, totalWindow, 0.65, 1)
    })
  ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function randomizedInput(input?: Partial<SimulatorScenarioInput>): SimulatorScenarioInput {
  const attackTypes: LiveAttackType[] = ["Credential Stuffing", "SQL Injection", "Data Exfiltration"];
  const intensityValues: AttackIntensity[] = ["Low", "Medium", "High", "Severe"];
  const attackType = attackTypes[randomInt(0, attackTypes.length - 1)];
  const start = new Date(Date.now() - randomInt(3, 20) * 60_000);
  const end = new Date(start.getTime() + randomInt(3, 14) * 60_000);

  return {
    scenarioMode: "Random",
    attackType,
    attackerIp: randomAttackerIp(),
    endpoint:
      attackType === "Credential Stuffing"
        ? "/api/v1/login"
        : attackType === "SQL Injection"
          ? "/api/v1/customer/search"
          : ["/api/v1/clients/export", "/transactions/export", "/accounts/list", "/api/v1/statements/download"][randomInt(0, 3)],
    requests: [5, 10, 15, 20, 25, 30, 40, 50][randomInt(0, 7)],
    startTime: start.toISOString().slice(0, 16),
    endTime: end.toISOString().slice(0, 16),
    intensity: intensityValues[randomInt(0, intensityValues.length - 1)],
    userAgent: USER_AGENTS[randomInt(0, USER_AGENTS.length - 1)],
    avgResponseSize: randomInt(12_000, 1_600_000),
    recordCount: randomInt(400, 12000),
    chainIpMode: "Same IP",
    ...input
  };
}

export function generateSimulatedEvents(input: SimulatorScenarioInput): SecurityEvent[] {
  const normalized = {
    ...input,
    requests: Math.max(1, Math.floor(input.requests))
  };

  if (normalized.scenarioMode === "Random") return generateSingleAttack(randomizedInput());
  if (normalized.scenarioMode === "Mixed Traffic") return generateMixedTraffic(normalized);
  if (normalized.scenarioMode === "Combined Attack Chain" || normalized.attackType === "Combined Attack Chain") return generateCombinedAttackChain(normalized);
  return generateSingleAttack(normalized);
}

export function randomScenario(): SimulatorScenarioInput {
  return randomizedInput();
}

export function buildManualScenario(type: AttackType): SimulatorScenarioInput {
  const now = Date.now();
  const scenarioMode: SimulatorScenarioInput["scenarioMode"] = type === "Combined Attack Chain" ? "Combined Attack Chain" : "Manual";
  const common = {
    startTime: new Date(now - 5 * 60_000).toISOString().slice(0, 16),
    endTime: new Date(now + 2 * 60_000).toISOString().slice(0, 16),
    scenarioMode,
    attackerIp: randomAttackerIp(),
    chainIpMode: "Same IP" as const
  };

  if (type === "Credential Stuffing") {
    return {
      ...common,
      attackType: type,
      endpoint: "/api/v1/login",
      requests: 10,
      intensity: "Low",
      userAgent: "python-requests/2.28.0"
    };
  }
  if (type === "SQL Injection") {
    return {
      ...common,
      attackType: type,
      endpoint: "/api/v1/customer/search",
      requests: 10,
      intensity: "Low",
      userAgent: "curl/8.0.1"
    };
  }
  if (type === "Data Exfiltration") {
    return {
      ...common,
      attackType: type,
      endpoint: "/api/v1/clients/export",
      requests: 10,
      intensity: "Severe",
      avgResponseSize: 920_000,
      recordCount: 9200,
      userAgent: "curl/8.0.1"
    };
  }
  return {
    ...common,
    attackType: type,
    endpoint: "/api/v1/clients/export",
    requests: 20,
    intensity: "Severe",
    avgResponseSize: 900_000,
    recordCount: 11000,
    userAgent: "Botnet-Agent"
  };
}
