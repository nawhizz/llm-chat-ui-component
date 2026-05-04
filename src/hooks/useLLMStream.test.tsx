import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLLMStream } from './useLLMStream';
import { ChatError } from '@/adapters/types';
import type { LLMAdapter, ChatChunk } from '@/adapters/types';

/** 주어진 청크 배열을 yield하는 Mock 어댑터 생성 */
function createTestAdapter(
  chunks: ChatChunk[],
  delayMs = 0,
  signal?: { shouldAbortAfter?: number },
): LLMAdapter {
  return {
    name: 'claude',
    async *sendMessage(params) {
      let count = 0;
      for (const chunk of chunks) {
        if (params.signal?.aborted) return;
        if (signal?.shouldAbortAfter !== undefined && count >= signal.shouldAbortAfter) return;
        if (delayMs > 0) {
          await new Promise((r) => setTimeout(r, delayMs));
        }
        if (params.signal?.aborted) return;
        yield chunk;
        count++;
      }
    },
  };
}

/** ChatError를 throw하는 Mock 어댑터 */
function createErrorAdapter(error: ChatError): LLMAdapter {
  return {
    name: 'claude',
    async *sendMessage(): AsyncIterable<ChatChunk> {
      throw error;
    },
  };
}

describe('useLLMStream', () => {
  beforeEach(() => {
    vi.clearAllTimers();
  });

  it('(1) Mock adapter로 정상 send/누적', async () => {
    const adapter = createTestAdapter([
      { type: 'text', delta: '안녕' },
      { type: 'text', delta: '하세요' },
      { type: 'usage', usage: { inputTokens: 5, outputTokens: 2 } },
      { type: 'finish', reason: 'stop' },
    ]);

    const onUsage = vi.fn();
    const { result } = renderHook(() =>
      useLLMStream({ adapter, onUsage }),
    );

    await act(async () => {
      await result.current.send('hello');
    });

    const msgs = result.current.messages;
    expect(msgs).toHaveLength(2);
    expect(msgs[0].role).toBe('user');
    expect(msgs[0].content).toBe('hello');
    expect(msgs[1].role).toBe('assistant');
    expect(msgs[1].content).toBe('안녕하세요');
    expect(result.current.isStreaming).toBe(false);
    expect(result.current.error).toBeNull();
    expect(onUsage).toHaveBeenCalledWith({ inputTokens: 5, outputTokens: 2 });
  });

  it('(2) abort 동작', async () => {
    // abort 후 isStreaming이 false가 되고 error가 설정되지 않는지 확인
    let resolveAbort: () => void;
    const abortPromise = new Promise<void>((r) => { resolveAbort = r; });

    const slowAdapter: LLMAdapter = {
      name: 'claude',
      async *sendMessage(params) {
        yield { type: 'text', delta: '첫' };
        // 두 번째 청크 전에 abort 신호 대기
        await abortPromise;
        if (params.signal?.aborted) return;
        yield { type: 'text', delta: '번째' };
        yield { type: 'finish', reason: 'stop' };
      },
    };

    const { result } = renderHook(() => useLLMStream({ adapter: slowAdapter }));

    let sendPromise: Promise<void>;
    act(() => {
      sendPromise = result.current.send('test');
    });

    // 첫 청크가 도착하기를 기다림
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    // abort 호출
    act(() => {
      result.current.abort();
      resolveAbort!();
    });

    await act(async () => {
      await sendPromise!;
    });

    expect(result.current.isStreaming).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('(3) adapter 변경 시 이전 스트림 abort', async () => {
    const abortSpy = vi.fn();

    const firstAdapter: LLMAdapter = {
      name: 'claude',
      async *sendMessage(params) {
        // 50ms 대기 후 청크 yield
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 50);
          params.signal?.addEventListener('abort', () => {
            clearTimeout(timer);
            abortSpy();
            resolve();
          });
        });
        if (!params.signal?.aborted) {
          yield { type: 'text', delta: '첫 번째 응답' };
          yield { type: 'finish', reason: 'stop' };
        }
      },
    };

    const secondAdapter = createTestAdapter([
      { type: 'text', delta: '두 번째 응답' },
      { type: 'finish', reason: 'stop' },
    ]);

    const { result, rerender } = renderHook(
      ({ adapter }) => useLLMStream({ adapter }),
      { initialProps: { adapter: firstAdapter } },
    );

    // 첫 번째 어댑터로 전송 시작 (완료 대기 안 함)
    act(() => {
      void result.current.send('test');
    });

    // 약간 대기 후 adapter 변경
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    // adapter 변경 → 첫 번째 스트림 abort 되어야 함
    rerender({ adapter: secondAdapter });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 100));
    });

    expect(abortSpy).toHaveBeenCalled();
  });

  it('(4) ChatError 시 setError 호출', async () => {
    const chatError = new ChatError('rate_limit', '요청 한도 초과', 'claude', true, 429);
    const adapter = createErrorAdapter(chatError);
    const onError = vi.fn();

    const { result } = renderHook(() => useLLMStream({ adapter, onError }));

    await act(async () => {
      await result.current.send('hello');
    });

    expect(result.current.error).toBe(chatError);
    expect(onError).toHaveBeenCalledWith(chatError);
    expect(result.current.isStreaming).toBe(false);
  });
});
