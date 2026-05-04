// useTheme - 라이트/다크/시스템 테마를 관리하는 커스텀 훅
// SSR hydration mismatch 방지를 위해 초기 resolvedTheme은 'light'로 고정하고
// 클라이언트 마운트 후 prefers-color-scheme matchMedia로 보정한다

import { useState, useEffect, useCallback } from 'react';
import type { Theme } from '@/types';

/** useTheme 반환값 */
export interface UseThemeReturn {
  /** 현재 설정된 테마 ('light' | 'dark' | 'system') */
  theme: Theme;
  /** 실제 적용되는 테마 ('light' | 'dark') */
  resolvedTheme: 'light' | 'dark';
  /** 테마 변경 함수 */
  setTheme: (t: Theme) => void;
}

/** 라이트/다크/시스템 테마 전환 훅 */
export function useTheme(initial: Theme = 'system'): UseThemeReturn {
  const [theme, setThemeState] = useState<Theme>(initial);
  // SSR 안전: 초기값을 'light'로 고정하여 hydration mismatch 방지
  const [resolvedTheme, setResolved] = useState<'light' | 'dark'>('light');

  // 외부 prop(initial) 변경 시 내부 theme state 동기화
  useEffect(() => {
    setThemeState(initial);
  }, [initial]);

  useEffect(() => {
    if (theme !== 'system') {
      setResolved(theme);
      return;
    }

    // system 모드: matchMedia로 현재 시스템 테마 감지
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setResolved(mq.matches ? 'dark' : 'light');

    const handler = (e: MediaQueryListEvent) => {
      setResolved(e.matches ? 'dark' : 'light');
    };

    mq.addEventListener('change', handler);
    return () => {
      mq.removeEventListener('change', handler);
    };
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
  }, []);

  return { theme, resolvedTheme, setTheme };
}
