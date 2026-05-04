import { NextRequest, NextResponse } from 'next/server';

/**
 * LLM API 프록시 Route Handler.
 * API 키는 서버 환경변수에서만 읽으므로 클라이언트에 절대 노출되지 않는다.
 *
 * POST body: { provider, messages, model, systemPrompt, maxTokens, temperature }
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: '요청 본문이 올바르지 않습니다.' }, { status: 400 });
  }

  const { provider, messages, model, systemPrompt, maxTokens, temperature } = body as {
    provider: string;
    messages: Array<{ role: string; content: string }>;
    model?: string;
    systemPrompt?: string;
    maxTokens?: number;
    temperature?: number;
  };

  if (!provider) {
    return NextResponse.json({ error: 'provider 파라미터가 필요합니다.' }, { status: 400 });
  }

  try {
    switch (provider) {
      case 'claude':
        return await proxyToClaude({ messages, model, systemPrompt, maxTokens, temperature });
      case 'openai':
        return await proxyToOpenAI({ messages, model, systemPrompt, maxTokens, temperature });
      case 'gemini':
        return await proxyToGemini({ messages, model, systemPrompt, maxTokens, temperature });
      default:
        return NextResponse.json(
          { error: `지원하지 않는 공급자입니다: ${provider}` },
          { status: 400 },
        );
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface ProxyParams {
  messages: Array<{ role: string; content: string }>;
  model?: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
}

/** Anthropic /v1/messages 프록시 */
async function proxyToClaude({
  messages,
  model,
  systemPrompt,
  maxTokens,
  temperature,
}: ProxyParams): Promise<Response> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다.' },
      { status: 500 },
    );
  }

  const payload: Record<string, unknown> = {
    model: model ?? 'claude-opus-4-7',
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    max_tokens: maxTokens ?? 4096,
    stream: true,
  };
  if (systemPrompt) payload.system = systemPrompt;
  if (temperature !== undefined) payload.temperature = temperature;

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(payload),
  });

  // upstream 응답을 그대로 스트리밍 전달 (proxy 패턴)
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  });
}

/** OpenAI /v1/chat/completions 프록시 */
async function proxyToOpenAI({
  messages,
  model,
  systemPrompt,
  maxTokens,
  temperature,
}: ProxyParams): Promise<Response> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'OPENAI_API_KEY 환경변수가 설정되지 않았습니다.' },
      { status: 500 },
    );
  }

  const openaiMessages: Array<{ role: string; content: string }> = [];
  if (systemPrompt) {
    openaiMessages.push({ role: 'system', content: systemPrompt });
  }
  openaiMessages.push(
    ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : m.role, content: m.content })),
  );

  const payload: Record<string, unknown> = {
    model: model ?? 'gpt-4o',
    messages: openaiMessages,
    stream: true,
    stream_options: { include_usage: true },
  };
  if (maxTokens) payload.max_tokens = maxTokens;
  if (temperature !== undefined) payload.temperature = temperature;

  const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  });
}

/** Google Gemini :streamGenerateContent 프록시 */
async function proxyToGemini({
  messages,
  model,
  systemPrompt,
  maxTokens,
  temperature,
}: ProxyParams): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' },
      { status: 500 },
    );
  }

  const geminiModel = model ?? 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:streamGenerateContent?alt=sse&key=${apiKey}`;

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const payload: Record<string, unknown> = { contents };
  if (systemPrompt) {
    payload.systemInstruction = { parts: [{ text: systemPrompt }] };
  }
  const generationConfig: Record<string, unknown> = {};
  if (maxTokens) generationConfig.maxOutputTokens = maxTokens;
  if (temperature !== undefined) generationConfig.temperature = temperature;
  if (Object.keys(generationConfig).length > 0) payload.generationConfig = generationConfig;

  const upstream = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  });
}

/*
 * === Pages Router 변형 (참고용) ===
 *
 * pages/api/llm.ts 에서 동일 로직을 구현하려면:
 *
 * import type { NextApiRequest, NextApiResponse } from 'next';
 *
 * export const config = { api: { responseLimit: false } };
 *
 * export default async function handler(req: NextApiRequest, res: NextApiResponse) {
 *   if (req.method !== 'POST') return res.status(405).end();
 *   const { provider, ... } = req.body;
 *   // proxyToClaude / proxyToOpenAI / proxyToGemini 호출
 *   // upstream.body를 pipe로 res에 전달
 *   upstream.body?.pipe(res);
 * }
 *
 *
 * === Express/Fastify 변형 (참고용) ===
 *
 * Express:
 *   app.post('/api/llm', async (req, res) => {
 *     const { provider } = req.body;
 *     // ... 동일 로직
 *     // upstream.body?.pipe(res);
 *   });
 *
 * Fastify:
 *   fastify.post('/api/llm', async (request, reply) => {
 *     // ... 동일 로직
 *     return reply.send(upstream.body);
 *   });
 */
