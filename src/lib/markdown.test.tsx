import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Markdown } from './markdown';

// CodeBlock lazy load mock
vi.mock('@/components/CodeBlock', () => ({
  CodeBlock: ({ language, children }: { language?: string; children: string }) => (
    <pre data-testid="code-block" data-lang={language}>
      <code>{children}</code>
    </pre>
  ),
}));

describe('Markdown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GFM 표(table)를 렌더한다', () => {
    const content = `
| 이름 | 나이 |
| ---- | ---- |
| 홍길동 | 30 |
| 김철수 | 25 |
    `.trim();

    render(<Markdown content={content} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('홍길동')).toBeInTheDocument();
    expect(screen.getByText('김철수')).toBeInTheDocument();
  });

  it('GFM 체크박스(task list)를 렌더한다', () => {
    const content = `
- [x] 완료된 항목
- [ ] 미완료 항목
    `.trim();

    render(<Markdown content={content} />);
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();
  });

  it('외부 링크에 target="_blank" rel="noopener noreferrer" 적용', () => {
    const content = '[외부 링크](https://example.com)';
    render(<Markdown content={content} />);

    const link = screen.getByRole('link', { name: '외부 링크' });
    expect(link).toHaveAttribute('href', 'https://example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('내부 링크에 target 속성 미적용', () => {
    const content = '[내부 링크](/about)';
    render(<Markdown content={content} />);

    const link = screen.getByRole('link', { name: '내부 링크' });
    expect(link).toHaveAttribute('href', '/about');
    expect(link).not.toHaveAttribute('target');
  });

  it('코드 블록을 CodeBlock 컴포넌트로 렌더한다', () => {
    const content = '```typescript\nconst x = 1;\n```';
    render(<Markdown content={content} />);

    const codeBlock = screen.getByTestId('code-block');
    expect(codeBlock).toBeInTheDocument();
    expect(codeBlock).toHaveAttribute('data-lang', 'typescript');
  });

  it('XSS 페이로드가 실행 코드가 아닌 텍스트로 렌더된다', () => {
    const content = '<script>alert("xss")</script>';
    const { container } = render(<Markdown content={content} />);

    // script 태그가 DOM에 실행 가능한 형태로 존재하지 않아야 함
    expect(container.querySelectorAll('script')).toHaveLength(0);
  });

  it('인라인 코드를 렌더한다', () => {
    const content = '`inline code`를 렌더합니다';
    render(<Markdown content={content} />);
    expect(screen.getByText('inline code')).toBeInTheDocument();
  });

  it('일반 텍스트를 렌더한다', () => {
    const content = '안녕하세요, **굵은 텍스트**와 _이탤릭_';
    render(<Markdown content={content} />);
    expect(screen.getByText('굵은 텍스트')).toBeInTheDocument();
    expect(screen.getByText('이탤릭')).toBeInTheDocument();
  });
});
