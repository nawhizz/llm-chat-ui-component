/** hex 색상 문자열을 sRGB 정규화 값(0~1)으로 변환한다. */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;
  return [r, g, b];
}

/** WCAG 2.1 기준 sRGB 채널 값을 선형 광도로 변환한다. */
function linearize(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** hex 색상의 WCAG 상대 휘도(relative luminance)를 반환한다. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** 두 색상 간 WCAG 대비비(contrast ratio)를 반환한다. */
export function contrastRatio(fg: string, bg: string): number {
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** 두 색상 조합이 WCAG AA 기준(일반 4.5:1, 대형 텍스트 3:1)을 충족하는지 반환한다. */
export function meetsWcagAa(fg: string, bg: string, large = false): boolean {
  return contrastRatio(fg, bg) >= (large ? 3.0 : 4.5);
}
