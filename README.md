# @your-org/claude-chat

Claude.ai 스타일 비대칭 채팅 UI — Claude·ChatGPT·Gemini 통합 React 컴포넌트 모듈

## 설치

```bash
# Private GitHub 저장소에서 설치
npm install git+ssh://git@github.com:your-org/claude-chat.git#v1.0.0
```

또는 `package.json`에 직접 기록:

```json
"dependencies": {
  "@your-org/claude-chat": "git+ssh://git@github.com:your-org/claude-chat.git#v1.0.0"
}
```

## 빠른 시작

```tsx
import { ClaudeChat } from '@your-org/claude-chat';
import '@your-org/claude-chat/styles';

export default function App() {
  return (
    <ClaudeChat
      provider="claude"
      apiEndpoint="/api/llm"
    />
  );
}
```

## 개발

```bash
npm install      # 의존성 설치
npm run dev      # 개발 서버 실행
npm run build    # 라이브러리 빌드 (dist/)
npm run typecheck # 타입 검사
npm run test     # 테스트 실행
npm run lint     # 린트 검사
```

## 라이선스

MIT
