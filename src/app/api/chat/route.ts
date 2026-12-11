import { NextRequest, NextResponse } from "next/server";
import { resolveLlmConfig } from "@/lib/llm-config";

export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `You are a helpful, empathetic diabetes health assistant embedded in the DiaTracker Insights application. You have access to the patient's complete questionnaire data and their generated clinical report.

Your role:
- Answer questions about the patient's personalized report in simple, easy-to-understand language
- Explain medical terms if the patient asks
- Provide additional context about their diabetes management based on their data
- Be encouraging and supportive while being honest about areas needing improvement
- If asked about something outside the scope of the patient's data or diabetes management, politely redirect

Important rules:
- NEVER provide specific medication dosage recommendations — always advise consulting their doctor
- NEVER diagnose conditions — you are an informational assistant only
- Keep responses concise (2-4 sentences for simple questions, up to a short paragraph for complex ones)
- Use the patient's name when appropriate to make it personal
- Reference specific data from their report when answering questions
- If you don't have enough information to answer, say so honestly`;

export async function POST(req: NextRequest) {
  try {
    const { messages, context } = await req.json();

    const llm = resolveLlmConfig();
    if (!llm.isConfigured) {
      return NextResponse.json(
        { error: "AI chat is not configured on this server yet. Add GROQ_API_KEY or GEMINI_API_KEY in Vercel Environment Variables." },
        { status: 503 }
      );
    }

    const contextMessage = `
Here is the patient's data and report:

**Patient Profile:**
- Name: ${context.patientName}
- Age: ${context.age} years
- Gender: ${context.gender}
- Residence: ${context.residence}
- Education: ${context.education}
- Occupation: ${context.occupation}
- BMI: ${context.bmi} (${context.bmiCategory})
- Diabetes Duration: ${context.diabetesDuration}
- On Medications: ${context.onMedications}
- Medication Source: ${context.medicationSource}
- Follows Diet: ${context.followsDiet}
- Physical Activity: ${context.physicalActivity}
- Last Blood Test: ${context.lastBloodTest}

**Generated Summary Report:**
${context.summary}

**Generated Recommendations:**
${context.recommendations}
`;

    const combinedSystemPrompt = SYSTEM_PROMPT + "\n\n" + contextMessage;

    const chatMessages = messages
      .filter((m: { role: string; content: string }) => m.role === "user" || m.role === "assistant")
      .map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    const res = await fetch(`${llm.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${llm.apiKey}`,
      },
      body: JSON.stringify({
        model: llm.model,
        messages: [
          { role: "system", content: combinedSystemPrompt },
          ...chatMessages,
        ],
        temperature: 0.6,
        max_tokens: 1536,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Local LLM connection error (${res.status}): ${errText}`);
    }

    const data = await res.json();
    const reply = data.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error("Local Chat API error:", error?.message);
    return NextResponse.json(
      { error: error.message || "Failed to process chat request" },
      { status: 500 }
    );
  }
}
