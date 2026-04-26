import { NextRequest } from "next/server";
import { handleBankGet } from "@/lib/bankDemoApi";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return handleBankGet(request, "/api/bank/transactions-export");
}
