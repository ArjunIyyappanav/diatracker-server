export interface LlmConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
  isConfigured: boolean;
}

/**
 * Resolves the OpenAI-compatible LLM endpoint from environment variables.
 * Supports explicit LLM_* vars, or single-key cloud setup via GROQ_API_KEY,
 * GEMINI_API_KEY, or OPENAI_API_KEY, falling back to local Ollama only when
 * running outside Vercel (or when LLM_BASE_URL is explicitly provided).
 */
export function resolveLlmConfig(): LlmConfig {
  if (process.env.LLM_BASE_URL) {
    return {
      baseUrl: process.env.LLM_BASE_URL.replace(/\/$/, ''),
      model: process.env.LLM_MODEL || 'qwen2.5:14b',
      apiKey: process.env.LLM_API_KEY || 'ollama',
      isConfigured: true,
    };
  }

  if (process.env.GROQ_API_KEY) {
    return {
      baseUrl: (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, ''),
      model: process.env.GROQ_MODEL || process.env.LLM_MODEL || 'llama-3.3-70b-versatile',
      apiKey: process.env.GROQ_API_KEY,
      isConfigured: true,
    };
  }

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey) {
    return {
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: process.env.GEMINI_MODEL || process.env.LLM_MODEL || 'gemini-2.5-flash',
      apiKey: geminiKey,
      isConfigured: true,
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      baseUrl: 'https://api.openai.com/v1',
      model: process.env.OPENAI_MODEL || process.env.LLM_MODEL || 'gpt-4o-mini',
      apiKey: process.env.OPENAI_API_KEY,
      isConfigured: true,
    };
  }

  // On Vercel without any cloud LLM key configured, skip attempting localhost:11434
  const isVercel = Boolean(process.env.VERCEL);
  return {
    baseUrl: 'http://localhost:11434/v1',
    model: process.env.LLM_MODEL || 'qwen2.5:14b',
    apiKey: 'ollama',
    isConfigured: !isVercel,
  };
}
