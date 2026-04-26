import { NextResponse } from "next/server";
import { addBlockedIp, getBlockedIps } from "@/lib/blockedIpStore";
import { addActivityLine } from "@/lib/activityStore";
import { Severity } from "@/types/security";

export const runtime = "nodejs";

export async function GET() {
  const blockedIps = await getBlockedIps();
  return NextResponse.json({ blockedIps });
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    ip: string;
    reason: string;
    attackType: string;
    severity: Severity;
  };

  const blockedIps = await addBlockedIp({
    ip: body.ip,
    blockedAt: new Date().toISOString(),
    reason: body.reason,
    attackType: body.attackType,
    severity: body.severity
  });

  await addActivityLine({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    message: `firewall: IP ${body.ip} blocked successfully`,
    severity: body.severity
  });

  return NextResponse.json({ success: true, blockedIps });
}
