import { Severity } from "@/types/security";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatBytes(bytes: number) {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "medium"
  }).format(new Date(iso));
}

export function formatClock(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

export function formatIsoLocal(iso: string) {
  return new Date(iso).toISOString().slice(0, 19).replace("T", " ");
}

export function severityScore(severity: Severity) {
  return { Low: 1, Medium: 2, High: 3, Severe: 4 }[severity];
}

export function getSeverityTheme(severity: Severity) {
  switch (severity) {
    case "Severe":
      return {
        bg: "bg-red-950/75",
        border: "border-red-500/70",
        text: "text-red-300",
        glow: "shadow-[0_0_36px_rgba(239,68,68,0.35)]",
        badge: "bg-red-600 text-white"
      };
    case "High":
      return {
        bg: "bg-orange-950/65",
        border: "border-orange-500/60",
        text: "text-orange-300",
        glow: "shadow-[0_0_30px_rgba(249,115,22,0.28)]",
        badge: "bg-orange-500 text-black"
      };
    case "Medium":
      return {
        bg: "bg-yellow-950/60",
        border: "border-yellow-400/60",
        text: "text-yellow-300",
        glow: "shadow-[0_0_24px_rgba(250,204,21,0.22)]",
        badge: "bg-yellow-400 text-black"
      };
    default:
      return {
        bg: "bg-emerald-950/60",
        border: "border-emerald-400/60",
        text: "text-emerald-300",
        glow: "shadow-[0_0_24px_rgba(52,211,153,0.22)]",
        badge: "bg-emerald-500 text-black"
      };
  }
}

export function highestSeverity(severities: Severity[]) {
  if (severities.includes("Severe")) return "Severe";
  if (severities.includes("High")) return "High";
  if (severities.includes("Medium")) return "Medium";
  return "Low";
}

export function durationBetween(startIso: string, endIso: string) {
  const diff = Math.max(0, new Date(endIso).getTime() - new Date(startIso).getTime());
  return humanDurationFromSeconds(Math.floor(diff / 1000));
}

export function humanDurationFromSeconds(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0) return `${hours}h ${remMins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomIp() {
  return `${randomInt(11, 223)}.${randomInt(0, 255)}.${randomInt(0, 255)}.${randomInt(1, 254)}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function timestampSpread(startIso: string, endIso: string, index: number, count: number) {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (count <= 1) return new Date(start).toISOString();
  const time = start + ((end - start) / (count - 1)) * index;
  return new Date(time).toISOString();
}

export function safeDecodeURIComponent(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
