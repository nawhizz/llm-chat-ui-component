// claude.ts - Anthropic Claude API 어댑터
// /v1/messages 호환 서버 프록시 엔드포인트로 POST 요청 후 SSE를 ChatChunk로 정규화

import { ChatError } from '@/adapters/types';
import { parseSseStream } from '@/lib/sse';
import { toChatError } from '@/lib/error';
import type { LLMAdapter, SendMessageParams, ChatChunk } from '@/adapters/types';
import type { ChatAttachment } from '@/lib/message';

/** 첨부 파일을 Anthropic content block으로 변환 */
function attachmentToContentBlock(att: ChatAttachment): unknown {
  if (att.kind === 'image') {
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: att.mimeType,
        data: att.data,
      },
    };
  }
  if (att.kind === 'pdf') {
    return {
      type: 'document',
      source: {
        type: 'base64',
        media_type: att.mimeType,
        data: att.data,
      },
    };
  }
  // text
  return { type: 'text', text: att.data };
}

/** Claude(Anthropic) 어댑터 팩토리 */
export function createClaudeAdapter({ apiEndpoint }: { apiEndpoint: string }): LLMAdapter {
  return {
    name: 'claude',

    async *sendMessage(params: SendMessageParams): AsyncIterable<ChatChunk> {
      const { messages, model, systemPrompt, maxTokens, temperature, signal } = params;

      // Anthropic messages 형식으로 변환
      const anthropicMessages = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: [
            ...(m.attachments?.map(attachmentToContentBlock) ?? []),
            { type: 'text', text: m.content },
          ],
        }));

      const payload: Record<string, unknown> = {
        model: model ?? 'claude-opus-4-7',
        messages: anthropicMessages,
        max_tokens: maxTokens ?? 4096,
        stream: true,
      };
      if (systemPrompt) payload.system = systemPrompt;
      if (temperature !== undefined) payload.temperature = temperature;

      let response: Response;
      try {
        response = await fetch(apiEndpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          signal,
        });
      } catch (err) {
        throw toChatError(err, 'claude');
      }

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const body = await response.json();
          errorMessage = body?.error?.message ?? errorMessage;
        } catch {
          // JSON 파싱 실패 시 기본 메시지 사용
        }
        throw toChatError(errorMessage, 'claude', response.status);
      }

      // SSE 스트림 파싱
      for await (const sseEvent of parseSseStream(response, signal)) {
        const { event, data } = sseEvent;

        if (event === 'error') {
          let errMsg = 'Anthropic API 오류';
          try {
            errMsg = JSON.parse(data)?.error?.message ?? errMsg;
          } catch {
            // 파싱 실패 시 기본값 유지
          }
          throw new ChatError('unknown', errMsg, 'claude', false);
        }

        if (event === 'content_block_delta') {
          try {
            const parsed = JSON.parse(data);
            if (parsed?.delta?.type === 'text_delta') {
              yield { type: 'text', delta: parsed.delta.text };
            }
          } catch {
            // 파싱 실패 시 무시
          }
          continue;
        }

        if (event === 'message_delta') {
          try {
            const parsed = JSON.parse(data);
            if (parsed?.usage) {
              yield {
                type: 'usage',
                usage: {
                  inputTokens: parsed.usage.input_tokens ?? 0,
                  outputTokens: parsed.usage.output_tokens ?? 0,
                },
              };
            }
          } catch {
            // 파싱 실패 시 무시
          }
          continue;
        }

        if (event === 'message_stop') {
          yield { type: 'finish', reason: 'stop' };
          return;
        }
      }
    },
  };
}
