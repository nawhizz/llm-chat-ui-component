'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import type { ClaudeChatProps } from '@/types';
import type { ChatMessage } from '@/lib/message';
import { createMessage } from '@/lib/message';
import { MessageList } from '@/components/MessageList';
import { ChatInput } from '@/components/ChatInput';
import { useTheme } from '@/hooks/useTheme';
import { useAutoScroll } from '@/hooks/useAutoScroll';
import { createMockAdapter } from '@/adapters/mock';
import { ChatError } from '@/adapters/types';
import styles from '@/styles/chat.module.css';

/** 맨 아래로 이동 플로팅 버튼 */
function ScrollToBottomButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.scrollToBottomButton}
      onClick={onClick}
      aria-label="맨 아래로 이동"
    >
      ↓
    </button>
  );
}

/** LLM 채팅 UI 라이브러리의 최상위 컴포넌트 */
export function ClaudeChat({
  apiEndpoint,
  theme = 'system',
  inputMode = 'fixed',
  initialMessages,
  model,
  className,
  onError,
}: ClaudeChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages ?? []);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { resolvedTheme } = useTheme(theme);

  const lastContent = messages.at(-1)?.content.length ?? 0;
  const { isPinned, scrollToBottom } = useAutoScroll(scrollRef, [messages.length, lastContent]);

  // TODO(Phase 3): apiEndpoint 값에 따라 createAdapter(provider, { apiEndpoint })로 교체
  const adapter = useMemo(() => {
    void apiEndpoint;
    return createMockAdapter();
  }, [apiEndpoint]);

  const handleSend = useCallback(
    async (text: string) => {
      // 진행 중인 스트림 취소
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userMsg = createMessage('user', text);
      const assistantMsg = createMessage('assistant', '');

      // user + assistant placeholder 추가
      setMessages((prev) => [...prev, userMsg, assistantMsg]);

      try {
        const nextMessages = [...messages, userMsg, assistantMsg];

        for await (const chunk of adapter.sendMessage({
          messages: nextMessages,
          model: model ?? 'mock',
          signal: controller.signal,
        })) {
          if (chunk.type === 'text') {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last && last.role === 'assistant') {
                updated[updated.length - 1] = {
                  ...last,
                  content: last.content + chunk.delta,
                };
              }
              return updated;
            });
          }
        }
      } catch (err) {
        if (err instanceof ChatError) {
          if (err.code === 'aborted') return;
          onError?.(err);
        }
      }
    },
    [adapter, messages, model, onError],
  );

  return (
    <div
      className={`${styles.container}${className ? ` ${className}` : ''}`}
      data-theme={resolvedTheme}
    >
      <MessageList messages={messages} scrollRef={scrollRef} />
      {!isPinned && <ScrollToBottomButton onClick={scrollToBottom} />}
      <ChatInput onSend={handleSend} mode={inputMode} />
    </div>
  );
}
