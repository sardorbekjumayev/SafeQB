export const ATTACK_TYPES = [
  "Credential Stuffing",
  "SQL Injection",
  "Data Exfiltration",
  "Combined Attack Chain"
] as const;

export const SCENARIO_MODES = [
  "Manual",
  "Random",
  "Mixed Traffic",
  "Combined Attack Chain"
] as const;

export const INTENSITIES = ["Low", "Medium", "High", "Severe"] as const;
export const SEVERITIES = ["Low", "Medium", "High", "Severe"] as const;

export type AttackType = (typeof ATTACK_TYPES)[number];
export type ScenarioMode = (typeof SCENARIO_MODES)[number];
export type AttackIntensity = (typeof INTENSITIES)[number];
export type Severity = (typeof SEVERITIES)[number];
export type EventMethod = "GET" | "POST";
export type LiveAttackType = Exclude<AttackType, "Combined Attack Chain">;
export type EventAttackType = LiveAttackType | "Normal Traffic";

export interface WebsiteLogEvent {
  id: string;
  timestamp: string;
  ip: string;
  method: string;
  endpoint: string;
  statusCode: number;
  responseSize: number;
  userAgent: string;
  query?: string;
  bodySummary?: string;
  attackIndicators: string[];
  source: "website" | "simulator";
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  attackerIp: string;
  method: EventMethod;
  endpoint: string;
  statusCode: number;
  responseSize: number;
  userAgent: string;
  attackType: EventAttackType;
  payloadSignature: string;
  severityHint: Severity;
  simulationId?: string;
  expectedAttackType?: AttackType | EventAttackType;
  expectedAttackerIp?: string;
  expectedSeverity?: Severity;
  expectedRequestCount?: number;
  expectedStartTime?: string;
  expectedEndTime?: string;
  expectedTotalBytes?: number;
}

export interface IncidentPhase {
  name: LiveAttackType;
  startTime: string;
  endTime: string;
  requestCount: number;
  endpoint: string;
  result: string;
  severity: Severity;
}

export interface DetectedIncident {
  id?: string;
  incidentId: string;
  attackType: AttackType;
  attackerIp: string;
  startTime: string;
  endTime: string;
  durationHuman?: string;
  duration: string;
  requestCount: number;
  successfulRequests: number;
  failedRequests: number;
  totalBytes?: number;
  stolenBytes?: number;
  totalBytesTransferred: number;
  estimatedStolenBytes: number;
  endpoints?: string[];
  affectedEndpoints: string[];
  payloads?: string[];
  severity: Severity;
  confidence?: number;
  confidenceScore: number;
  evidence?: string[];
  detectionRulesTriggered: string[];
  whyDetected: string;
  recommendedActions: string[];
  timeline: IncidentPhase[];
  status: "Active" | "Contained";
  blocked: boolean;
}

export interface SocConsoleLine {
  id: string;
  timestamp: string;
  message: string;
  severity: Severity;
}

export interface SimulatorScenarioInput {
  scenarioMode?: ScenarioMode;
  attackType: AttackType;
  attackerIp: string;
  endpoint: string;
  requests: number;
  startTime: string;
  endTime: string;
  intensity: AttackIntensity;
  userAgent: string;
  avgResponseSize?: number;
  recordCount?: number;
  chainIpMode?: "Same IP" | "Different IPs";
}

export interface BlockedIpEntry {
  ip: string;
  blockedAt: string;
  reason: string;
  attackType: string;
  severity: Severity;
}

export interface ParsedLogEvent {
  id: string;
  raw: string;
  ip: string;
  timestamp: string;
  method: string;
  url: string;
  path: string;
  query: string;
  statusCode: number;
  responseSize: number;
  userAgent: string;
}

export interface DetectedLogAttack {
  id: string;
  attackType: LiveAttackType;
  ip: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  durationHuman: string;
  requestCount: number;
  endpoints: string[];
  payloads?: string[];
  totalBytes: number;
  severity: Severity;
  confidence: number;
  evidence: string[];
  recommendedActions: string[];
}

export interface LogAnalysisResult {
  fileName?: string;
  totalLines: number;
  parsedEvents: number;
  suspiciousIps: number;
  totalStolenBytes: number;
  attacks: DetectedLogAttack[];
  parsed: ParsedLogEvent[];
  generatedAt: string;
  algorithmResult?: Omit<LogAnalysisResult, "algorithmResult" | "aiSummary" | "aiInsights" | "recommendedActions">;
  aiSummary?: string;
  aiInsights?: string[];
  recommendedActions?: string[];
}
