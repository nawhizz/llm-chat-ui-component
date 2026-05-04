# Changelog

모든 주목할만한 변경사항은 이 파일에 기록됩니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/)를 따르며, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 준수합니다.

---

## [0.5.0] — 2026-05-04 (M2 Beta)

### 추가

#### LLM 어댑터 3종
- `createClaudeAdapter` — Anthropic `/v1/messages` SSE 프록시 어댑터 구현
- `createOpenAIAdapter` — OpenAI `/v1/chat/completions` SSE 프록시 어댑터 구현
- `createGeminiAdapter` — Google `:streamGenerateContent` JSON streaming 어댑터 구현
- `createAdapter(provider, { apiEndpoint })` 팩토리 함수 — provider 이름으로 어댑터 인스턴스 반환

#### 스트리밍 코어
- `parseSseStream` — 공급자 중립 SSE 파서 (`src/lib/sse.ts`)
  - Anthropic/OpenAI 형식, Gemini JSON 청크, 멀티라인 data, abort 지원
- `useLLMStream` 훅 — React 통합 스트리밍 훅
  - `send`, `abort`, `isStreaming`, `error` 상태 관리
  - adapter prop 변경 시 진행 중 스트림 자동 abort

#### 오류 처리 및 재시도
- `toChatError` — HTTP 상태/네트워크 오류 → `ChatError` 매핑 유틸
- `getErrorMessage` — 한국어/영어 오류 메시지 매핑 테이블
- `withRetry` — exponential backoff 재시도 래퍼 (기본 3회, 250ms/500ms/1000ms)
  - `ChatError.retryable=true`인 경우만 재시도 (429, 5xx)

#### 마크다운 렌더링
- `Markdown` 컴포넌트 — `react-markdown` + `remark-gfm` 기반
  - GFM 표, 체크박스, 링크(외부 링크 안전 처리), 이미지 지원
  - `dangerouslySetInnerHTML` 미사용 (XSS 방지)
- `CodeBlock` 컴포넌트 — Shiki 기반 구문 강조
  - dynamic import로 번들 분리 (본체 gzip ~4KB)
  - "복사" 버튼, 언어 라벨, 가로 스크롤 지원

#### Next.js 샘플 앱
- `examples/nextjs-app/` — Next.js 15 App Router 기반 통합 예제
  - `app/api/llm/route.ts` — 3개 공급자 분기 프록시 Route Handler
  - `app/chat/page.tsx` — `ClaudeChat` 마운트 예시 페이지
  - `.env.example` — API 키 환경변수 템플릿
  - Pages Router / Express / Fastify 변형 가이드 (README + 주석)

### 변경

- `ClaudeChat` 컴포넌트: `apiEndpoint` prop이 있어도 Phase 2까지는 Mock 어댑터 동작 → Phase 3부터 `provider` prop + `createAdapter`로 실제 LLM 연결
- `vitest.config.ts`: `examples/nextjs-app/**` 제외 (Jest 기반 별도 테스트)
- `eslint.config.js`: `examples/nextjs-app/**` 제외

### 수락 기준 통과

| 항목 | 결과 |
| --- | --- |
| 회귀 테스트 (94 tests, 15 suites) | ✅ 전체 통과 |
| typecheck 0 errors | ✅ |
| lint 0 errors | ✅ |
| build 성공 | ✅ |
| 번들 크기 (gzip) | ✅ **4KB** (목표 ≤ 50KB) |
| Shiki dynamic import 분리 | ✅ |
| API 키 클라이언트 미노출 | ✅ grep 검증 완료 |
| Playwright 채팅 시나리오 | ✅ 메시지 입력 → 응답 수신 |

---

## [0.1.0] — 2026-05-03 (M1 Alpha)

### 추가

- 프로젝트 초기 셋업 (Vite + tsup + Vitest + ESLint 9 flat config)
- 공통 타입 시스템 (`ChatMessage`, `ChatChunk`, `ChatError`, `LLMAdapter`, `ProviderName`)
- 비대칭 메시지 레이아웃 (`UserMessage`, `AssistantMessage`, `MessageList`)
- `ChatInput` 컴포넌트 (Enter/Shift+Enter, IME 조합 중단 처리)
- `useTheme` 훅 (SSR 안전, matchMedia 구독)
- `useAutoScroll` 훅 (isPinned, scrollToBottom)
- `createMockAdapter` — 오프라인 개발용 Mock LLM 어댑터
- `ClaudeChat` 최상위 컴포넌트 통합 (Mock 연결, 스크롤 버튼)
- CSS 변수 테마 시스템 (라이트/다크/시스템, WCAG AA 4.5:1 대비 검증)
- `examples/dev/` Vite 개발 서버 시각 검증 환경
