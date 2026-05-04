// gemini.ts - Google Gemini API 어댑터
// :streamGenerateContent 호환 서버 프록시 엔드포인트로 POST 요청 후
// newline-delimited JSON 스트림을 ChatChunk로 정규화한다

import { ChatError } from '@/adapters/types';
import { toChatError } from '@/lib/error';
import type { LLMAdapter, SendMessageParams, ChatChunk, FinishReason } from '@/adapters/types';
import type { ChatMessage, ChatAttachment } from '@/lib/message';

/** 첨부 파일을 Gemini parts 형식으로 변환 */
function attachmentToPart(att: ChatAttachment): unknown {
  if (att.kind === 'image' || att.kind === 'pdf') {
    return {
      inline_data: {
        mime_type: att.mimeType,
        data: att.data,
      },
    };
  }
  // text
  return { text: String(att.data) };
}

/** ChatMessage[]를 Gemini contents 형식으로 변환 */
function toGeminiContents(messages: ChatMessage[]): unknown[] {
  return messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [
        ...(m.attachments?.map(attachmentToPart) ?? []),
        { text: m.content },
      ],
    }));
}

/** Gemini finishReason → FinishReason 매핑 */
function mapFinishReason(reason: string): FinishReason {
  if (reason === 'STOP') return 'stop';
  if (reason === 'MAX_TOKENS') return 'length';
  return 'error';
}

/**
 * response.body를 읽어 newline-delimited JSON 객체를 yield하는 async generator.
 * 서버 프록시가 Gemini JSON array streaming을 줄 단위 JSON으로 변환해 전달한다고 가정.
 */
async function* parseJsonStream(
  response: Response,
  signal?: AbortSignal,
): AsyncIterable<Record<string, unknown>> {
  if (!response.body) return;

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');

  const onAbort = () => { void reader.cancel(); };
  signal?.addEventListener('abort', onAbort, { once: true });

  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel();
        return;
      }

      const { done, value } = await reader.read();

      if (done) {
        // 남은 버퍼 처리
        for (const line of buffer.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === '[' || trimmed === ']' || trimmed === ',') continue;
          // 맨 앞 쉼표 제거
          const jsonStr = trimmed.startsWith(',') ? trimmed.slice(1) : trimmed;
          try {
            yield JSON.parse(jsonStr);
          } catch {
            // 파싱 실패 무시
          }
        }
        break;
      }

      buffer += decoder.decode(value);
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === '[' || trimmed === ']' || trimmed === ',') continue;
        const jsonStr = trimmed.startsWith(',') ? trimmed.slice(1) : trimmed;
        try {
          yield JSON.parse(jsonStr);
        } catch {
          // 불완전 청크는 다음 라인에서 처리
        }
      }
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
}

/** Gemini(Google) 어댑터 팩토리 */
export function createGeminiAdapter({ apiEndpoint }: { apiEndpoint: string }): LLMAdapter {
  return {
    name: 'gemini',

    async *sendMessage(params: SendMessageParams): AsyncIterable<ChatChunk> {
      const { messages, model, systemPrompt, maxTokens, temperature, signal } = params;

      const payload: Record<string, unknown> = {
        contents: toGeminiContents(messages),
      };
      if (systemPrompt) {
        payload.systemInstruction = { parts: [{ text: systemPrompt }] };
      }
      const generationConfig: Record<string, unknown> = {};
      if (maxTokens !== undefined) generationConfig.maxOutputTokens = maxTokens;
      if (temperature !== undefined) generationConfig.temperature = temperature;
      if (Object.keys(generationConfig).length > 0) {
        payload.generationConfig = generationConfig;
      }

      // model은 URL 파라미터로 넘기거나 body에 포함 — 서버 프록시 방식에 따라 body에 포함
      payload.model = model ?? 'gemini-2.0-flash';

      let response: Response;
      try {
        response = await fetch(apiEndpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          signal,
        });
      } catch (err) {
        throw toChatError(err, 'gemini');
      }

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const body = await response.json();
          errorMessage = body?.error?.message ?? errorMessage;
        } catch {
          // JSON 파싱 실패 시 기본 메시지 사용
        }
        throw toChatError(errorMessage, 'gemini', response.status);
      }

      // JSON 스트림 파싱
      for await (const chunk of parseJsonStream(response, signal)) {
        const candidates = chunk.candidates as Array<Record<string, unknown>> | undefined;

        if (candidates?.length) {
          const candidate = candidates[0];
          const content = candidate.content as Record<string, unknown> | undefined;
          const parts = content?.parts as Array<Record<string, unknown>> | undefined;

          // text 청크 yield (usage보다 먼저)
          if (parts?.length && typeof parts[0].text === 'string') {
            yield { type: 'text', delta: parts[0].text };
          }

          // finishReason 처리
          const finishReason = candidate.finishReason as string | undefined;
          if (finishReason) {
            if (finishReason === 'SAFETY') {
              throw new ChatError('safety', 'Gemini 안전 정책에 의해 차단되었습니다.', 'gemini', false);
            }
            // usage는 finish 이전에 yield
            const usage = chunk.usageMetadata as Record<string, number> | undefined;
            if (usage && typeof usage.promptTokenCount === 'number') {
              yield {
                type: 'usage',
                usage: {
                  inputTokens: usage.promptTokenCount,
                  outputTokens: usage.candidatesTokenCount ?? 0,
                },
              };
            }
            yield { type: 'finish', reason: mapFinishReason(finishReason) };
            continue;
          }
        }

        // finishReason 없는 청크의 usageMetadata (중간 usage 보고)
        const usage = chunk.usageMetadata as Record<string, number> | undefined;
        if (usage && typeof usage.promptTokenCount === 'number' && !candidates?.length) {
          yield {
            type: 'usage',
            usage: {
              inputTokens: usage.promptTokenCount,
              outputTokens: usage.candidatesTokenCount ?? 0,
            },
          };
        }
      }
    },
  };
}
