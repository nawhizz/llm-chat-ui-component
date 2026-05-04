import type { ChatMessage } from '@/lib/message';
import styles from '@/styles/chat.module.css';

interface UserMessageProps {
  message: ChatMessage;
}

/** 사용자 메시지 버블 — 우측 정렬, 최대 75% 너비 박스 */
export function UserMessage({ message }: UserMessageProps) {
  if (message.role !== 'user') return null;
  return <div className={styles.userMessage}>{message.content}</div>;
}
