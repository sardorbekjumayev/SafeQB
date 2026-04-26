import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { SecurityEvent } from "@/types/security";

const dataDir = path.join(process.cwd(), "data");
const eventsFile = path.join(dataDir, "events.json");

async function ensureStore() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(eventsFile, "utf8");
  } catch {
    await writeFile(eventsFile, "[]", "utf8");
  }
}

export async function getEvents(): Promise<SecurityEvent[]> {
  await ensureStore();
  const raw = await readFile(eventsFile, "utf8");
  const parsed = JSON.parse(raw) as SecurityEvent[];
  return parsed.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

export async function addEvents(events: SecurityEvent[]) {
  const existing = await getEvents();
  const updated = [...existing, ...events];
  await writeFile(eventsFile, JSON.stringify(updated, null, 2), "utf8");
  return updated;
}

export async function clearEvents() {
  await ensureStore();
  await writeFile(eventsFile, "[]", "utf8");
}
