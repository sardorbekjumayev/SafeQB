import { NextRequest, NextResponse } from "next/server";
import { analyzeLogFile } from "@/lib/logDetectionEngine";
import { DetectedLogAttack, LogAnalysisResult } from "@/types/security";

export const runtime = "nodejs";

const AI_SUMMARY_RULE =
  "Use only the provided calculated detection result. Do not invent IPs, counts, bytes, or times.";

function buildAiSummary(result: LogAnalysisResult) {
  if (result.attacks.length === 0) {
    return `AI SOC Summary: ${AI_SUMMARY_RULE} The deterministic detector found no confirmed credential stuffing, SQL injection, or data exfiltration pattern in this file.`;
  }

  const severe = result.attacks.filter((attack) => attack.severity === "Severe").length;
  const ips = [...new Set(result.attacks.map((attack) => attack.ip))].length;
  return `AI SOC Summary: ${AI_SUMMARY_RULE} The deterministic detector found ${result.attacks.length} incident(s) from ${ips} suspicious IP(s). ${severe} severe incident(s) should be handled first.`;
}

function buildAiInsights(result: LogAnalysisResult) {
  if (result.attacks.length === 0) return ["No incident workflow is required from this upload."];
  return result.attacks.map((attack) => {
    const bytes = attack.attackType === "Data Exfiltration" ? `, ${attack.totalBytes} bytes` : "";
    return `${attack.attackType} from ${attack.ip}: ${attack.requestCount} requests${bytes}, ${attack.severity} severity.`;
  });
}

function recommendedActions(attacks: DetectedLogAttack[]) {
  const actions = new Set<string>();
  for (const attack of attacks) {
    for (const action of attack.recommendedActions) actions.add(action);
  }
  return [...actions];
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const text = await file.text();
  const result = analyzeLogFile(text, file.name);
  const aiSummary = buildAiSummary(result);
  const aiInsights = buildAiInsights(result);
  const actions = recommendedActions(result.attacks);

  return NextResponse.json({
    fileName: file.name,
    ...result,
    algorithmResult: result,
    aiSummary,
    aiInsights,
    recommendedActions: actions,
    detectedAttacks: result.attacks
  });
}
