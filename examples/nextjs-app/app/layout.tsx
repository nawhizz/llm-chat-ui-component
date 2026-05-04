import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LLM Chat UI — Next.js 예제',
  description: 'Claude, OpenAI, Gemini 통합 채팅 UI 컴포넌트 예제',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif' }}>{children}</body>
    </html>
  );
}
