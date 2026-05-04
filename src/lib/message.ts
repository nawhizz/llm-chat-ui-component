/** 메시지 발신자 역할 유형 */
export type ChatRole = 'user' | 'assistant' | 'system';

/** 첨부 파일 종류 */
export type AttachmentKind = 'image' | 'pdf' | 'text';

/** 채팅 첨부 파일 메타데이터 및 데이터 */
export interface ChatAttachment {
  /** 첨부 파일 고유 식별자 */
  id: string;
  /** 파일 종류 (이미지·PDF·텍스트) */
  kind: AttachmentKind;
  /** MIME 타입 (예: image/png) */
  mimeType: string;
  /** 원본 파일명 */
  filename: string;
  /** 파일 크기 (바이트) */
  size: number;
  /** 파일 본문 데이터 (Base64 문자열 또는 Blob) */
  data: string | Blob;
}

/** 단일 채팅 메시지 모델 */
export interface ChatMessage {
  /** 메시지 고유 식별자 (UUID) */
  id: string;
  /** 발신자 역할 */
  role: ChatRole;
  /** 메시지 본문 텍스트 */
  content: string;
  /** 첨부 파일 목록 (선택) */
  attachments?: ChatAttachment[];
  /** 메시지 생성 시각 (Unix ms) */
  timestamp: number;
}

/**
 * 새 ChatMessage 객체를 생성하는 헬퍼.
 * id는 crypto.randomUUID()로 자동 생성되며 SSR 환경에서도 안전하다.
 */
export function createMessage(
  role: ChatRole,
  content: string,
  attachments?: ChatAttachment[],
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    attachments,
    timestamp: Date.now(),
  };
}
