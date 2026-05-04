import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createElement } from 'react';
import type { Components } from 'react-markdown';
import { CodeBlock } from '@/components/CodeBlock';

export interface MarkdownProps {
  content: string;
}

/** react-markdown + GFM 마크다운 렌더러 — XSS 안전, Shiki 코드 블록 통합 */
export function Markdown({ content }: MarkdownProps): JSX.Element {
  const components: Components = {
    code({ className, children, ...props }) {
      const match = /language-(\w+)/.exec(className ?? '');
      const language = match?.[1];
      const codeText = String(children).replace(/\n$/, '');

      // 인라인 코드 (부모가 pre가 아닌 경우)
      if (!className && !language) {
        return createElement('code', props, children);
      }

      return createElement(CodeBlock, { language, children: codeText });
    },
    a({ href, children, ...props }) {
      const isExternal = href?.startsWith('http') || href?.startsWith('//');
      return createElement(
        'a',
        {
          ...props,
          href,
          ...(isExternal
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {}),
        },
        children
      );
    },
  };

  return createElement(ReactMarkdown, {
    remarkPlugins: [remarkGfm],
    components,
    children: content,
  });
}
