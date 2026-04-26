import { NextResponse } from "next/server";
import { addActivityLine, clearActivityLines, getActivityLines } from "@/lib/activityStore";
import { Severity } from "@/types/security";

export const runtime = "nodejs";

export async function GET() {
  const lines = await getActivityLines();
  return NextResponse.json({ lines });
}

export async function POST(request: Request) {
  const body = (await request.json()) as { message: string; severity: Severity };
  const lines = await addActivityLine({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    message: body.message,
    severity: body.severity
  });
  return NextResponse.json({ success: true, lines });
}

export async function DELETE() {
  await clearActivityLines();
  return NextResponse.json({ success: true });
}
