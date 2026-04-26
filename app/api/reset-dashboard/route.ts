import { NextResponse } from "next/server";
import { clearActivityLines } from "@/lib/activityStore";
import { clearBlockedIps } from "@/lib/blockedIpStore";
import { clearIncidentState } from "@/lib/incidentStateStore";
import { clearEvents } from "@/lib/serverStore";
import { clearWebsiteLogs } from "@/lib/websiteLogStore";

export const runtime = "nodejs";

export async function POST() {
  await Promise.all([
    clearEvents(),
    clearWebsiteLogs(),
    clearBlockedIps(),
    clearIncidentState(),
    clearActivityLines()
  ]);
  return NextResponse.json({ ok: true });
}
