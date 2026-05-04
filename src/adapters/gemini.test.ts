import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createGeminiAdapter } from './gemini';
import { ChatError } from './types';
import type { ChatMessage } from '@/lib/message';

const ENDPOINT = '/api/chat';

function makeMessages(text: string): ChatMessage[] {
  return [{ id: '1', role: 'user', content: text, timestamp: Date.now() }];
}

/** newline-delimited JSON 스트림을 ReadableStream으로 변환 */
function makeJsonStream(objects: unknown[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(ctrl) {
      for (const obj of objects) {
        ctrl.enqueue(encoder.encode(JSON.stringify(obj) + '\n'));
      }
      ctrl.close();
    },
  });
}

function mockFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe('createGeminiAdapter', () => {
  it('정상 JSON streaming: text → usage → finish 순서 yield', async () => {
    const jsonObjects = [
      {
        candidates: [{ content: { parts: [{ text: '안녕' }] } }],
      },
      {
        candidates: [{ content: { parts: [{ text: '하세요' }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
      },
    ];
    mockFetch(new Response(makeJsonStream(jsonObjects), { status: 200 }));

    const adapter = createGeminiAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({
      messages: makeMessages('안녕'),
      model: 'gemini-2.0-flash',
    })) {
      chunks.push(chunk);
    }

    expect(chunks[0]).toEqual({ type: 'text', delta: '안녕' });
    expect(chunks[1]).toEqual({ type: 'text', delta: '하세요' });

    const usageChunk = chunks.find((c) => (c as { type: string }).type === 'usage');
    expect(usageChunk).toEqual({
      type: 'usage',
      usage: { inputTokens: 10, outputTokens: 5 },
    });

    const finishChunk = chunks.find((c) => (c as { type: string }).type === 'finish');
    expect(finishChunk).toEqual({ type: 'finish', reason: 'stop' });
  });

  it('PDF 직접 전송: inline_data로 변환 후 정상 처리', async () => {
    const jsonObjects = [
      {
        candidates: [{ content: { parts: [{ text: 'PDF 내용 분석 완료' }] }, finishReason: 'STOP' }],
      },
    ];
    mockFetch(new Response(makeJsonStream(jsonObjects), { status: 200 }));

    const msgWithPdf: ChatMessage = {
      id: '1',
      role: 'user',
      content: 'PDF를 분석해주세요',
      timestamp: Date.now(),
      attachments: [
        {
          id: 'att-1',
          kind: 'pdf',
          mimeType: 'application/pdf',
          filename: 'test.pdf',
          size: 1024,
          data: 'base64pdfdata',
        },
      ],
    };

    // fetch 호출 시 전달된 body 검증
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(makeJsonStream(jsonObjects), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const adapter = createGeminiAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({ messages: [msgWithPdf], model: 'gemini-2.0-flash' })) {
      chunks.push(chunk);
    }

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    const firstContent = body.contents[0];
    // PDF가 inline_data로 변환되어야 함
    expect(firstContent.parts[0]).toHaveProperty('inline_data');
    expect(firstContent.parts[0].inline_data.mime_type).toBe('application/pdf');
    expect(chunks.some((c) => (c as { type: string }).type === 'text')).toBe(true);
  });

  it('safety 차단 → ChatError(code="safety", retryable=false)', async () => {
    const jsonObjects = [
      {
        candidates: [{ finishReason: 'SAFETY' }],
      },
    ];
    mockFetch(new Response(makeJsonStream(jsonObjects), { status: 200 }));

    const adapter = createGeminiAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;

    try {
      for await (const _ of adapter.sendMessage({
        messages: makeMessages('위험한 질문'),
        model: 'gemini-2.0-flash',
      })) {
        void _;
      }
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('safety');
    expect((caught as ChatError).retryable).toBe(false);
    expect((caught as ChatError).provider).toBe('gemini');
  });

  it('usage: promptTokenCount/candidatesTokenCount 정규화', async () => {
    const jsonObjects = [
      {
        candidates: [{ content: { parts: [{ text: 'ok' }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 8 },
      },
    ];
    mockFetch(new Response(makeJsonStream(jsonObjects), { status: 200 }));

    const adapter = createGeminiAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({
      messages: makeMessages('ok'),
      model: 'gemini-2.0-flash',
    })) {
      chunks.push(chunk);
    }

    const usageChunk = chunks.find((c) => (c as { type: string }).type === 'usage') as
      | { usage: { inputTokens: number; outputTokens: number } }
      | undefined;

    expect(usageChunk?.usage.inputTokens).toBe(20);
    expect(usageChunk?.usage.outputTokens).toBe(8);
  });

  it('AbortController.abort() → ChatError(code="aborted")', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(Object.assign(new Error('aborted'), { name: 'AbortError' })),
    );

    const adapter = createGeminiAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;
    controller.abort();

    try {
      for await (const _ of adapter.sendMessage({
        messages: makeMessages('중단'),
        model: 'gemini-2.0-flash',
        signal: controller.signal,
      })) {
        void _;
      }
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('aborted');
  });
});
