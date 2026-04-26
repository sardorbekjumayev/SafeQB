import { NextRequest, NextResponse } from "next/server";
import { addWebsiteLog, isIpBlocked } from "@/lib/websiteLogStore";
import { WebsiteLogEvent } from "@/types/security";
import { randomInt } from "@/lib/utils";

type BankEndpoint =
  | "/api/bank/login"
  | "/api/bank/customer-search"
  | "/api/bank/clients-export"
  | "/api/bank/transactions-export"
  | "/api/bank/accounts-list";

const responseRanges: Record<BankEndpoint, [number, number]> = {
  "/api/bank/login": [180, 350],
  "/api/bank/customer-search": [1000, 5000],
  "/api/bank/clients-export": [150000, 400000],
  "/api/bank/transactions-export": [100000, 350000],
  "/api/bank/accounts-list": [80000, 250000]
};

const EXFIL_ENDPOINTS: BankEndpoint[] = [
  "/api/bank/clients-export",
  "/api/bank/transactions-export",
  "/api/bank/accounts-list"
];

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "SafeQB2026!";

function sqlIndicators(query = "") {
  const normalized = query.toLowerCase();
  const indicators: string[] = [];
  if (normalized.includes("sqli_union_select_test") || normalized.includes("union select")) indicators.push("SQLI_UNION_SELECT");
  if (normalized.includes("sqli_or_true_test") || /or\s+['"]?1['"]?\s*=\s*['"]?1/i.test(query)) indicators.push("SQLI_OR_TRUE");
  if (normalized.includes("sqli_drop_table_test") || normalized.includes("drop table")) indicators.push("SQLI_DROP_TABLE");
  return indicators;
}

function requestIp(request: NextRequest) {
  const simulated = request.headers.get("x-simulated-ip");
  if (simulated) return simulated.split(",")[0].trim();
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1";
}

function requestUserAgent(request: NextRequest) {
  return request.headers.get("x-simulated-user-agent") || request.headers.get("user-agent") || "Unknown";
}

function logEvent(input: {
  request: NextRequest;
  endpoint: BankEndpoint;
  method: string;
  statusCode: number;
  responseSize: number;
  query?: string;
  bodySummary?: string;
  attackIndicators?: string[];
}) {
  const ip = requestIp(input.request);
  const event: WebsiteLogEvent = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ip,
    method: input.method,
    endpoint: input.endpoint,
    statusCode: input.statusCode,
    responseSize: input.responseSize,
    userAgent: requestUserAgent(input.request),
    query: input.query,
    bodySummary: input.bodySummary,
    attackIndicators: input.attackIndicators ?? [],
    source: input.request.headers.get("x-simulated-ip") ? "simulator" : "website"
  };
  addWebsiteLog(event);
  return event;
}

export async function handleBankLogin(request: NextRequest) {
  const ip = requestIp(request);
  let body: { login?: string; username?: string; password?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const blocked = isIpBlocked(ip);
  const username = body.username ?? body.login ?? "";
  const success = !blocked && username === ADMIN_USERNAME && body.password === ADMIN_PASSWORD;
  const statusCode = blocked ? 403 : success ? 200 : 401;
  const responseSize = success ? randomInt(500, 1000) : randomInt(...responseRanges["/api/bank/login"]);
  const attackIndicators = [
    ...(blocked ? ["BLOCKED_IP"] : []),
    ...(!success && body.password ? ["LOGIN_FAILED"] : []),
    ...(success ? ["ADMIN_LOGIN_SUCCESS"] : [])
  ];
  const event = logEvent({
    request,
    endpoint: "/api/bank/login",
    method: "POST",
    statusCode,
    responseSize,
    bodySummary: `username=${username || "missing"}; password=${body.password ? "provided" : "missing"}`,
    attackIndicators
  });
  return NextResponse.json({
    ok: success,
    blocked,
    message: blocked ? "IP blocked by SafeQB" : success ? "Demo admin access granted" : "Invalid demo credentials",
    responseSize,
    eventId: event.id,
    adminArea: success ? {
      title: "SQB Bank Demo Admin",
      widgets: ["Website logs", "Export controls", "Blocked IPs", "SafeQB status"],
      note: "Fake admin area for controlled SafeQB demo only"
    } : null
  }, { status: statusCode });
}

export function handleBankGet(request: NextRequest, endpoint: Exclude<BankEndpoint, "/api/bank/login">) {
  const ip = requestIp(request);
  const blocked = isIpBlocked(ip);
  const statusCode = blocked ? 403 : 200;
  const responseSize = blocked ? randomInt(180, 350) : randomInt(...responseRanges[endpoint]);
  const query = endpoint === "/api/bank/customer-search" ? request.nextUrl.searchParams.get("q") ?? "" : undefined;
  const attackIndicators = [
    ...(blocked ? ["BLOCKED_IP"] : []),
    ...(query ? sqlIndicators(query) : []),
    ...(EXFIL_ENDPOINTS.includes(endpoint) && !blocked ? ["SENSITIVE_EXPORT"] : [])
  ];
  const event = logEvent({
    request,
    endpoint,
    method: "GET",
    statusCode,
    responseSize,
    query,
    attackIndicators
  });
  const label = endpoint.replace("/api/bank/", "").replace(/-/g, " ");
  return NextResponse.json({
    ok: !blocked,
    blocked,
    endpoint,
    responseSize,
    eventId: event.id,
    data: blocked ? null : `${label} demo summary only`
  }, { status: statusCode });
}
