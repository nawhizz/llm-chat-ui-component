import '@testing-library/jest-dom';
import { vi } from 'vitest';

// jsdom은 navigator.clipboard가 없으므로 전역 mock 제공
if (!navigator.clipboard) {
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: vi.fn().mockResolvedValue(undefined),
      readText: vi.fn().mockResolvedValue(''),
    },
    configurable: true,
    writable: true,
  });
}
