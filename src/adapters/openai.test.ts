import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createOpenAIAdapter } from './openai';
import { ChatError } from './types';
import type { ChatMessage } from '@/lib/message';

const ENDPOINT = '/api/chat';

function makeMessages(text: string): ChatMessage[] {
  return [{ id: '1', role: 'user', content: text, timestamp: Date.now() }];
}

function makeSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(ctrl) {
      for (const chunk of chunks) ctrl.enqueue(encoder.encode(chunk));
      ctrl.close();
    },
  });
}

function mockFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe('createOpenAIAdapter', () => {
  it('delta 스트리밍: text 청크 순서 yield', async () => {
    const sseChunks = [
      'data: {"choices":[{"delta":{"content":"안녕"},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{"content":"하세요"},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n',
    ];
    mockFetch(new Response(makeSseStream(sseChunks), { status: 200 }));

    const adapter = createOpenAIAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({
      messages: makeMessages('안녕'),
      model: 'gpt-4o',
    })) {
      chunks.push(chunk);
    }

    expect(chunks[0]).toEqual({ type: 'text', delta: '안녕' });
    expect(chunks[1]).toEqual({ type: 'text', delta: '하세요' });
    expect(chunks[2]).toEqual({ type: 'finish', reason: 'stop' });
  });

  it('[DONE] 마커 → finish(stop) 후 종료', async () => {
    const sseChunks = [
      'data: {"choices":[{"delta":{"content":"hi"},"finish_reason":null}]}\n\n',
      'data: [DONE]\n\n',
    ];
    mockFetch(new Response(makeSseStream(sseChunks), { status: 200 }));

    const adapter = createOpenAIAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({
      messages: makeMessages('hi'),
      model: 'gpt-4o',
    })) {
      chunks.push(chunk);
    }

    const types = chunks.map((c) => (c as { type: string }).type);
    expect(types).toContain('text');
    expect(types[types.length - 1]).toBe('finish');
    expect((chunks[chunks.length - 1] as { reason: string }).reason).toBe('stop');
  });

  it('usage 청크 포함 — inputTokens/outputTokens 정규화', async () => {
    const sseChunks = [
      'data: {"choices":[{"delta":{"content":"ok"},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"completion_tokens":5}}\n\n',
      'data: [DONE]\n\n',
    ];
    mockFetch(new Response(makeSseStream(sseChunks), { status: 200 }));

    const adapter = createOpenAIAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({
      messages: makeMessages('ok'),
      model: 'gpt-4o',
    })) {
      chunks.push(chunk);
    }

    const usageChunk = chunks.find((c) => (c as { type: string }).type === 'usage') as
      | { type: string; usage: { inputTokens: number; outputTokens: number } }
      | undefined;

    expect(usageChunk).toBeDefined();
    expect(usageChunk?.usage.inputTokens).toBe(10);
    expect(usageChunk?.usage.outputTokens).toBe(5);
  });

  it('PDF 첨부 fallback — console.warn + 텍스트 prepend (ChatError 미발생)', async () => {
    const sseChunks = ['data: [DONE]\n\n'];
    mockFetch(new Response(makeSseStream(sseChunks), { status: 200 }));

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const adapter = createOpenAIAdapter({ apiEndpoint: ENDPOINT });

    const msgWithPdf: ChatMessage = {
      id: '1',
      role: 'user',
      content: '이 PDF를 분석해주세요',
      timestamp: Date.now(),
      attachments: [
        {
          id: 'att-1',
          kind: 'pdf',
          mimeType: 'application/pdf',
          filename: 'test.pdf',
          size: 1024,
          data: 'base64data',
        },
      ],
    };

    // ChatError 없이 정상 완료되어야 함
    let errorCaught = false;
    try {
      for await (const _ of adapter.sendMessage({ messages: [msgWithPdf], model: 'gpt-4o' })) {
        void _;
      }
    } catch {
      errorCaught = true;
    }

    expect(errorCaught).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('PDF'));
    warnSpy.mockRestore();
  });

  it('AbortController.abort() → ChatError(code="aborted")', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(Object.assign(new Error('aborted'), { name: 'AbortError' })),
    );

    const adapter = createOpenAIAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;
    controller.abort();

    try {
      for await (const _ of adapter.sendMessage({
        messages: makeMessages('중단'),
        model: 'gpt-4o',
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
