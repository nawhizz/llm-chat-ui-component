import { describe, it, expect } from 'vitest';
import { toChatError, getErrorMessage } from './error';
import { ChatError } from '@/adapters/types';

describe('toChatError', () => {
  it('401 상태코드 → auth(retryable:false)', () => {
    const err = toChatError('인증 실패', 'claude', 401);
    expect(err).toBeInstanceOf(ChatError);
    expect(err.code).toBe('auth');
    expect(err.retryable).toBe(false);
    expect(err.provider).toBe('claude');
    expect(err.status).toBe(401);
  });

  it('403 상태코드 → auth(retryable:false)', () => {
    const err = toChatError('권한 없음', 'openai', 403);
    expect(err.code).toBe('auth');
    expect(err.retryable).toBe(false);
  });

  it('429 상태코드 → rate_limit(retryable:true)', () => {
    const err = toChatError('요청 한도 초과', 'openai', 429);
    expect(err.code).toBe('rate_limit');
    expect(err.retryable).toBe(true);
  });

  it('500 상태코드 → server(retryable:true)', () => {
    const err = toChatError('서버 오류', 'gemini', 500);
    expect(err.code).toBe('server');
    expect(err.retryable).toBe(true);
  });

  it('TypeError → network(retryable:true)', () => {
    const err = toChatError(new TypeError('Failed to fetch'), 'claude');
    expect(err.code).toBe('network');
    expect(err.retryable).toBe(true);
  });

  it('AbortError → aborted(retryable:false)', () => {
    const abortError = new Error('The user aborted a request.');
    abortError.name = 'AbortError';
    const err = toChatError(abortError, 'claude');
    expect(err.code).toBe('aborted');
    expect(err.retryable).toBe(false);
  });

  it('문자열 입력 처리', () => {
    const err = toChatError('알 수 없는 오류', 'claude');
    expect(err).toBeInstanceOf(ChatError);
    expect(err.code).toBe('unknown');
    expect(err.message).toBe('알 수 없는 오류');
  });

  it('ChatError는 그대로 반환', () => {
    const original = new ChatError('safety', '안전 차단', 'gemini', false);
    const err = toChatError(original, 'gemini');
    expect(err).toBe(original);
  });
});

describe('getErrorMessage', () => {
  it('한국어 메시지 반환 (기본)', () => {
    const err = new ChatError('auth', '원본 메시지', 'claude', false);
    expect(getErrorMessage(err)).toBe('API 키 인증 실패');
  });

  it('영어 메시지 반환', () => {
    const err = new ChatError('rate_limit', '원본', 'claude', true);
    expect(getErrorMessage(err, 'en')).toBe('Rate limit exceeded, please retry later');
  });

  it('모든 오류 코드 한국어 메시지 존재', () => {
    const codes = ['auth', 'rate_limit', 'server', 'network', 'safety', 'aborted', 'unknown'] as const;
    for (const code of codes) {
      const err = new ChatError(code, '', 'claude', false);
      expect(getErrorMessage(err)).toBeTruthy();
    }
  });
});
