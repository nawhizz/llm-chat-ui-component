import { useState, useEffect, useCallback, type RefObject } from 'react';

/**
 * 메시지 목록 자동 스크롤 훅.
 * 사용자가 위로 스크롤하면 isPinned=false로 전환되어 자동 스크롤이 멈추고,
 * 하단 64px 이내로 돌아오면 isPinned=true로 복귀한다.
 */
export function useAutoScroll(
  scrollRef: RefObject<HTMLElement | null>,
  deps: ReadonlyArray<unknown>,
): { isPinned: boolean; scrollToBottom: () => void } {
  const [isPinned, setIsPinned] = useState(true);

  // 스크롤 이벤트 리스너 — 하단 64px 기준으로 isPinned 전환
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handler = () => {
      const distanceFromBottom = el.scrollHeight - (el.scrollTop + el.clientHeight);
      setIsPinned(distanceFromBottom < 64);
    };

    el.addEventListener('scroll', handler, { passive: true });
    return () => el.removeEventListener('scroll', handler);
  }, [scrollRef]);

  // deps 변경 시 isPinned이면 맨 아래로 스크롤
  useEffect(() => {
    if (!isPinned) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setIsPinned(true);
  }, [scrollRef]);

  return { isPinned, scrollToBottom };
}
