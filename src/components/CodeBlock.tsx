import { useState, useEffect, useCallback } from 'react';
import styles from '@/styles/chat.module.css';

interface CodeBlockProps {
  language?: string;
  children: string;
}

/** Shiki 기반 코드 블록 — lazy load로 번들 분리, 복사 버튼 및 언어 라벨 포함 */
export function CodeBlock({ language, children }: CodeBlockProps) {
  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!language) return;
    let cancelled = false;

    import('shiki')
      .then(({ createHighlighter }) =>
        createHighlighter({
          themes: ['github-light', 'github-dark'],
          langs: [language],
        })
      )
      .then((highlighter) => {
        if (cancelled) return;
        const html = highlighter.codeToHtml(children, {
          lang: language,
          themes: { light: 'github-light', dark: 'github-dark' },
        });
        setHighlightedHtml(html);
      })
      .catch(() => {
        // 언어 미지원 시 폴백 유지
      });

    return () => {
      cancelled = true;
    };
  }, [language, children]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(children).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [children]);

  return (
    <div className={styles.codeBlock}>
      <div className={styles.codeBlockHeader}>
        {language && <span className={styles.codeBlockLang}>{language}</span>}
        <button
          type="button"
          className={styles.copyButton}
          onClick={handleCopy}
          aria-label="코드 복사"
        >
          {copied ? '복사됨' : '복사'}
        </button>
      </div>
      {highlightedHtml ? (
        <div
          className={styles.codeBlockHighlighted}
          // Shiki가 생성한 HTML — XSS 위험 없음 (사용자 입력이 아닌 Shiki 내부 처리 결과)
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      ) : (
        <pre className={styles.codeBlockPre}>
          <code>{children}</code>
        </pre>
      )}
    </div>
  );
}
