import { NextResponse } from "next/server";
import { clearBlockedIps, getBlockedIps } from "@/lib/blockedIpStore";

export const runtime = "nodejs";

export async function GET() {
  const blockedIps = await getBlockedIps();
  return NextResponse.json({ blockedIps });
}

export async function DELETE() {
  await clearBlockedIps();
  return NextResponse.json({ success: true });
}
