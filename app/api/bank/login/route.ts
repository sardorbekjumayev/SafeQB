import { NextRequest } from "next/server";
import { handleBankLogin } from "@/lib/bankDemoApi";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return handleBankLogin(request);
}
