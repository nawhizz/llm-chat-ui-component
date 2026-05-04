import Link from 'next/link';

export default function HomePage() {
  return (
    <main style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <h1>LLM Chat UI 컴포넌트 예제</h1>
      <p>
        Claude, OpenAI(GPT), Gemini 세 공급자를 지원하는 React 채팅 UI 컴포넌트 라이브러리입니다.
      </p>
      <ul>
        <li>
          <Link href="/chat">채팅 시작하기 →</Link>
        </li>
      </ul>
      <section style={{ marginTop: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
        <h2 style={{ marginTop: 0 }}>시작 전 준비사항</h2>
        <ol>
          <li>
            <code>.env.example</code>을 <code>.env.local</code>로 복사
          </li>
          <li>사용할 공급자의 API 키 입력</li>
          <li>
            <code>npm run dev</code>로 개발 서버 시작
          </li>
        </ol>
      </section>
    </main>
  );
}
