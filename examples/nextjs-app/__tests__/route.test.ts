/**
 * route.ts 단위 테스트 — provider 분기 + 환경변수 검증
 * jest-environment-node 기반, fetch는 globalThis.fetch를 jest.spyOn으로 mock
 */

// NextRequest, NextResponse mock
const mockJson = jest.fn();
const mockNextResponse = {
  json: (data: unknown, init?: { status?: number }) => {
    mockJson(data, init);
    return new Response(JSON.stringify(data), {
      status: init?.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  },
};

jest.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    private _body: string;
    constructor(_url: string, init?: RequestInit) {
      this._body = typeof init?.body === 'string' ? init.body : '';
    }
    async json() {
      return JSON.parse(this._body);
    }
  },
  NextResponse: mockNextResponse,
}));

const makeRequest = (body: unknown) => {
  const { NextRequest } = require('next/server');
  return new NextRequest('http://localhost/api/llm', {
    method: 'POST',
    body: JSON.stringify(body),
  });
};

const mockMessages = [{ role: 'user', content: '안녕하세요' }];

describe('POST /api/llm — provider 분기 검증', () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('data: {}\n\n', {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      }),
    );
    mockJson.mockClear();
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
  });

  test('claude provider — Anthropic API URL로 fetch 요청', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    const { POST } = await import('../app/api/llm/route');

    await POST(makeRequest({ provider: 'claude', messages: mockMessages }));

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'x-api-key': 'test-anthropic-key' }),
      }),
    );
  });

  test('openai provider — OpenAI API URL로 fetch 요청', async () => {
    process.env.OPENAI_API_KEY = 'test-openai-key';
    const { POST } = await import('../app/api/llm/route');

    await POST(makeRequest({ provider: 'openai', messages: mockMessages }));

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.openai.com/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer test-openai-key' }),
      }),
    );
  });

  test('gemini provider — Gemini API URL로 fetch 요청', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    const { POST } = await import('../app/api/llm/route');

    await POST(makeRequest({ provider: 'gemini', messages: mockMessages }));

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('generativelanguage.googleapis.com'),
      expect.objectContaining({ method: 'POST' }),
    );
    // API 키는 URL 쿼리 파라미터로 전달 (Gemini 방식)
    const calledUrl = fetchSpy.mock.calls[0][0] as string;
    expect(calledUrl).toContain('key=test-gemini-key');
  });
});

describe('POST /api/llm — 환경변수 누락 시 500 반환', () => {
  beforeEach(() => {
    jest.resetModules();
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    mockJson.mockClear();
  });

  test('claude provider — ANTHROPIC_API_KEY 누락 시 500', async () => {
    const { POST } = await import('../app/api/llm/route');
    const res = await POST(makeRequest({ provider: 'claude', messages: mockMessages }));
    expect(res.status).toBe(500);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining('ANTHROPIC_API_KEY') }),
      expect.objectContaining({ status: 500 }),
    );
  });

  test('openai provider — OPENAI_API_KEY 누락 시 500', async () => {
    const { POST } = await import('../app/api/llm/route');
    const res = await POST(makeRequest({ provider: 'openai', messages: mockMessages }));
    expect(res.status).toBe(500);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining('OPENAI_API_KEY') }),
      expect.objectContaining({ status: 500 }),
    );
  });

  test('gemini provider — GEMINI_API_KEY 누락 시 500', async () => {
    const { POST } = await import('../app/api/llm/route');
    const res = await POST(makeRequest({ provider: 'gemini', messages: mockMessages }));
    expect(res.status).toBe(500);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining('GEMINI_API_KEY') }),
      expect.objectContaining({ status: 500 }),
    );
  });

  test('알 수 없는 provider — 400 반환', async () => {
    const { POST } = await import('../app/api/llm/route');
    const res = await POST(makeRequest({ provider: 'unknown', messages: mockMessages }));
    expect(res.status).toBe(400);
  });

  test('provider 없음 — 400 반환', async () => {
    const { POST } = await import('../app/api/llm/route');
    const res = await POST(makeRequest({ messages: mockMessages }));
    expect(res.status).toBe(400);
  });
});
