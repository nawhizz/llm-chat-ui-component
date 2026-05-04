import { describe, it, expect } from 'vitest';
import { contrastRatio, meetsWcagAa } from '@/lib/contrast';

describe('라이트 테마 WCAG AA 대비 검증', () => {
  it('bg/fg: #FFFFFF / #1F2937', () => {
    expect(meetsWcagAa('#1F2937', '#FFFFFF')).toBe(true);
  });

  it('user-bg/user-fg: #EFF6FF / #1E3A8A', () => {
    expect(meetsWcagAa('#1E3A8A', '#EFF6FF')).toBe(true);
  });

  it('input-bg/input-fg: #FFFFFF / #1F2937', () => {
    expect(meetsWcagAa('#1F2937', '#FFFFFF')).toBe(true);
  });

  it('code-bg/code-fg: #F3F4F6 / #111827', () => {
    expect(meetsWcagAa('#111827', '#F3F4F6')).toBe(true);
  });
});

describe('다크 테마 WCAG AA 대비 검증', () => {
  it('bg/fg: #0F172A / #F1F5F9', () => {
    expect(meetsWcagAa('#F1F5F9', '#0F172A')).toBe(true);
  });

  it('user-bg/user-fg: #1E3A8A / #DBEAFE', () => {
    expect(meetsWcagAa('#DBEAFE', '#1E3A8A')).toBe(true);
  });

  it('input-bg/input-fg: #1E293B / #F1F5F9', () => {
    expect(meetsWcagAa('#F1F5F9', '#1E293B')).toBe(true);
  });

  it('code-bg/code-fg: #1E293B / #E2E8F0', () => {
    expect(meetsWcagAa('#E2E8F0', '#1E293B')).toBe(true);
  });
});

describe('contrastRatio 정확도', () => {
  it('흰색/검정 대비비는 21:1', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 0);
  });

  it('동일 색상 대비비는 1:1', () => {
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });
});
