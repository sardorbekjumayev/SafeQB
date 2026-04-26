import { NextResponse } from "next/server";
import { addActivityLine } from "@/lib/activityStore";
import { addEvents, clearEvents } from "@/lib/serverStore";
import { buildManualScenario, generateSimulatedEvents } from "@/lib/mockData";

export const runtime = "nodejs";

export async function POST() {
  clearEvents();
  const scenario = buildManualScenario("Combined Attack Chain");
  const simulationId = crypto.randomUUID();
  const events = generateSimulatedEvents({
    ...scenario,
    requests: 30,
    intensity: "Severe"
  }).map((event) => ({
    ...event,
    simulationId,
    expectedAttackType: event.attackType,
    expectedAttackerIp: event.attackerIp,
    expectedSeverity: event.severityHint,
    expectedRequestCount: 30,
    expectedStartTime: scenario.startTime,
    expectedEndTime: scenario.endTime
  }));
  await addEvents(events);
  await addActivityLine({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    message: "telemetry: demo scenario loaded manually",
    severity: "High"
  });
  return NextResponse.json({ ok: true, eventCount: events.length });
}
