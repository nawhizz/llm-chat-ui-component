// error.ts - HTTP 상태/네트워크 오류를 ChatError로 매핑하는 유틸
// 어댑터들이 일관된 오류 변환에 사용한다

import { ChatError } from '@/adapters/types';
import type { ProviderName, ChatErrorCode } from '@/adapters/types';

/** HTTP 상태 코드 및 오류 객체를 ChatError로 변환 */
export function toChatError(
  input: unknown,
  provider: ProviderName,
  status?: number,
): ChatError {
  // AbortError 처리
  if (input instanceof Error && input.name === 'AbortError') {
    return new ChatError('aborted', '요청이 중단되었습니다.', provider, false);
  }

  // TypeError → 네트워크 오류 (fetch 실패)
  if (input instanceof TypeError) {
    return new ChatError('network', '네트워크 연결 실패', provider, true);
  }

  // status 코드 기반 매핑
  if (status !== undefined) {
    const message =
      input instanceof Error
        ? input.message
        : typeof input === 'string'
          ? input
          : `HTTP ${status}`;

    if (status === 401 || status === 403) {
      return new ChatError('auth', message, provider, false, status);
    }
    if (status === 429) {
      return new ChatError('rate_limit', message, provider, true, status);
    }
    if (status >= 500) {
      return new ChatError('server', message, provider, true, status);
    }
    return new ChatError('unknown', message, provider, false, status);
  }

  // 이미 ChatError인 경우 그대로 반환
  if (input instanceof ChatError) {
    return input;
  }

  // 일반 Error
  if (input instanceof Error) {
    return new ChatError('unknown', input.message, provider, false);
  }

  // 문자열
  if (typeof input === 'string') {
    return new ChatError('unknown', input, provider, false);
  }

  return new ChatError('unknown', '알 수 없는 오류', provider, false);
}

/** 오류 코드별 한국어/영어 메시지 테이블 */
const ERROR_MESSAGES: Record<ChatErrorCode, { ko: string; en: string }> = {
  auth: {
    ko: 'API 키 인증 실패',
    en: 'API key authentication failed',
  },
  rate_limit: {
    ko: '요청량 초과, 잠시 후 재시도',
    en: 'Rate limit exceeded, please retry later',
  },
  server: {
    ko: '서버 일시 오류',
    en: 'Server error, please try again',
  },
  network: {
    ko: '네트워크 연결 실패',
    en: 'Network connection failed',
  },
  safety: {
    ko: '안전 정책에 의해 차단',
    en: 'Blocked by safety policy',
  },
  aborted: {
    ko: '사용자에 의해 중단',
    en: 'Aborted by user',
  },
  unknown: {
    ko: '알 수 없는 오류',
    en: 'Unknown error',
  },
};

/** ChatError에 대한 사용자 친화적 메시지 반환 */
export function getErrorMessage(error: ChatError, locale: 'ko' | 'en' = 'ko'): string {
  return ERROR_MESSAGES[error.code]?.[locale] ?? error.message;
}
