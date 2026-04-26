import { BlockedIpEntry, WebsiteLogEvent } from "@/types/security";

let websiteLogs: WebsiteLogEvent[] = [];
let blockedIps: BlockedIpEntry[] = [];

export function addWebsiteLog(event: WebsiteLogEvent) {
  websiteLogs = [...websiteLogs, event].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  return event;
}

export function getWebsiteLogs() {
  return [...websiteLogs];
}

export function clearWebsiteLogs() {
  websiteLogs = [];
}

export function getLatestWebsiteLogs(limit: number) {
  return websiteLogs.slice(-limit);
}

export function blockIp(ip: string, reason: string, attackType = "Manual containment", severity: BlockedIpEntry["severity"] = "High") {
  const entry: BlockedIpEntry = {
    ip,
    reason,
    attackType,
    severity,
    blockedAt: new Date().toISOString()
  };
  blockedIps = [entry, ...blockedIps.filter((item) => item.ip !== ip)];
  return entry;
}

export function unblockIp(ip: string) {
  blockedIps = blockedIps.filter((item) => item.ip !== ip);
}

export function getBlockedIps() {
  return [...blockedIps];
}

export function clearBlockedIps() {
  blockedIps = [];
}

export function isIpBlocked(ip: string) {
  return blockedIps.some((entry) => entry.ip === ip);
}
