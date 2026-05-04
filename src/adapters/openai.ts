// openai.ts - OpenAI ChatGPT API 어댑터
// /v1/chat/completions 호환 서버 프록시 엔드포인트로 POST 요청 후 SSE를 ChatChunk로 정규화

import { parseSseStream } from '@/lib/sse';
import { toChatError } from '@/lib/error';
import type { LLMAdapter, SendMessageParams, ChatChunk } from '@/adapters/types';
import type { ChatMessage, ChatAttachment } from '@/lib/message';

/** 첨부 파일을 OpenAI content part로 변환 */
function attachmentToContentPart(att: ChatAttachment): unknown {
  if (att.kind === 'image') {
    return {
      type: 'image_url',
      image_url: { url: `data:${att.mimeType};base64,${att.data}` },
    };
  }
  // pdf: fallback — 호출 전 console.warn 처리됨
  return { type: 'text', text: `[${att.kind.toUpperCase()} 첨부: ${att.filename}]` };
}

/** ChatMessage를 OpenAI message 형식으로 변환 */
function toOpenAIMessage(msg: ChatMessage): unknown {
  const hasPdfAttachment = msg.attachments?.some((a) => a.kind === 'pdf');
  if (hasPdfAttachment) {
    // PDF fallback: 파일명을 텍스트로 prepend + console.warn
    const pdfNames = msg.attachments!
      .filter((a) => a.kind === 'pdf')
      .map((a) => a.filename)
      .join(', ');
    console.warn(`[OpenAI 어댑터] PDF 첨부(${pdfNames})는 직접 지원되지 않습니다. 텍스트 fallback으로 처리합니다.`);
  }

  const hasImageAttachment = msg.attachments?.some((a) => a.kind === 'image');

  if (hasImageAttachment || hasPdfAttachment) {
    // content를 array로 변환
    const parts: unknown[] = [];
    if (msg.content) parts.push({ type: 'text', text: msg.content });
    for (const att of msg.attachments ?? []) {
      parts.push(attachmentToContentPart(att));
    }
    return { role: msg.role, content: parts };
  }

  return { role: msg.role, content: msg.content };
}

/** OpenAI(ChatGPT) 어댑터 팩토리 */
export function createOpenAIAdapter({ apiEndpoint }: { apiEndpoint: string }): LLMAdapter {
  return {
    name: 'openai',

    async *sendMessage(params: SendMessageParams): AsyncIterable<ChatChunk> {
      const { messages, model, systemPrompt, maxTokens, temperature, signal } = params;

      // system 프롬프트를 첫 번째 메시지로 prepend
      const openaiMessages: unknown[] = [];
      if (systemPrompt) {
        openaiMessages.push({ role: 'system', content: systemPrompt });
      }
      // system role 메시지는 이미 위에서 처리했으므로 필터링
      for (const msg of messages.filter((m) => m.role !== 'system')) {
        openaiMessages.push(toOpenAIMessage(msg));
      }

      const payload: Record<string, unknown> = {
        model: model ?? 'gpt-4o',
        messages: openaiMessages,
        stream: true,
        stream_options: { include_usage: true },
      };
      if (maxTokens !== undefined) payload.max_tokens = maxTokens;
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
        throw toChatError(err, 'openai');
      }

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const body = await response.json();
          errorMessage = body?.error?.message ?? errorMessage;
        } catch {
          // JSON 파싱 실패 시 기본 메시지 사용
        }
        throw toChatError(errorMessage, 'openai', response.status);
      }

      // SSE 스트림 파싱
      for await (const sseEvent of parseSseStream(response, signal)) {
        const { data } = sseEvent;

        // [DONE] 마커 → finish 후 종료
        if (data === '[DONE]') {
          yield { type: 'finish', reason: 'stop' };
          return;
        }

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(data);
        } catch {
          continue;
        }

        // usage 청크 (stream_options.include_usage 응답)
        const usage = parsed.usage as Record<string, number> | undefined;
        if (usage && typeof usage.prompt_tokens === 'number') {
          yield {
            type: 'usage',
            usage: {
              inputTokens: usage.prompt_tokens,
              outputTokens: usage.completion_tokens ?? 0,
            },
          };
          continue;
        }

        const choices = parsed.choices as Array<Record<string, unknown>> | undefined;
        if (!choices?.length) continue;

        const delta = choices[0].delta as Record<string, unknown> | undefined;
        const finishReason = choices[0].finish_reason as string | null | undefined;

        // delta.content → text chunk
        if (delta?.content) {
          yield { type: 'text', delta: delta.content as string };
        }

        // finish_reason 존재 시 finish chunk (stop/length)
        if (finishReason === 'stop') {
          yield { type: 'finish', reason: 'stop' };
        } else if (finishReason === 'length') {
          yield { type: 'finish', reason: 'length' };
        }
      }
    },
  };
}
