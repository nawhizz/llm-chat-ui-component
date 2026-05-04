import { renderHook, act } from '@testing-library/react';
import { useRef } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAutoScroll } from './useAutoScroll';

function makeScrollElement(scrollHeight = 500, clientHeight = 200, scrollTop = 300) {
  const el = document.createElement('div');
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: scrollHeight });
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: clientHeight });
  el.scrollTop = scrollTop;
  // jsdom은 scrollTo를 구현하지 않으므로 mock으로 추가
  el.scrollTo = vi.fn();
  return el;
}

describe('useAutoScroll', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('초기 상태에서 isPinned=true', () => {
    const { result } = renderHook(() => {
      const ref = useRef<HTMLDivElement>(null);
      return useAutoScroll(ref, []);
    });
    expect(result.current.isPinned).toBe(true);
  });

  it('하단에서 멀리 스크롤하면 isPinned=false', () => {
    const el = makeScrollElement(500, 200, 0); // 거리 = 500 - (0 + 200) = 300 > 64
    const { result } = renderHook(() => {
      const ref = useRef<HTMLElement | null>(null);
      (ref as React.MutableRefObject<HTMLElement | null>).current = el;
      return useAutoScroll(ref, []);
    });

    act(() => {
      el.dispatchEvent(new Event('scroll'));
    });

    expect(result.current.isPinned).toBe(false);
  });

  it('하단 64px 이내면 isPinned=true로 복귀', () => {
    const el = makeScrollElement(500, 200, 0);
    const { result } = renderHook(() => {
      const ref = useRef<HTMLElement | null>(null);
      (ref as React.MutableRefObject<HTMLElement | null>).current = el;
      return useAutoScroll(ref, []);
    });

    // 멀리 스크롤 → isPinned=false
    act(() => {
      el.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.isPinned).toBe(false);

    // 하단 근처로 이동 → 거리 = 500 - (310 + 200) = -10 < 64 → isPinned=true
    act(() => {
      el.scrollTop = 310;
      el.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.isPinned).toBe(true);
  });

  it('scrollToBottom 호출 시 scrollTo가 호출되고 isPinned=true', () => {
    const el = makeScrollElement(500, 200, 0);

    const { result } = renderHook(() => {
      const ref = useRef<HTMLElement | null>(null);
      (ref as React.MutableRefObject<HTMLElement | null>).current = el;
      return useAutoScroll(ref, []);
    });

    // 먼저 isPinned=false로 만들기
    act(() => {
      el.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.isPinned).toBe(false);

    // scrollToBottom 호출
    act(() => {
      result.current.scrollToBottom();
    });

    expect(el.scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'smooth' });
    expect(result.current.isPinned).toBe(true);
  });

  it('cleanup 시 scroll 리스너가 제거됨', () => {
    const el = makeScrollElement(500, 200, 0);
    const addSpy = vi.spyOn(el, 'addEventListener');
    const removeSpy = vi.spyOn(el, 'removeEventListener');

    const { unmount } = renderHook(() => {
      const ref = useRef<HTMLElement | null>(null);
      (ref as React.MutableRefObject<HTMLElement | null>).current = el;
      return useAutoScroll(ref, []);
    });

    expect(addSpy).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true });

    unmount();

    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
