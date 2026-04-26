import { NextResponse } from "next/server";
import { getBlockedIps } from "@/lib/blockedIpStore";
import { getIncidents } from "@/lib/serverStore";
import { dismissIncidentIds, getIncidentState } from "@/lib/incidentStateStore";

export const runtime = "nodejs";

export async function GET() {
  const [blockedIps, incidentState] = await Promise.all([
    getBlockedIps(),
    getIncidentState()
  ]);
  const blockedSet = new Set(blockedIps.map((entry) => entry.ip));
  const incidents = getIncidents()
    .filter((incident) => !incidentState.dismissedIncidentIds.includes(incident.incidentId))
    .map((incident) => ({
      ...incident,
      blocked: blockedSet.has(incident.attackerIp),
      status: blockedSet.has(incident.attackerIp) ? "Contained" as const : "Active" as const
    }));

  return NextResponse.json({ incidents });
}

export async function DELETE() {
  const incidents = getIncidents();
  await dismissIncidentIds(incidents.map((incident) => incident.incidentId));
  return NextResponse.json({ ok: true });
}
