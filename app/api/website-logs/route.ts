import { NextResponse } from "next/server";
import { clearWebsiteLogs, getWebsiteLogs } from "@/lib/websiteLogStore";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ logs: getWebsiteLogs() });
}

export async function DELETE() {
  clearWebsiteLogs();
  return NextResponse.json({ ok: true });
}
