const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const SYSTEM_INSTRUCTION = [
  'Explique em português do Brasil o parecer determinístico de uma simulação com regras fictícias.',
  'Use apenas os fatos fornecidos. Cite os itens relevantes e preserve seu estado.',
  'A resposta é consultiva. Não aprove operações, não altere requisitos e não invente fatos.',
].join(' ');

class GeminiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function configuredModel() {
  const model = process.env.GEMINI_MODEL?.trim();
  return process.env.GEMINI_API_KEY?.trim() && /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(model || '')
    ? model : null;
}

function explanationFrom(data, allowedItems) {
  const candidate = data?.candidates?.[0];
  if (candidate?.finishReason !== 'STOP' || !Array.isArray(candidate.content?.parts)) {
    throw new GeminiError(502, 'invalid_provider_response');
  }

  try {
    const text = candidate.content.parts.filter(part => !part.thought).map(part => part.text || '').join('');
    const result = JSON.parse(text);
    if (!result || Object.keys(result).length !== 2 ||
        typeof result.summary !== 'string' || !result.summary.trim() || result.summary.length > 1200 ||
        !Array.isArray(result.itemRefs) ||
        new Set(result.itemRefs).size !== result.itemRefs.length ||
        !result.itemRefs.every(item => allowedItems.has(item))) {
      throw new Error('Invalid explanation');
    }
    return { summary: result.summary.trim(), itemRefs: result.itemRefs };
  } catch {
    throw new GeminiError(502, 'invalid_provider_response');
  }
}

async function explainAssessment(facts, { timeoutMs = 45_000 } = {}) {
  const model = configuredModel();
  if (!model) throw new GeminiError(503, 'provider_unconfigured');

  const allowedItems = new Set(facts.items.map(item => item.number));
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const response = await fetch(`${ENDPOINT}/${model}:generateContent`, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY.trim(),
      },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: JSON.stringify(facts) }] }],
        generationConfig: {
          maxOutputTokens: 1024,
          responseMimeType: 'application/json',
          responseJsonSchema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              itemRefs: { type: 'array', items: { type: 'integer' } },
            },
            required: ['summary', 'itemRefs'],
          },
        },
      }),
    });
    if (!response.ok) {
      const unavailable = response.status === 429 || response.status >= 500;
      throw new GeminiError(unavailable ? 503 : 502, 'provider_unavailable');
    }
    return { provider: 'gemini', model, ...explanationFrom(await response.json(), allowedItems) };
  } catch (error) {
    if (signal.aborted) throw new GeminiError(504, 'provider_timeout');
    if (error instanceof GeminiError) throw error;
    throw new GeminiError(502, 'invalid_provider_response');
  }
}

module.exports = { configuredModel, explainAssessment, GeminiError };
