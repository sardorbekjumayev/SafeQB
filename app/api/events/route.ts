import { NextResponse } from "next/server";
import { addActivityLine } from "@/lib/activityStore";
import { addEvents, clearEvents, getEvents } from "@/lib/serverStore";
import { generateSimulatedEvents } from "@/lib/mockData";
import { SecurityEvent, SimulatorScenarioInput } from "@/types/security";

export const runtime = "nodejs";

function isSecurityEvent(value: unknown): value is SecurityEvent {
  return Boolean(value && typeof value === "object" && "id" in value && "attackerIp" in value && "timestamp" in value);
}

export async function GET() {
  return NextResponse.json({ events: getEvents() });
}

export async function POST(request: Request) {
  const body = (await request.json()) as SimulatorScenarioInput | SecurityEvent | { event?: SecurityEvent; events?: SecurityEvent[] };
  let events: SecurityEvent[] = [];

  if ("events" in body && Array.isArray(body.events)) {
    events = body.events;
  } else if ("event" in body && body.event) {
    events = [body.event];
  } else if (isSecurityEvent(body)) {
    events = [body];
  } else {
    const scenario = body as SimulatorScenarioInput;
    events = generateSimulatedEvents({
      ...scenario,
      startTime: new Date(scenario.startTime).toISOString(),
      endTime: new Date(scenario.endTime).toISOString()
    });
  }

  const updated = addEvents(events);

  if (events.length > 0) {
    await addActivityLine({
      id: crypto.randomUUID(),
      timestamp: events[0].timestamp,
      message: `telemetry: ${events[0].attackType} traffic received from ${events[0].attackerIp}`,
      severity: events[0].severityHint
    });
  }

  const estimatedStolenBytes = events
    .filter((event) => event.attackType === "Data Exfiltration" && event.statusCode === 200)
    .reduce((sum, event) => sum + event.responseSize, 0);

  return NextResponse.json({
    ok: true,
    added: events.length,
    total: updated.length,
    events,
    estimatedStolenBytes
  });
}

export async function DELETE() {
  clearEvents();
  return NextResponse.json({ ok: true });
}
