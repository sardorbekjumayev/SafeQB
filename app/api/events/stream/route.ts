import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return new NextResponse("SSE not enabled in this demo. Use polling.", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8"
    }
  });
}
