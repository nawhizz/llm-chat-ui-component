import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createMockAdapter } from './mock';
import { ChatError } from './types';
import type { ChatMessage } from '@/lib/message';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/** 테스트용 user 메시지 생성 헬퍼 */
function makeMessages(text: string): ChatMessage[] {
  return [
    {
      id: 'msg-1',
      role: 'user',
      content: text,
      timestamp: Date.now(),
    },
  ];
}

describe('createMockAdapter', () => {
  it('text → usage → finish 순서로 청크 yield', async () => {
    const adapter = createMockAdapter();
    const chunks: string[] = [];

    const promise = (async () => {
      for await (const chunk of adapter.sendMessage({
        messages: makeMessages('테스트'),
        model: 'claude-opus-4-7',
      })) {
        chunks.push(chunk.type);
      }
    })();

    await vi.runAllTimersAsync();
    await promise;

    const textChunks = chunks.filter((t) => t === 'text');
    expect(textChunks.length).toBeGreaterThan(0);

    const usageIdx = chunks.indexOf('usage');
    const lastTextIdx = chunks.lastIndexOf('text');
    expect(usageIdx).toBeGreaterThan(lastTextIdx);
    expect(chunks[chunks.length - 1]).toBe('finish');
  });

  it('finish 청크의 reason이 "stop"', async () => {
    const adapter = createMockAdapter();
    let finishReason: string | undefined;

    const promise = (async () => {
      for await (const chunk of adapter.sendMessage({
        messages: makeMessages('안녕'),
        model: 'claude-opus-4-7',
      })) {
        if (chunk.type === 'finish') finishReason = chunk.reason;
      }
    })();

    await vi.runAllTimersAsync();
    await promise;

    expect(finishReason).toBe('stop');
  });

  it('AbortController.abort() 시 ChatError(code="aborted") throw', async () => {
    const adapter = createMockAdapter();
    const controller = new AbortController();
    let caught: unknown;

    const promise = (async () => {
      try {
        for await (const chunk of adapter.sendMessage({
          messages: makeMessages('중단 테스트'),
          model: 'claude-opus-4-7',
          signal: controller.signal,
        })) {
          void chunk;
          controller.abort();
        }
      } catch (e) {
        caught = e;
      }
    })();

    await vi.runAllTimersAsync();
    await promise;

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('aborted');
  });

  it('이미 aborted된 signal로 호출 시 즉시 ChatError throw', async () => {
    const adapter = createMockAdapter();
    const controller = new AbortController();
    controller.abort();
    let caught: unknown;

    const promise = (async () => {
      try {
        for await (const chunk of adapter.sendMessage({
          messages: makeMessages('즉시 중단'),
          model: 'claude-opus-4-7',
          signal: controller.signal,
        })) {
          void chunk; // 도달하지 않아야 함
        }
      } catch (e) {
        caught = e;
      }
    })();

    await vi.runAllTimersAsync();
    await promise;

    expect(caught).toBeInstanceOf(ChatError);
    expect((caught as ChatError).code).toBe('aborted');
  });

  it('adapter.name이 "claude"', () => {
    const adapter = createMockAdapter();
    expect(adapter.name).toBe('claude');
  });
});
