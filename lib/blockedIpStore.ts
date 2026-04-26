import { BlockedIpEntry } from "@/types/security";
import { blockIp, clearBlockedIps as clearWebsiteBlockedIps, getBlockedIps as getWebsiteBlockedIps, unblockIp } from "@/lib/websiteLogStore";

export async function getBlockedIps(): Promise<BlockedIpEntry[]> {
  return getWebsiteBlockedIps();
}

export async function addBlockedIp(entry: BlockedIpEntry) {
  blockIp(entry.ip, entry.reason, entry.attackType, entry.severity);
  return getWebsiteBlockedIps();
}

export async function removeBlockedIp(ip: string) {
  unblockIp(ip);
  return getWebsiteBlockedIps();
}

export async function clearBlockedIps() {
  clearWebsiteBlockedIps();
}
