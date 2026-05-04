// useLLMStream - LLM SSE 스트리밍 응답을 처리하는 커스텀 훅
// AbortController로 스트리밍 중단을 지원하며 공급자별 이벤트를 정규화한다

import { useState, useRef, useCallback, useEffect, type Dispatch, type SetStateAction } from 'react';
import { createMessage } from '@/lib/message';
import { ChatError } from '@/adapters/types';
import type { LLMAdapter, ChatUsage } from '@/adapters/types';
import type { ChatMessage, ChatAttachment } from '@/lib/message';

interface UseLLMStreamOptions {
  adapter: LLMAdapter;
  model?: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  onError?: (e: ChatError) => void;
  onUsage?: (u: ChatUsage) => void;
}

interface UseLLMStreamResult {
  messages: ChatMessage[];
  setMessages: Dispatch<SetStateAction<ChatMessage[]>>;
  send: (text: string, attachments?: ChatAttachment[]) => Promise<void>;
  abort: () => void;
  isStreaming: boolean;
  error: ChatError | null;
}

/** LLM 스트리밍 응답을 처리하는 훅 */
export function useLLMStream(opts: UseLLMStreamOptions): UseLLMStreamResult {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);

  // 진행 중인 AbortController를 ref로 관리
  const controllerRef = useRef<AbortController | null>(null);

  // onError/onUsage 콜백을 ref로 보관 (stale closure 방지를 위한 단순 ref 패턴)
  const onErrorRef = useRef(opts.onError);
  const onUsageRef = useRef(opts.onUsage);
  onErrorRef.current = opts.onError;
  onUsageRef.current = opts.onUsage;

  // 현재 adapter를 ref로 보관 (send 콜백이 stale 상태에서도 최신 adapter 참조)
  const adapterRef = useRef(opts.adapter);
  adapterRef.current = opts.adapter;

  // adapter 교체 시 진행 중 스트림을 abort
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, [opts.adapter]);

  const abort = useCallback(() => {
    controllerRef.current?.abort();
    setIsStreaming(false);
  }, []);

  const send = useCallback(
    async (text: string, attachments?: ChatAttachment[]) => {
      // 이전 스트림 중단
      controllerRef.current?.abort();

      const controller = new AbortController();
      controllerRef.current = controller;

      const userMessage = createMessage('user', text, attachments);
      const assistantId = crypto.randomUUID();
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      };

      let sendMessages: ChatMessage[] = [];
      setMessages((prev) => {
        sendMessages = [...prev, userMessage];
        return [...prev, userMessage, assistantPlaceholder];
      });
      setIsStreaming(true);
      setError(null);

      // React setState는 비동기이므로 sendMessages를 직접 구성
      // (위에서 이미 sendMessages를 캡처했으나 비동기 flush 전일 수 있어 다음 tick에서 사용)
      await Promise.resolve();

      try {
        for await (const chunk of adapterRef.current.sendMessage({
          messages: sendMessages,
          model: opts.model ?? 'claude-opus-4-7',
          systemPrompt: opts.systemPrompt,
          maxTokens: opts.maxTokens,
          temperature: opts.temperature,
          signal: controller.signal,
        })) {
          if (controller.signal.aborted) break;

          if (chunk.type === 'text') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + chunk.delta } : m,
              ),
            );
          } else if (chunk.type === 'usage') {
            onUsageRef.current?.(chunk.usage);
          } else if (chunk.type === 'finish') {
            setIsStreaming(false);
          }
        }
      } catch (err) {
        if (err instanceof ChatError) {
          if (err.code !== 'aborted') {
            setError(err);
            onErrorRef.current?.(err);
          }
        } else if (err instanceof Error && err.name === 'AbortError') {
          // 정상 abort — 에러 설정 안 함
        } else {
          const chatErr = new ChatError(
            'unknown',
            err instanceof Error ? err.message : '알 수 없는 오류',
            adapterRef.current.name,
            false,
          );
          setError(chatErr);
          onErrorRef.current?.(chatErr);
        }
        setIsStreaming(false);
      }
    },
    [opts.model, opts.systemPrompt, opts.maxTokens, opts.temperature],
  );

  return { messages, setMessages, send, abort, isStreaming, error };
}
