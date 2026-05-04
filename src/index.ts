// LLM 채팅 UI 컴포넌트 라이브러리 공개 진입점
// 컴포넌트, 타입, 팩토리의 모든 public exports를 관리한다

export const VERSION = '0.0.1';

export { ClaudeChat } from './ClaudeChat';

export type { ClaudeChatProps, Theme, InputMode, UsageEvent } from './types';

export type { ChatMessage, ChatRole, ChatAttachment, AttachmentKind } from './lib/message';
export { createMessage } from './lib/message';

export type {
  LLMAdapter,
  ChatChunk,
  ChatUsage,
  ChatErrorCode,
  FinishReason,
  ProviderName,
  SendMessageParams,
} from './adapters/types';
export { ChatError } from './adapters/types';
