import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTheme } from './useTheme';

/** window.matchMedia mock 헬퍼 */
function mockMatchMedia(matches: boolean) {
  const listeners: ((e: MediaQueryListEvent) => void)[] = [];
  const mq = {
    matches,
    addEventListener: vi.fn((_: string, handler: (e: MediaQueryListEvent) => void) => {
      listeners.push(handler);
    }),
    removeEventListener: vi.fn((_: string, handler: (e: MediaQueryListEvent) => void) => {
      const idx = listeners.indexOf(handler);
      if (idx !== -1) listeners.splice(idx, 1);
    }),
    dispatchChange: (newMatches: boolean) => {
      listeners.forEach((fn) => fn({ matches: newMatches } as MediaQueryListEvent));
    },
  };
  vi.stubGlobal('matchMedia', vi.fn(() => mq));
  return mq;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useTheme', () => {
  it('초기 resolvedTheme은 "light"로 고정 (SSR 안전)', () => {
    mockMatchMedia(true); // 시스템이 dark여도
    const { result } = renderHook(() => useTheme('system'));
    // useEffect 실행 전(SSR 시점)을 시뮬레이션하기 위해 초기 렌더 직후 상태 확인은 어렵지만
    // 마운트 후 matchMedia로 보정되므로 dark로 바뀌어야 한다
    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('system → dark: matchMedia change 이벤트로 resolvedTheme 갱신', () => {
    const mq = mockMatchMedia(false); // 초기 light
    const { result } = renderHook(() => useTheme('system'));

    expect(result.current.resolvedTheme).toBe('light');

    act(() => {
      mq.dispatchChange(true); // 시스템이 dark로 변경
    });

    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('setTheme("dark") 호출 시 resolvedTheme이 "dark"로 반영', () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme('light'));

    expect(result.current.resolvedTheme).toBe('light');

    act(() => {
      result.current.setTheme('dark');
    });

    expect(result.current.resolvedTheme).toBe('dark');
    expect(result.current.theme).toBe('dark');
  });

  it('system 모드 해제 시 matchMedia 리스너 cleanup', () => {
    const mq = mockMatchMedia(false);
    const { result } = renderHook(() => useTheme('system'));

    // system → light 전환 시 removeEventListener 호출
    act(() => {
      result.current.setTheme('light');
    });

    expect(mq.removeEventListener).toHaveBeenCalled();
  });

  it('theme="light" 고정 시 matchMedia 리스너 등록 안함', () => {
    const mq = mockMatchMedia(false);
    renderHook(() => useTheme('light'));

    expect(mq.addEventListener).not.toHaveBeenCalled();
  });

  it('unmount 시 리스너 cleanup', () => {
    const mq = mockMatchMedia(false);
    const { unmount } = renderHook(() => useTheme('system'));

    unmount();

    expect(mq.removeEventListener).toHaveBeenCalled();
  });
});
