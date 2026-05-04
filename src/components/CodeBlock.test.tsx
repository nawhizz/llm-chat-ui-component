import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CodeBlock } from './CodeBlock';

// Shiki mock
const mockCodeToHtml = vi.fn();
const mockCreateHighlighter = vi.fn();

vi.mock('shiki', () => ({
  createHighlighter: () => mockCreateHighlighter(),
}));

describe('CodeBlock', () => {
  beforeEach(() => {
    mockCodeToHtml.mockReset();
    mockCreateHighlighter.mockReset();
    mockCreateHighlighter.mockResolvedValue({
      codeToHtml: mockCodeToHtml,
    });
    // vitest.setup.ts에서 제공된 clipboard mock reset
    vi.mocked(navigator.clipboard.writeText).mockClear?.();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('초기 렌더 시 plain pre/code 폴백을 표시한다', () => {
    mockCreateHighlighter.mockReturnValue(new Promise(() => {})); // 영원히 pending
    render(<CodeBlock language="typescript">const x = 1;</CodeBlock>);
    expect(screen.getByRole('code')).toBeInTheDocument();
    expect(screen.getByText('const x = 1;')).toBeInTheDocument();
  });

  it('Shiki lazy load 후 highlightedHtml을 적용한다', async () => {
    const htmlResult = '<pre><code><span>const x = 1;</span></code></pre>';
    mockCodeToHtml.mockReturnValue(htmlResult);

    render(<CodeBlock language="typescript">const x = 1;</CodeBlock>);

    await waitFor(() => {
      expect(mockCreateHighlighter).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(mockCodeToHtml).toHaveBeenCalledWith('const x = 1;', {
        lang: 'typescript',
        themes: { light: 'github-light', dark: 'github-dark' },
      });
    });
  });

  it('복사 버튼 클릭 시 navigator.clipboard.writeText를 호출한다', async () => {
    const user = userEvent.setup();
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);

    mockCreateHighlighter.mockReturnValue(new Promise(() => {})); // pending 상태 유지

    render(<CodeBlock language="typescript">const x = 1;</CodeBlock>);

    const copyButton = screen.getByRole('button', { name: '코드 복사' });
    await user.click(copyButton);

    expect(writeTextSpy).toHaveBeenCalledWith('const x = 1;');
    writeTextSpy.mockRestore();
  });

  it('복사 후 버튼 텍스트가 "복사됨"으로 변경된다', async () => {
    const user = userEvent.setup();
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);

    mockCreateHighlighter.mockReturnValue(new Promise(() => {}));

    render(<CodeBlock language="typescript">test</CodeBlock>);

    const copyButton = screen.getByRole('button', { name: '코드 복사' });
    await user.click(copyButton);

    expect(await screen.findByText('복사됨')).toBeInTheDocument();
    writeTextSpy.mockRestore();
  });

  it('언어 라벨을 표시한다', () => {
    mockCreateHighlighter.mockReturnValue(new Promise(() => {}));
    render(<CodeBlock language="javascript">const y = 2;</CodeBlock>);
    expect(screen.getByText('javascript')).toBeInTheDocument();
  });

  it('language가 없으면 Shiki를 호출하지 않고 폴백을 표시한다', () => {
    render(<CodeBlock>plain code</CodeBlock>);
    expect(mockCreateHighlighter).not.toHaveBeenCalled();
    expect(screen.getByText('plain code')).toBeInTheDocument();
  });

  it('XSS 페이로드가 children으로 전달되어도 Shiki가 처리하여 무력화된다', async () => {
    const xssPayload = '<script>alert("xss")</script>';
    // Shiki는 내부적으로 HTML escape 처리하므로 안전한 결과 반환
    const safeHtml =
      '<pre><code>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</code></pre>';
    mockCodeToHtml.mockReturnValue(safeHtml);

    const { container } = render(
      <CodeBlock language="html">{xssPayload}</CodeBlock>
    );

    await waitFor(() => {
      expect(mockCodeToHtml).toHaveBeenCalled();
    });

    // script 태그가 실행 가능한 형태로 DOM에 존재하지 않아야 함
    expect(container.querySelectorAll('script')).toHaveLength(0);
  });

  it('Shiki 로드 실패 시 plain 폴백을 유지한다', async () => {
    mockCreateHighlighter.mockRejectedValue(new Error('Load failed'));

    render(<CodeBlock language="unknown-lang">some code</CodeBlock>);

    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    // plain pre/code 폴백이 유지됨
    expect(screen.getByRole('code')).toBeInTheDocument();
  });
});
