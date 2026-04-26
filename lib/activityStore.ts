import { SocConsoleLine } from "@/types/security";

let lines: SocConsoleLine[] = [];

export async function getActivityLines(): Promise<SocConsoleLine[]> {
  return [...lines];
}

export async function addActivityLine(line: SocConsoleLine) {
  lines = [...lines, line].slice(-50);
  return getActivityLines();
}

export async function clearActivityLines() {
  lines = [];
}
