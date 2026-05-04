import type { RefObject } from 'react';
import type { ChatMessage } from '@/lib/message';
import styles from '@/styles/chat.module.css';
import { UserMessage } from './UserMessage';
import { AssistantMessage } from './AssistantMessage';

interface MessageListProps {
  messages: ChatMessage[];
  scrollRef?: RefObject<HTMLDivElement>;
}

/** 메시지 목록 — role에 따라 UserMessage/AssistantMessage로 분기, system 메시지는 표시 안 함 */
export function MessageList({ messages, scrollRef }: MessageListProps) {
  return (
    <div ref={scrollRef} className={styles.messageList}>
      {messages
        .filter((m) => m.role !== 'system')
        .map((m) =>
          m.role === 'user' ? (
            <UserMessage key={m.id} message={m} />
          ) : (
            <AssistantMessage key={m.id} message={m} />
          ),
        )}
    </div>
  );
}
