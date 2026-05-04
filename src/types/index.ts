import type { ChatMessage } from '@/lib/message';
import type { ProviderName, ChatError, ChatUsage } from '@/adapters/types';

/** UI 테마 모드 */
export type Theme = 'light' | 'dark' | 'system';

/** 입력창 배치 모드 */
export type InputMode = 'fixed' | 'inline';

/** 토큰 사용량 이벤트 */
export interface UsageEvent {
  /** 토큰을 소비한 공급자 */
  provider: ProviderName;
  /** 입출력 토큰 사용량 */
  usage: ChatUsage;
}

/** ClaudeChat 컴포넌트 Props */
export interface ClaudeChatProps {
  /**
   * 사용할 LLM 공급자.
   * @default 'claude'
   */
  provider?: ProviderName;
  /**
   * LLM API를 프록시하는 엔드포인트 URL (필수).
   * @example '/api/chat'
   */
  apiEndpoint: string;
  /**
   * 사용할 모델 ID.
   * @example 'claude-opus-4-7'
   */
  model?: string;
  /** 시스템 프롬프트 텍스트 */
  systemPrompt?: string;
  /** 최대 출력 토큰 수 */
  maxTokens?: number;
  /** 샘플링 온도 0~1 */
  temperature?: number;
  /**
   * UI 테마.
   * @default 'system'
   */
  theme?: Theme;
  /**
   * 입력창 배치 모드.
   * @default 'fixed'
   */
  inputMode?: InputMode;
  /** 초기 메시지 목록 */
  initialMessages?: ChatMessage[];
  /** 허용할 첨부 파일 MIME 타입 목록 */
  allowedAttachmentTypes?: string[];
  /** 오류 발생 시 콜백 */
  onError?: (err: ChatError) => void;
  /** 토큰 사용량 이벤트 콜백 */
  onUsage?: (e: UsageEvent) => void;
  /** 루트 엘리먼트 추가 CSS 클래스명 */
  className?: string;
}

export * from '@/lib/message';
export * from '@/adapters/types';
