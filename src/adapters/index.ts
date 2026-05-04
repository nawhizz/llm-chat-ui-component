// adapters/index.ts - LLM 어댑터 팩토리 진입점
// provider 이름으로 적절한 어댑터 인스턴스를 반환한다

import { createClaudeAdapter } from '@/adapters/claude';
import { createOpenAIAdapter } from '@/adapters/openai';
import { createGeminiAdapter } from '@/adapters/gemini';
import type { LLMAdapter, ProviderName } from '@/adapters/types';

/** 공급자 이름과 옵션으로 LLMAdapter 인스턴스를 반환하는 팩토리 */
export function createAdapter(
  provider: ProviderName,
  options: { apiEndpoint: string },
): LLMAdapter {
  switch (provider) {
    case 'claude':
      return createClaudeAdapter(options);
    case 'openai':
      return createOpenAIAdapter(options);
    case 'gemini':
      return createGeminiAdapter(options);
  }
}

export { createClaudeAdapter } from '@/adapters/claude';
export { createOpenAIAdapter } from '@/adapters/openai';
export { createGeminiAdapter } from '@/adapters/gemini';
export { createMockAdapter } from '@/adapters/mock';
