import { describe, it, expect, vi } from 'vitest';
import { withRetry } from './retry';
import { ChatError } from '@/adapters/types';

describe('withRetry', () => {
  it('(1) 첫 번째 시도에서 성공', async () => {
    const fn = vi.fn().mockResolvedValue('success');
    const result = await withRetry(fn);
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('(2) 재시도 후 성공 (1회 실패 후 성공)', async () => {
    const retryableError = new ChatError('rate_limit', '요청 한도 초과', 'claude', true, 429);
    const fn = vi.fn()
      .mockRejectedValueOnce(retryableError)
      .mockResolvedValue('success after retry');

    const result = await withRetry(fn, { baseDelayMs: 0 });
    expect(result).toBe('success after retry');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('(3) maxAttempts 초과 시 마지막 에러 throw', async () => {
    const retryableError = new ChatError('server', '서버 오류', 'claude', true, 500);
    const fn = vi.fn().mockRejectedValue(retryableError);

    await expect(withRetry(fn, { maxAttempts: 3, baseDelayMs: 0 })).rejects.toBe(retryableError);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('(4) signal.aborted 시 즉시 ChatError(aborted) throw', async () => {
    const controller = new AbortController();
    controller.abort();

    const fn = vi.fn().mockResolvedValue('should not reach');
    await expect(
      withRetry(fn, { signal: controller.signal }),
    ).rejects.toMatchObject({ code: 'aborted' });

    // fn은 호출되지 않아야 함
    expect(fn).not.toHaveBeenCalled();
  });

  it('retryable=false 에러는 즉시 throw (재시도 없음)', async () => {
    const nonRetryableError = new ChatError('auth', 'API 키 인증 실패', 'claude', false, 401);
    const fn = vi.fn().mockRejectedValue(nonRetryableError);

    await expect(withRetry(fn, { baseDelayMs: 0 })).rejects.toBe(nonRetryableError);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
