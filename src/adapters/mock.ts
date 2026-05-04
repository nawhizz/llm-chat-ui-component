// mock.ts - 개발/테스트용 Mock LLM 어댑터
// 실제 API 호출 없이 스트리밍 응답을 시뮬레이션한다

import { ChatError } from '@/adapters/types';
import type { LLMAdapter, SendMessageParams, ChatChunk } from '@/adapters/types';

/** AbortSignal을 고려한 sleep 헬퍼 — abort 시 즉시 resolve하여 루프에서 signal 검사를 맡긴다 */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    }, { once: true });
  });
}

/** Mock LLM 어댑터 팩토리 */
export function createMockAdapter(): LLMAdapter {
  return {
    name: 'claude',

    async *sendMessage(params: SendMessageParams): AsyncIterable<ChatChunk> {
      const { messages, signal } = params;

      // 마지막 user 메시지 content 추출
      const lastUser = [...messages].reverse().find((m) => m.role === 'user');
      const input = lastUser?.content ?? '';
      const responseText = `안녕하세요! 입력하신 "${input}"에 대한 모의 응답입니다. 이것은 실제 LLM API 없이 동작하는 Mock 어댑터의 응답입니다.`;

      // 어절(공백) 단위로 분할
      const words = responseText.split(' ');
      let outputTokens = 0;

      for (const word of words) {
        if (signal?.aborted) {
          throw new ChatError('aborted', '사용자에 의해 중단되었습니다.', 'claude', false);
        }
        await sleep(250, signal);
        // sleep 후 다시 확인 (abort로 인해 sleep이 일찍 깨어난 경우)
        if (signal?.aborted) {
          throw new ChatError('aborted', '사용자에 의해 중단되었습니다.', 'claude', false);
        }
        yield { type: 'text', delta: word + ' ' };
        outputTokens++;
      }

      // 대략적인 토큰 수 산정
      const inputTokens = Math.ceil(input.length / 4);

      yield { type: 'usage', usage: { inputTokens, outputTokens } };
      yield { type: 'finish', reason: 'stop' };
    },
  };
}
