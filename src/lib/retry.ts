// retry.ts - exponential backoff 재시도 래퍼
// ChatError.retryable=true인 경우만 재시도하며 AbortSignal로 즉시 중단 가능

import { ChatError } from '@/adapters/types';

interface RetryOptions {
  /** 최대 시도 횟수 (기본 3) */
  maxAttempts?: number;
  /** 첫 번째 재시도 대기 시간 ms (기본 250, 이후 2배씩 증가) */
  baseDelayMs?: number;
  /** 중단 신호 */
  signal?: AbortSignal;
}

/** 지연 후 AbortSignal을 고려한 sleep */
function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ChatError('aborted', '요청이 중단되었습니다.', 'claude', false));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new ChatError('aborted', '요청이 중단되었습니다.', 'claude', false));
      },
      { once: true },
    );
  });
}

/**
 * exponential backoff로 fn을 재시도하는 래퍼.
 * ChatError.retryable=true인 경우만 재시도하고 그 외 오류는 즉시 throw.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts?: RetryOptions,
): Promise<T> {
  const maxAttempts = opts?.maxAttempts ?? 3;
  const baseDelayMs = opts?.baseDelayMs ?? 250;
  const signal = opts?.signal;

  if (signal?.aborted) {
    throw new ChatError('aborted', '요청이 중단되었습니다.', 'claude', false);
  }

  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      // aborted는 즉시 throw
      if (err instanceof ChatError && err.code === 'aborted') {
        throw err;
      }

      // retryable=false 이거나 마지막 시도면 즉시 throw
      const isRetryable = err instanceof ChatError && err.retryable;
      const isLastAttempt = attempt === maxAttempts - 1;

      if (!isRetryable || isLastAttempt) {
        throw err;
      }

      // exponential backoff: 250 → 500 → 1000 ...
      const waitMs = baseDelayMs * Math.pow(2, attempt);
      await delay(waitMs, signal);
    }
  }

  throw lastError;
}
