export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmConfig {
  provider: 'gemini' | 'openai-compat';
  baseUrl: string;
  model: string;
  apiKey: string;
  isConfigured: boolean;
}

/**
 * Resolves the LLM configuration from environment variables.
 * Prefers native Gemini REST API when GEMINI_API_KEY / GOOGLE_API_KEY is present,
 * and supports Groq, OpenAI, or explicit OpenAI-compatible endpoints (including local Ollama).
 */
export function resolveLlmConfig(): LlmConfig {
  if (process.env.LLM_BASE_URL) {
    return {
      provider: 'openai-compat',
      baseUrl: process.env.LLM_BASE_URL.replace(/\/$/, ''),
      model: process.env.LLM_MODEL || 'qwen2.5:14b',
      apiKey: process.env.LLM_API_KEY || 'ollama',
      isConfigured: true,
    };
  }

  const geminiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (geminiKey) {
    return {
      provider: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: process.env.GEMINI_MODEL || process.env.LLM_MODEL || 'gemini-2.5-flash',
      apiKey: geminiKey.trim(),
      isConfigured: true,
    };
  }

  if (process.env.GROQ_API_KEY) {
    return {
      provider: 'openai-compat',
      baseUrl: (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, ''),
      model: process.env.GROQ_MODEL || process.env.LLM_MODEL || 'llama-3.3-70b-versatile',
      apiKey: process.env.GROQ_API_KEY.trim(),
      isConfigured: true,
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      provider: 'openai-compat',
      baseUrl: 'https://api.openai.com/v1',
      model: process.env.OPENAI_MODEL || process.env.LLM_MODEL || 'gpt-4o-mini',
      apiKey: process.env.OPENAI_API_KEY.trim(),
      isConfigured: true,
    };
  }

  const isVercel = Boolean(process.env.VERCEL);
  return {
    provider: 'openai-compat',
    baseUrl: 'http://localhost:11434/v1',
    model: process.env.LLM_MODEL || 'qwen2.5:14b',
    apiKey: 'ollama',
    isConfigured: !isVercel,
  };
}

async function callGeminiNative(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: LlmMessage[],
  temperature: number,
  maxOutputTokens: number
): Promise<string> {
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const modelsToTry =
    model === 'gemini-2.5-flash'
      ? ['gemini-2.5-flash', 'gemini-2.0-flash']
      : [model, 'gemini-2.5-flash', 'gemini-2.0-flash'].filter((v, i, a) => a.indexOf(v) === i);

  let lastError = 'Gemini API request failed';

  for (const candidateModel of modelsToTry) {
    const isThinkingModel = candidateModel.includes('2.5');
    const generationConfig: Record<string, any> = {
      temperature,
      maxOutputTokens,
    };
    if (isThinkingModel) {
      // Disable hidden thinking tokens for fast, deterministic responses within Vercel timeouts
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidateModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      lastError = `Gemini (${candidateModel}) error ${res.status}: ${errText}`;
      console.error(lastError);
      continue;
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts
      .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (text) {
      return text;
    }
    lastError = `Gemini (${candidateModel}) returned empty content`;
  }

  throw new Error(lastError);
}

/**
 * Calls the configured LLM provider (native Gemini or OpenAI-compatible) and returns text.
 */
export async function callLlm(options: {
  systemPrompt: string;
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  const config = resolveLlmConfig();
  if (!config.isConfigured) {
    throw new Error('LLM provider is not configured');
  }

  const temperature = options.temperature ?? 0.5;
  const maxTokens = options.maxTokens ?? 1600;

  if (config.provider === 'gemini') {
    return callGeminiNative(
      config.apiKey,
      config.model,
      options.systemPrompt,
      options.messages,
      temperature,
      maxTokens
    );
  }

  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: options.systemPrompt },
        ...options.messages.filter((m) => m.role !== 'system'),
      ],
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM connection error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Empty response from LLM');
  }
  return content;
}
