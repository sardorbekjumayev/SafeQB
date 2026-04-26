import { detectLiveSimulationIncidents } from "@/lib/detectionEngine";
import { BlockedIpEntry, SecurityEvent } from "@/types/security";

let events: SecurityEvent[] = [];
let blockedIps: BlockedIpEntry[] = [];

function normalizeEvent(event: SecurityEvent): SecurityEvent {
  return {
    ...event,
    timestamp: new Date(event.timestamp).toISOString()
  };
}

export function addEvents(newEvents: SecurityEvent[]) {
  const normalized = newEvents.map(normalizeEvent);
  const existingIds = new Set(events.map((event) => event.id));
  events.push(...normalized.filter((event) => !existingIds.has(event.id)));
  events = events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  return events;
}

export function getEvents() {
  return [...events];
}

export function clearEvents() {
  events = [];
}

export function getIncidents() {
  return detectLiveSimulationIncidents(events);
}

export function getServerBlockedIps() {
  return [...blockedIps];
}

export function setServerBlockedIps(nextBlockedIps: BlockedIpEntry[]) {
  blockedIps = [...nextBlockedIps];
}

export function addServerBlockedIp(entry: BlockedIpEntry) {
  blockedIps = [entry, ...blockedIps.filter((item) => item.ip !== entry.ip)];
  return getServerBlockedIps();
}

export function removeServerBlockedIp(ip: string) {
  blockedIps = blockedIps.filter((entry) => entry.ip !== ip);
  return getServerBlockedIps();
}

export function clearServerBlockedIps() {
  blockedIps = [];
}
