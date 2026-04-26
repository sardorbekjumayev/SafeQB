import { NextResponse } from "next/server";
import { detectWebsiteIncidents } from "@/lib/websiteDetectionEngine";
import { getWebsiteLogs } from "@/lib/websiteLogStore";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ incidents: detectWebsiteIncidents(getWebsiteLogs()) });
}
