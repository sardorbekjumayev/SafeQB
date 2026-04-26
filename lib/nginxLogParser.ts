import { ParsedLogEvent } from "@/types/security";
import { safeDecodeURIComponent } from "@/lib/utils";

const NGINX_REGEX =
  /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) ([^"]+) HTTP\/[\d.]+" (\d{3}) (\d+) "[^"]*" "([^"]*)"/;

const MONTHS: Record<string, string> = {
  Jan: "01",
  Feb: "02",
  Mar: "03",
  Apr: "04",
  May: "05",
  Jun: "06",
  Jul: "07",
  Aug: "08",
  Sep: "09",
  Oct: "10",
  Nov: "11",
  Dec: "12"
};

export function parseNginxTimestamp(value: string) {
  const match = value.match(/^(\d{2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}:\d{2}:\d{2}) ([+\-]\d{4})$/);
  if (!match) return new Date().toISOString();
  const [, day, month, year, time, offset] = match;
  return `${year}-${MONTHS[month]}-${day}T${time}${offset.slice(0, 3)}:${offset.slice(3)}`;
}

export function parseNginxLogLine(raw: string): ParsedLogEvent | null {
  const match = raw.match(NGINX_REGEX);
  if (!match) return null;
  const [, ip, timestampRaw, method, url, statusCode, responseSize, userAgent] = match;
  const [pathPart, queryPart = ""] = url.split("?");
  return {
    id: crypto.randomUUID(),
    raw,
    ip,
    timestamp: new Date(parseNginxTimestamp(timestampRaw)).toISOString(),
    method,
    url,
    path: safeDecodeURIComponent(pathPart),
    query: safeDecodeURIComponent(queryPart),
    statusCode: Number(statusCode),
    responseSize: Number(responseSize),
    userAgent
  };
}

export function parseNginxLogText(logText: string) {
  return logText
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => parseNginxLogLine(line))
    .filter(Boolean) as ParsedLogEvent[];
}
