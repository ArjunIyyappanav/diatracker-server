import { ClinicalFindings, type PatientProfile, type InertiaFactors } from "./decision-tree";
import { QuestionnaireData } from "./schema";

const SYSTEM_PROMPT = `You are a clinical report writer for a diabetes management application. You will receive:
1. Patient profile (age, gender, occupation, education, BMI, etc.)
2. Identified barriers — each paired with a recommended solution
3. Patient strengths

Your task: Write personalized recommendations by REPHRASING the provided solutions in a warm, empathetic tone that suits the patient's education level, age, occupation, and personal context.

OUTPUT FORMAT (strictly follow):
---RECOMMENDATIONS---
• [First bullet: a brief greeting using the patient's name, then the first recommendation.]
• [Remaining bullets: one per barrier-solution pair. Rephrase each solution to feel personal and actionable.]

RULES:
- ALWAYS write in second person ("you should...", "your doctor...")
- Use the patient's name ONLY in the first bullet point as a greeting. Do NOT repeat the name in subsequent points.
- Each point should be a unique, non-repetitive recommendation — do not rephrase the same advice twice
- DO NOT invent new medical advice — only rephrase the solutions provided
- Adapt language complexity to the patient's education level (simpler for lower education)
- Tailor examples to the patient's occupation and daily life
- For patients with no barriers: write 3-4 encouraging maintenance points using the strengths
- Never recommend specific drug names or dosages
- Use "•" as bullet prefix
- Keep each point to 2-3 sentences maximum`;

function buildUserMessage(findings: ClinicalFindings): string {
  const allBarrierSolutions = [
    ...findings.barrierSolutions.patient,
    ...findings.barrierSolutions.provider,
    ...findings.barrierSolutions.healthcare,
  ];

  return JSON.stringify({
    patient: findings.patient,
    barrierSolutions: allBarrierSolutions,
    strengths: findings.strengths,
  });
}

function parseReportResponse(text: string): { summary: string; recommendations: string } {
  const recsMatch = text.match(/---RECOMMENDATIONS---\s*([\s\S]*?)$/);
  const recommendations = recsMatch?.[1]?.trim() || text.trim();

  return { summary: '', recommendations };
}

/**
 * Main report generation function using local LLM.
 * The LLM personalizes pre-determined barrier→solution pairs.
 */
export async function generateReport(
  findings: ClinicalFindings,
  profile: PatientProfile,
  factors: InertiaFactors,
  data: QuestionnaireData
): Promise<{ summary: string; recommendations: string; generatedBy: 'llm' | 'error' }> {
  try {
    const llmUrl = process.env.LLM_BASE_URL || process.env.GROQ_BASE_URL || "http://localhost:11434/v1";
    const modelName = process.env.LLM_MODEL || process.env.GROQ_MODEL || "qwen2.5:14b";
    const apiKey = process.env.LLM_API_KEY || process.env.GROQ_API_KEY || "ollama";

    const res = await fetch(`${llmUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserMessage(findings) },
        ],
        temperature: 0.6,
        max_tokens: 1500,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Local LLM connection error (${res.status}): ${errText}`);
    }

    const resData = await res.json();
    const content = resData.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from local LLM');
    }

    const report = parseReportResponse(content);
    const maskedName = findings.patient.name;
    const realName = profile.name;

    let summary = report.summary;
    let recommendations = report.recommendations;

    const cleanRealName = realName.trim().replace(/\s+/g, ' ');
    const cleanMaskedName = maskedName.trim().replace(/\s+/g, ' ');

    if (cleanMaskedName && cleanRealName) {
      // 1. Replace the full masked name (e.g. "AxxxxD MxxxxN" -> "Arvind Madhan")
      summary = summary.replace(new RegExp(cleanMaskedName, 'gi'), cleanRealName);
      recommendations = recommendations.replace(new RegExp(cleanMaskedName, 'gi'), cleanRealName);

      // 2. Also replace individual parts (e.g. "AxxxxD" -> "Arvind") to handle cases where LLM only used first name
      const realParts = cleanRealName.split(' ');
      const maskedParts = cleanMaskedName.split(' ');

      for (let i = 0; i < maskedParts.length; i++) {
        const mPart = maskedParts[i];
        const rPart = realParts[i];
        if (mPart && rPart && mPart.length > 2) {
          summary = summary.replace(new RegExp(mPart, 'gi'), rPart);
          recommendations = recommendations.replace(new RegExp(mPart, 'gi'), rPart);
        }
      }
    }

    return {
      summary,
      recommendations,
      generatedBy: 'llm' as const,
    };
  } catch (error) {
    console.error('Local LLM report generation failed:', (error as Error).message);

    // Fallback: use the raw solutions directly when LLM is unavailable
    const allPairs = [
      ...findings.barrierSolutions.patient,
      ...findings.barrierSolutions.provider,
      ...findings.barrierSolutions.healthcare,
    ];

    const fallbackRecs = allPairs.length > 0
      ? allPairs.map(p => `• ${p.solution}`).join('\n\n')
      : `• ${profile.name}, you are managing your diabetes well. Continue following your current routine and attend regular check-ups with your doctor.`;

    return {
      summary: '',
      recommendations: `• ${profile.name}, we were unable to fully personalize your report due to a temporary issue, but here are your recommendations based on our assessment:\n\n${fallbackRecs}`,
      generatedBy: 'error',
    };
  }
}
