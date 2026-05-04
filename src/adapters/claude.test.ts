import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createClaudeAdapter } from './claude';
import { ChatError } from './types';
import type { ChatMessage } from '@/lib/message';

const ENDPOINT = '/api/chat';

/** 테스트용 메시지 생성 헬퍼 */
function makeMessages(text: string): ChatMessage[] {
  return [{ id: '1', role: 'user', content: text, timestamp: Date.now() }];
}

/** SSE 형식 문자열을 ReadableStream으로 변환 */
function makeSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(ctrl) {
      for (const chunk of chunks) ctrl.enqueue(encoder.encode(chunk));
      ctrl.close();
    },
  });
}

/** mock fetch 설정 헬퍼 */
function mockFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe('createClaudeAdapter', () => {
  it('정상 스트리밍: text → usage → finish 순서 yield', async () => {
    const sseChunks = [
      'event: content_block_delta\ndata: {"delta":{"type":"text_delta","text":"안녕"}}\n\n',
      'event: content_block_delta\ndata: {"delta":{"type":"text_delta","text":"하세요"}}\n\n',
      'event: message_delta\ndata: {"usage":{"input_tokens":10,"output_tokens":5}}\n\n',
      'event: message_stop\ndata: {}\n\n',
    ];
    mockFetch(new Response(makeSseStream(sseChunks), { status: 200 }));

    const adapter = createClaudeAdapter({ apiEndpoint: ENDPOINT });
    const chunks: unknown[] = [];

    for await (const chunk of adapter.sendMessage({
      messages: makeMessages('안녕'),
      model: 'claude-opus-4-7',
    })) {
      chunks.push(chunk);
    }

    expect(chunks[0]).toEqual({ type: 'text', delta: '안녕' });
    expect(chunks[1]).toEqual({ type: 'text', delta: '하세요' });
    expect(chunks[2]).toEqual({ type: 'usage', usage: { inputTokens: 10, outputTokens: 5 } });
    expect(chunks[3]).toEqual({ type: 'finish', reason: 'stop' });
  });

  it('401 응답 → ChatError(code="auth", retryable=false)', async () => {
    mockFetch(
      new Response(JSON.stringify({ error: { message: '인증 실패' } }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const adapter = createClaudeAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;
    try {
      for await (const _ of adapter.sendMessage({ messages: makeMessages('test'), model: 'claude-opus-4-7' })) {
        void _;
      }
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('auth');
    expect((caught as ChatError).retryable).toBe(false);
    expect((caught as ChatError).status).toBe(401);
  });

  it('429 응답 → ChatError(code="rate_limit", retryable=true)', async () => {
    mockFetch(
      new Response(JSON.stringify({ error: { message: '속도 제한' } }), {
        status: 429,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const adapter = createClaudeAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;
    try {
      for await (const _ of adapter.sendMessage({ messages: makeMessages('test'), model: 'claude-opus-4-7' })) {
        void _;
      }
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('rate_limit');
    expect((caught as ChatError).retryable).toBe(true);
    expect((caught as ChatError).status).toBe(429);
  });

  it('500 응답 → ChatError(code="server", retryable=true)', async () => {
    mockFetch(
      new Response(JSON.stringify({ error: { message: '서버 오류' } }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const adapter = createClaudeAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;
    try {
      for await (const _ of adapter.sendMessage({ messages: makeMessages('test'), model: 'claude-opus-4-7' })) {
        void _;
      }
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('server');
    expect((caught as ChatError).retryable).toBe(true);
  });

  it('AbortController.abort() → ChatError(code="aborted")', async () => {
    const controller = new AbortController();

    // fetch가 AbortError를 던지도록 mock
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(Object.assign(new Error('aborted'), { name: 'AbortError' })),
    );

    const adapter = createClaudeAdapter({ apiEndpoint: ENDPOINT });
    let caught: unknown;
    controller.abort();

    try {
      for await (const _ of adapter.sendMessage({
        messages: makeMessages('중단'),
        model: 'claude-opus-4-7',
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
