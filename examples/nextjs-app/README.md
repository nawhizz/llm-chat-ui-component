# LLM Chat UI — Next.js App Router 예제

`@your-org/claude-chat` 컴포넌트를 Next.js 15 App Router와 통합하는 최소 예제입니다.

## 빠른 시작

```bash
# 1. 환경변수 설정
cp .env.example .env.local
# .env.local에 사용할 공급자의 API 키 입력

# 2. 의존성 설치
npm install

# 3. 개발 서버 시작
npm run dev
```

브라우저에서 http://localhost:3000/chat 에 접속하면 채팅 화면이 열립니다.

## 디렉터리 구조

```
examples/nextjs-app/
├── app/
│   ├── layout.tsx          # 루트 레이아웃
│   ├── page.tsx            # 홈 페이지 (/chat 링크)
│   ├── chat/
│   │   └── page.tsx        # ClaudeChat 마운트 페이지
│   └── api/llm/
│       └── route.ts        # LLM API 프록시 (API 키 서버 보관)
├── __tests__/
│   └── route.test.ts       # route.ts 단위 테스트
├── .env.example            # 환경변수 템플릿
├── next.config.js
├── tsconfig.json
└── package.json
```

## 공급자 변경

`app/chat/page.tsx`에서 `provider` 와 `model` prop을 수정합니다:

```tsx
// Claude (기본값)
<ClaudeChat apiEndpoint="/api/llm" provider="claude" model="claude-opus-4-7" />

// OpenAI
<ClaudeChat apiEndpoint="/api/llm" provider="openai" model="gpt-4o" />

// Gemini
<ClaudeChat apiEndpoint="/api/llm" provider="gemini" model="gemini-2.0-flash" />
```

## 테스트

```bash
npm test
```

---

## Pages Router 변형

Next.js Pages Router를 사용한다면 `pages/api/llm.ts`를 아래와 같이 작성합니다:

```typescript
// pages/api/llm.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export const config = { api: { responseLimit: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { provider, messages, model, systemPrompt, maxTokens, temperature } = req.body;
  const apiKey = process.env.ANTHROPIC_API_KEY; // 공급자에 따라 변경

  if (!apiKey) {
    return res.status(500).json({ error: 'API 키가 설정되지 않았습니다.' });
  }

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens ?? 4096, stream: true }),
  });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  // Node.js 스트림 pipe
  const { Readable } = await import('stream');
  if (upstream.body) {
    Readable.from(upstream.body as unknown as AsyncIterable<Uint8Array>).pipe(res);
  }
}
```

## Express/Fastify 변형

```typescript
// Express
app.post('/api/llm', async (req, res) => {
  const { provider } = req.body;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'API 키 없음' });

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ ...req.body, stream: true }),
  });

  res.setHeader('Content-Type', 'text/event-stream');
  upstream.body?.pipe(res);
});

// Fastify
fastify.post('/api/llm', async (request, reply) => {
  const { provider } = request.body as { provider: string };
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return reply.status(500).send({ error: 'API 키 없음' });

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ ...request.body, stream: true }),
  });

  reply.header('Content-Type', 'text/event-stream');
  return reply.send(upstream.body);
});
```
