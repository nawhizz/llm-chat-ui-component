import type { ChatMessage } from '@/lib/message';

/** 지원하는 LLM 공급자 이름 */
export type ProviderName = 'claude' | 'openai' | 'gemini';

/** 오류 분류 코드 */
export type ChatErrorCode =
  | 'auth'
  | 'rate_limit'
  | 'network'
  | 'server'
  | 'safety'
  | 'aborted'
  | 'unknown';

/** 스트림 종료 이유 */
export type FinishReason = 'stop' | 'length' | 'error' | 'aborted';

/** 입출력 토큰 사용량 */
export interface ChatUsage {
  /** 입력 토큰 수 */
  inputTokens: number;
  /** 출력 토큰 수 */
  outputTokens: number;
}

/**
 * 스트리밍 청크 discriminated union.
 * type 필드로 switch 문 exhaustive 체크 가능.
 */
export type ChatChunk =
  | { type: 'text'; delta: string }
  | { type: 'usage'; usage: ChatUsage }
  | { type: 'finish'; reason: FinishReason };

/**
 * LLM 공급자별 런타임 오류를 나타내는 클래스.
 * instanceof ChatError 체크로 오류 종류 판별 가능.
 */
export class ChatError extends Error {
  constructor(
    /** 오류 분류 코드 */
    public code: ChatErrorCode,
    message: string,
    /** 오류를 발생시킨 LLM 공급자 */
    public provider: ProviderName,
    /** 재시도 가능 여부 */
    public retryable: boolean,
    /** HTTP 상태 코드 (선택) */
    public status?: number,
  ) {
    super(message);
    this.name = 'ChatError';
  }
}

/** sendMessage 호출 파라미터 */
export interface SendMessageParams {
  /** 대화 메시지 목록 */
  messages: ChatMessage[];
  /** 사용할 모델 ID (예: claude-opus-4-7) */
  model: string;
  /** 시스템 프롬프트 (선택) */
  systemPrompt?: string;
  /** 최대 출력 토큰 수 (선택) */
  maxTokens?: number;
  /** 샘플링 온도 0~1 (선택) */
  temperature?: number;
  /** 스트림 중단 신호 (선택) */
  signal?: AbortSignal;
}

/** LLM 공급자 어댑터 공통 인터페이스 */
export interface LLMAdapter {
  /** 공급자 이름 */
  readonly name: ProviderName;
  /** 메시지를 전송하고 청크 스트림을 반환한다 */
  sendMessage(params: SendMessageParams): AsyncIterable<ChatChunk>;
}
