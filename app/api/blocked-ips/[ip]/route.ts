import { NextResponse } from "next/server";
import { removeBlockedIp } from "@/lib/blockedIpStore";

export const runtime = "nodejs";

export async function DELETE(_: Request, context: { params: Promise<{ ip: string }> }) {
  const params = await context.params;
  const ip = decodeURIComponent(params.ip);
  const blockedIps = await removeBlockedIp(ip);
  return NextResponse.json({ success: true, blockedIps });
}
