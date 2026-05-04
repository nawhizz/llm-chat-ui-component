import type { ChatMessage } from '@/lib/message';
import { Markdown } from '@/lib/markdown';
import styles from '@/styles/chat.module.css';

interface AssistantMessageProps {
  message: ChatMessage;
}

/** AI 응답 메시지 — 좌측 정렬, 마크다운 렌더링 */
export function AssistantMessage({ message }: AssistantMessageProps) {
  if (message.role !== 'assistant') return null;
  return (
    <div className={styles.assistantMessage}>
      <Markdown content={message.content} />
    </div>
  );
}
