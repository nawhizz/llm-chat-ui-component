# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

Claude.ai 스타일 비대칭 채팅 UI를 제공하는 React 컴포넌트 라이브러리. Claude·OpenAI·Gemini 세 공급자를 단일 `LLMAdapter` 인터페이스로 추상화하며, `<ClaudeChat apiEndpoint="/api/chat" />` 한 줄로 통합 가능하도록 설계.

- **배포 방식**: Private GitHub (`npm install git+ssh://...`)
- **대상 환경**: React 18/19, Next.js App Router/Pages Router
- **기준 문서**: `docs/PRD_Claude_Chat_UI_v1.3.md`, `docs/ROADMAP.md`

---

## 명령어

```bash
npm run dev          # Vite 개발 서버 (examples 시각 검증용)
npm run build        # tsup으로 dist/ 산출물 생성 (ESM/CJS + .d.ts)
npm run typecheck    # tsc --noEmit (strict 모드)
npm run lint         # ESLint 9 flat config
npm run test         # Vitest 단회 실행
npm run test:watch   # Vitest watch 모드
npm run format       # Prettier 포맷
```

**단일 테스트 파일 실행:**
```bash
npx vitest run src/lib/message.test.ts
```

---

## 아키텍처

### 디렉터리 책임 범위

```
src/
├── index.ts              # 모든 public API의 단일 진입점 — 여기서만 export
├── ClaudeChat.tsx        # 최상위 컴포넌트 ("use client" 선언 포함)
├── types/index.ts        # ClaudeChatProps, Theme, InputMode, UsageEvent 정의
│                         # + @/lib/message, @/adapters/types 전체 re-export
├── lib/
│   ├── message.ts        # ChatMessage 모델, createMessage() 헬퍼
│   └── sse.ts            # SSE 파서 유틸 (미구현)
├── adapters/
│   ├── types.ts          # LLMAdapter 인터페이스, ChatChunk, ChatError 클래스
│   ├── claude.ts         # Anthropic /v1/messages 어댑터 (미구현)
│   ├── openai.ts         # OpenAI /v1/chat/completions 어댑터 (미구현)
│   └── gemini.ts         # Google :streamGenerateContent 어댑터 (미구현)
├── components/           # 프레젠테이션 컴포넌트 (MessageList, ChatInput 등)
├── hooks/                # useLLMStream, useAutoScroll, useTheme
└── styles/               # theme.css (CSS 변수), chat.module.css
```

### 핵심 타입 흐름

```
ClaudeChatProps
  └─ provider: ProviderName ('claude' | 'openai' | 'gemini')
  └─ apiEndpoint: string (필수, 서버 프록시 URL)

LLMAdapter.sendMessage(SendMessageParams) → AsyncIterable<ChatChunk>

ChatChunk (discriminated union, type 필드로 switch exhaustive 체크)
  | { type: 'text';   delta: string }
  | { type: 'usage';  usage: ChatUsage }
  | { type: 'finish'; reason: FinishReason }

ChatError extends Error  ← instanceof 체크 가능
  .code: ChatErrorCode ('auth' | 'rate_limit' | 'network' | ...)
  .retryable: boolean
```

### 빌드 이중 구조

- **Vite** (`vite.config.ts`): 개발 서버 전용, `examples/` 시각 검증용
- **tsup** (`tsup.config.ts`): 라이브러리 `dist/` 산출물 생성. `react`/`react-dom`은 external 처리. `theme.css`는 `onSuccess`로 `dist/`에 복사

### exports map

```json
".":        { types, import, require }   // 컴포넌트 + 타입
"./styles": "./dist/theme.css"           // CSS 변수 테마
```

---

## 타입 시스템 규칙

- `@/` 경로 별칭 → `src/` (tsconfig paths + Vite/Vitest resolve alias 동일)
- **타입 import 경로**: `@/lib/message` → `@/adapters/types` → `@/types` 순서로 의존. 역방향 import 금지
- `ChatError`는 반드시 **클래스** (interface 변환 금지) — `instanceof` 런타임 체크 필요
- `noUnusedLocals`, `noUnusedParameters` strict 적용 — Phase 1 미사용 prop은 `void prop` 패턴 사용

---

## 어댑터 구현 시 주의사항

- 각 어댑터는 `LLMAdapter` 인터페이스를 구현하고 `sendMessage()`가 `AsyncIterable<ChatChunk>`를 반환해야 함
- `apiEndpoint`는 클라이언트가 직접 LLM API를 호출하지 않도록 서버 프록시 URL을 받음 (API 키 노출 방지)
- SSE 파싱은 `src/lib/sse.ts`의 공통 파서를 사용 (공급자별 포맷 차이는 어댑터 내에서 정규화)
- `AbortSignal`을 `SendMessageParams.signal`로 전달받아 스트리밍 중단 처리 필수

---

## 언어 규칙

- 모든 주석·JSDoc·커밋 메시지: **한국어**
- 변수명·함수명·타입명: **영어** (코드 표준)
- JSDoc은 1~2줄로 간결하게 작성
