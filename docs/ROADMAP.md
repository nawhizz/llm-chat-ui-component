# LLM 채팅 UI 컴포넌트 개발 로드맵

> Claude·ChatGPT·Gemini 통합 지원 React 컴포넌트 모듈 — Claude.ai 스타일 비대칭 채팅 UI를 한 줄 설치로 제공합니다.

| 항목 | 내용 |
| --- | --- |
| 문서 버전 | 1.0 |
| 작성일 | 2026-05-03 |
| 기준 PRD | `docs/PRD_Claude_Chat_UI_v1.3.md` |
| 총 개발 기간 | 약 9주 (M1~M4) + M5 추후 |

---

## 개요

LLM 채팅 UI 컴포넌트는 **사내 React 개발자**를 위한 **재사용 가능한 LLM 채팅 컴포넌트 라이브러리**로 다음 기능을 제공합니다:

- **비대칭 채팅 UI**: Claude.ai 스타일의 사용자 박스/AI 본문 비대칭 레이아웃
- **다중 LLM 공급자 어댑터**: Claude·ChatGPT·Gemini를 prop 한 줄 변경으로 전환
- **스트리밍·마크다운·코드 블록**: SSE 기반 토큰 스트리밍, GFM 마크다운, Shiki 문법 강조
- **첨부파일·다크 모드**: 이미지/PDF/텍스트 첨부, 라이트/다크/시스템 테마
- **Next.js 1급 지원**: App Router/Pages Router 양쪽 지원, Route Handler 프록시 템플릿 제공
- **Private GitHub 배포**: `npm install git+ssh` 한 줄로 설치

---

## 개발 워크플로우

1. **작업 계획**
   - 기존 코드베이스를 학습하고 현재 상태를 파악
   - 새로운 작업을 포함하도록 `ROADMAP.md` 업데이트
   - 우선순위 작업은 마지막 완료된 작업 다음에 삽입

2. **작업 생성**
   - `/tasks` 디렉토리에 새 작업 파일 생성
   - 명명 형식: `XXX-description.md` (예: `001-project-setup.md`)
   - 고수준 명세, 관련 파일, 수락 기준, 구현 단계 포함
   - **API 어댑터·스트리밍·비즈니스 로직 작업 시 "## 테스트 체크리스트" 섹션 필수 포함 (Vitest + Playwright MCP 시나리오)**
   - 초기 상태 샘플은 `/tasks/000-sample.md` 참조

3. **작업 구현**
   - 작업 파일의 명세를 따름
   - **API 어댑터 구현 시 Vitest 단위 테스트 + Playwright MCP E2E 테스트 필수**
   - 각 단계 후 작업 파일 내 단계 진행 상황 업데이트
   - 테스트 통과 확인 후 다음 단계로 진행

4. **로드맵 업데이트**
   - 완료된 작업은 ✅로 표시
   - 마일스톤(M1~M5) 진행률을 함께 갱신

---

## 마일스톤 요약

| 단계 | 버전 | 기간 | 상태 | 매핑 Phase |
| --- | --- | --- | --- | --- |
| M1 | v0.1 (Alpha) | 2주 | ✅ 완료 | Phase 1 + Phase 2 |
| M2 | v0.5 (Beta) | 4주 | 🔄 진행 중 | Phase 3 |
| M3 | v0.9 (RC) | 2주 | ⬜ 대기 | Phase 4 |
| M4 | v1.0 (GA) | 1주 | ⬜ 대기 | Phase 5 |
| M5 | v1.1+ | 추후 | ⬜ 대기 | Phase 6 |

---

## 개발 단계

### Phase 1: 프로젝트 골격 및 타입 시스템 구축 (M1 전반, 1주) ✅

#### ✅ Task 001: 프로젝트 초기 셋업 및 빌드 파이프라인 구성 — **우선순위**
- 관련 파일: `package.json`, `tsconfig.json`, `vite.config.ts`, `tsup.config.ts`, `.gitignore`, `.npmrc`
- 의존성: 없음 (시작점)
- 구현 사항:
  - [x] Vite + React 18 기반 라이브러리 모드 프로젝트 초기화
  - [x] TypeScript strict 모드 설정 및 경로 별칭(`@/`) 구성
  - [x] tsup으로 ESM/CJS 듀얼 출력 및 `.d.ts` 자동 생성 설정
  - [x] `peerDependencies`에 `react: ^18.0.0 || ^19.0.0` 선언
  - [x] ESLint + Prettier + EditorConfig 설정 (한국어 주석 허용)
  - [x] Vitest + @testing-library/react 테스트 환경 구성
  - [x] Private GitHub용 `package.json` 메타(`repository`, `files`, `exports`) 정의

#### ✅ Task 002: 컴포넌트·어댑터·디렉터리 골격 생성
- 관련 파일: `src/index.ts`, `src/ClaudeChat.tsx`, `src/components/*.tsx`, `src/hooks/*.ts`, `src/adapters/*.ts`, `src/lib/*.ts`, `src/styles/*.css`
- 의존성: Task 001
- 구현 사항:
  - [x] PRD 6.2 컴포넌트 트리 구조에 따라 빈 파일/스텁 생성
  - [x] 각 컴포넌트는 props 타입만 받고 placeholder JSX 반환
  - [x] `index.ts`에서 public exports 구조 확정 (`ClaudeChat`, 타입, 어댑터 팩토리)
  - [x] CSS Modules 골격(`chat.module.css`)과 `theme.css` 빈 변수 정의
  - [x] 폴더별 `README.md` 또는 헤더 주석으로 책임 범위 명시 (한국어)

#### ✅ Task 003: 공통 타입 및 ChatMessage 모델 정의
- 관련 파일: `src/lib/message.ts`, `src/adapters/types.ts`, `src/types/index.ts`
- 의존성: Task 002
- 구현 사항:
  - [x] `ChatMessage`(role, content, attachments, timestamp 등) 타입 정의
  - [x] `ChatChunk`(text delta, usage, finish reason) 타입 정의
  - [x] `ChatError`(code, message, provider, retryable) 통합 오류 타입 정의
  - [x] `LLMAdapter` 인터페이스 정의 (PRD 6.3 시그니처 준수)
  - [x] `ProviderName = 'claude' | 'openai' | 'gemini'` 유니언 타입 정의
  - [x] `ClaudeChatProps` (provider, apiEndpoint, model, theme, systemPrompt, callbacks 등) 타입 정의
  - [x] 모든 타입에 JSDoc 한국어 주석 추가

---

### Phase 2: Mock 데이터 기반 UI 레이아웃 완성 (M1 후반, 1주) — **M1 산출물** ✅

#### ✅ Task 004: 비대칭 메시지 레이아웃 컴포넌트 구현 (F-UI-01)
- 관련 파일: `src/components/MessageList.tsx`, `UserMessage.tsx`, `AssistantMessage.tsx`, `styles/chat.module.css`
- 의존성: Task 003
- 구현 사항:
  - [x] 사용자 메시지: radius 12px, 우측 정렬, 최대 폭 75% 박스 스타일
  - [x] AI 응답: 박스 없이 좌측 정렬, 본문 텍스트 렌더링
  - [x] 메시지 간 수직 간격 24px 일관 적용
  - [x] Mock 메시지 데이터(`src/lib/mock-messages.ts`)로 시각 검증
  - [x] 반응형(모바일 360px ~ 데스크톱 1440px) 검증
  - [x] Storybook 또는 `examples/` 페이지에서 시각 검증

#### ✅ Task 005: 입력창 및 자동 스크롤 동작 구현 (F-UI-02, F-UI-03)
- 관련 파일: `src/components/ChatInput.tsx`, `src/hooks/useAutoScroll.ts`
- 의존성: Task 004
- 하위 작업: Task 005-a (useAutoScroll 훅), Task 005-b (ChatInput 컴포넌트)
- 구현 사항:
  - [x] 하단 고정/inline 모드 prop 지원
  - [x] Enter 전송, Shift+Enter 줄바꿈 키보드 핸들링
  - [x] 첨부 버튼·전송 버튼 입력창 내부 배치
  - [x] 새 메시지 도착 시 하단 자동 스크롤
  - [x] 사용자가 위로 스크롤하면 자동 스크롤 일시 중단
  - [x] "맨 아래로 이동" 플로팅 버튼 표시 로직

#### ✅ Task 006: 테마 시스템 및 CSS 변수 베이스 구축 (F-THEME-01, F-THEME-02)
- 관련 파일: `src/styles/theme.css`, `src/hooks/useTheme.ts`
- 의존성: Task 002
- 하위 작업: Task 006-a (테마 CSS 변수 + WCAG 대비 유틸), Task 006-b (useTheme 훅)
- 구현 사항:
  - [x] `light` / `dark` / `system` 모드 전환 훅 구현
  - [x] `prefers-color-scheme` 미디어 쿼리 자동 감지
  - [x] 배경/텍스트/강조색/사용자 메시지 배경 CSS 변수 노출
  - [x] WCAG AA(4.5:1) 대비 검증 (자동 계산 유틸 추가)
  - [x] SSR 환경에서 hydration mismatch 방지 (초기값 `system` 고정)

#### ✅ Task 007: 통합 진입점 ClaudeChat 컴포넌트 조립 (Mock 모드)
- 관련 파일: `src/ClaudeChat.tsx`
- 의존성: Task 004, 005, 006
- 하위 작업: Task 007-a (Mock 어댑터), Task 007-b (ClaudeChat 통합), Task 007-c (examples/dev + v0.1.0 태깅 승인)
- 구현 사항:
  - [x] 위 컴포넌트들을 props 기반으로 조립
  - [x] `provider`/`apiEndpoint` 미주입 시 Mock 어댑터 자동 사용
  - [x] `"use client"` 지시어 선언 (Next.js App Router 호환)
  - [x] Mock 모드로 사용자 메시지 입력 → 가짜 응답 출력 플로우 동작
  - [x] **M1 v0.1 Alpha 태깅** (Git tag `v0.1.0`)

---

### Phase 3: LLM 어댑터 및 스트리밍 구현 (M2, 4주) — **M2 산출물**

#### ✅ Task 008: SSE 파서 및 공통 스트리밍 유틸 구현 (F-LLM-06 기반)
- 관련 파일: `src/lib/sse.ts`, `src/lib/sse.test.ts`
- 의존성: Task 003
- 구현 사항:
  - [x] Fetch 기반 SSE 파서 작성 (event/data 라인 처리)
  - [x] AbortController 통합으로 스트림 중단 지원
  - [x] 끊긴 청크/멀티라인 데이터 안전 처리
  - [x] Vitest 단위 테스트로 다양한 SSE 페이로드 검증
- ## 테스트 체크리스트
  - [x] Anthropic 형식 SSE 청크 파싱 테스트
  - [x] OpenAI `[DONE]` 종료 마커 테스트
  - [x] Gemini JSON streaming 청크 테스트
  - [x] AbortSignal 발생 시 즉시 종료 검증

#### ✅ Task 009: Claude(Anthropic) 어댑터 구현 (F-LLM-02)
- 관련 파일: `src/adapters/claude.ts`, `src/adapters/claude.test.ts`
- 의존성: Task 008
- 구현 사항:
  - [x] `/v1/messages` 호출 어댑터 구현
  - [x] 기본 모델 `claude-opus-4-7`, override 가능
  - [x] system 프롬프트 별도 필드로 매핑
  - [x] 이미지/PDF/텍스트 첨부 → content block 변환
  - [x] SSE 청크를 `ChatChunk`로 정규화
- ## 테스트 체크리스트
  - [x] Mock 서버로 정상 스트리밍 응답 시나리오 검증
  - [x] 401/429/500 오류를 `ChatError`로 변환 검증
  - [x] AbortController로 스트림 중단 시 cleanup 검증
  - [x] Playwright MCP로 Next.js 샘플 앱에서 E2E 검증

#### ✅ Task 010: ChatGPT(OpenAI) 어댑터 구현 (F-LLM-03)
- 관련 파일: `src/adapters/openai.ts`, `src/adapters/openai.test.ts`
- 의존성: Task 008
- 구현 사항:
  - [x] `/v1/chat/completions` 스트리밍 호출 구현
  - [x] 기본 모델 `gpt-4o`, role: system 매핑
  - [x] 이미지 첨부 → `image_url` content 변환
  - [x] PDF는 텍스트 추출 후 user message로 전달 (경고 onError 발생)
  - [x] `[DONE]` 종료 마커 처리
- ## 테스트 체크리스트
  - [x] Mock 서버로 delta 스트리밍 응답 검증
  - [x] PDF 첨부 시 텍스트 추출 fallback 동작 검증
  - [x] 토큰 사용량(`usage`)이 `onUsage` 콜백으로 노출되는지 검증

#### ✅ Task 011: Gemini(Google) 어댑터 구현 (F-LLM-04)
- 관련 파일: `src/adapters/gemini.ts`, `src/adapters/gemini.test.ts`
- 의존성: Task 008
- 구현 사항:
  - [x] `:streamGenerateContent` 호출 구현
  - [x] 기본 모델 `gemini-2.0-flash`, `systemInstruction` 매핑
  - [x] 이미지/PDF multimodal `inline_data` 변환
  - [x] JSON streaming 청크 누적 파싱
- ## 테스트 체크리스트
  - [x] 정상 스트리밍 응답 정규화 검증
  - [x] PDF 직접 전송 검증
  - [x] safetyRatings 차단 시 `ChatError`로 변환

#### ✅ Task 012: 공급자 팩토리 및 LLM 스트리밍 훅 구현 (F-LLM-01, F-LLM-05)
- 관련 파일: `src/adapters/index.ts`, `src/hooks/useLLMStream.ts`
- 의존성: Task 009, 010, 011
- 구현 사항:
  - [x] `createAdapter(provider)` 팩토리 구현
  - [x] `useLLMStream` 훅으로 메시지 전송/스트리밍 상태 관리
  - [x] React 19.2+ 환경에서 `useEffectEvent`로 props 변경 시 재연결 방지
  - [x] React 18 fallback (ref 기반 우회 패턴) 분기
  - [x] provider prop 변경 시 진행 중 스트리밍 자동 abort
  - [x] 시스템 프롬프트/maxTokens/temperature 공통 prop 노출
- ## 테스트 체크리스트
  - [x] React 18/19 양쪽 매트릭스 테스트 통과
  - [x] provider 전환 시 이전 스트림 abort 검증
  - [x] Playwright MCP로 3개 공급자 전환 시나리오 E2E 검증

#### ✅ Task 013: 통합 오류 처리 및 재시도 로직 (F-LLM-07)
- 관련 파일: `src/lib/error.ts`, `src/lib/retry.ts`
- 의존성: Task 012
- 구현 사항:
  - [x] HTTP 상태/에러 타입 → `ChatError` 매핑 테이블
  - [x] 사용자 친화적 한국어/영어 메시지 변환기
  - [x] 네트워크 오류 시 exponential backoff 최대 3회 재시도
  - [x] `onError` 콜백에 provider 정보 포함하여 전파
- ## 테스트 체크리스트
  - [x] 401/429/500 시나리오별 메시지 변환 검증
  - [x] 재시도 횟수·백오프 지연 검증
  - [x] 네트워크 단절 → 복구 시나리오 E2E 검증

#### Task 014: 마크다운 렌더링 및 Shiki 코드 블록 (F-MD-01, F-MD-02) — **우선순위**
- 관련 파일: `src/lib/markdown.ts`, `src/components/CodeBlock.tsx`, `src/components/AssistantMessage.tsx`
- 의존성: Task 004
- 구현 사항:
  - [ ] react-markdown + remark-gfm 통합
  - [ ] 헤딩/리스트/인용/표/링크/이미지/수평선 스타일 정의
  - [ ] 인라인 코드 monospace + 배경색
  - [x] Shiki lazy load(`import()`)로 번들 분리
  - [ ] 최소 20개 언어 지원 (JS/TS/Python/Java/Go/Rust/SQL 등)
  - [ ] "복사" 버튼 + 언어 라벨 표시
  - [ ] 긴 코드 블록 가로 스크롤
  - [ ] XSS 방지(`dangerouslySetInnerHTML` 미사용) 검증
- ## 테스트 체크리스트
  - [ ] GFM 표/체크박스 렌더 검증
  - [ ] 코드 복사 버튼 동작 검증
  - [ ] XSS 페이로드(`<script>` 등) 무력화 검증

#### Task 015: Next.js Route Handler 프록시 템플릿 작성 (F-LLM-05, 6.4.2)
- 관련 파일: `examples/nextjs-app/app/api/llm/route.ts`, `examples/nextjs-app/.env.example`, `examples/nextjs-app/app/chat/page.tsx`
- 의존성: Task 012
- 구현 사항:
  - [x] App Router용 `route.ts` 템플릿 (claude/openai/gemini 분기)
  - [x] Pages Router용 `pages/api/llm.ts` 템플릿 (README 안내)
  - [x] Express/Fastify용 백엔드 프록시 예제 (README 안내)
  - [x] 환경변수 로드 가이드 (`.env.example`)
  - [x] 사용 예시 페이지(`app/chat/page.tsx`)에서 RSC import 검증
- ## 테스트 체크리스트
  - [x] Playwright MCP로 Next.js 샘플 앱에서 3개 공급자 응답 수신 검증
  - [x] API 키가 클라이언트 번들에 포함되지 않는지 검증

#### Task 016: M2 Beta 통합 점검 및 v0.5 태깅
- 의존성: Task 008~015
- 구현 사항:
  - [x] 3개 공급자 통합 시나리오 회귀 테스트 (94 tests 통과)
  - [x] 번들 크기 측정 (gzip 4KB, Shiki dynamic import 분리)
  - [ ] **M2 v0.5 Beta 태깅** (Git tag `v0.5.0`) — 사용자 승인 대기

---

### Phase 4: 첨부파일·접근성·품질 강화 (M3, 2주) — **M3 산출물**

#### Task 017: 첨부파일 선택 및 미리보기 UI (F-ATT-01, F-ATT-02, F-ATT-03)
- 관련 파일: `src/components/Attachment.tsx`, `src/components/ChatInput.tsx`
- 의존성: Task 005
- 구현 사항:
  - [ ] 첨부 버튼 클릭/드래그 앤 드롭/클립보드 붙여넣기 지원
  - [ ] 이미지(PNG/JPG/GIF/WebP, 5MB) / 문서(PDF/TXT/MD, 10MB) 검증
  - [ ] MIME 타입 + 확장자 이중 검증 (보안)
  - [ ] 이미지 썸네일 / 문서 아이콘 미리보기
  - [ ] 전송 전 제거 버튼 제공
  - [ ] 허용 형식 prop으로 확장 가능

#### Task 018: 첨부파일 공급자별 정규화 전송 (F-ATT-04)
- 관련 파일: `src/lib/attachment.ts`, 각 어댑터
- 의존성: Task 017, Task 012
- 구현 사항:
  - [ ] base64 인코딩 유틸
  - [ ] 공급자별 지원 매트릭스 기반 자동 분기
  - [ ] PDF: Claude/Gemini 직접 전송, OpenAI 텍스트 추출 fallback
  - [ ] 미지원 형식은 `onError`로 명시적 통지
- ## 테스트 체크리스트
  - [ ] 이미지 base64 변환 정확도 검증
  - [ ] 공급자별 첨부 전송 통합 테스트
  - [ ] Playwright MCP로 드래그 앤 드롭 → 전송 E2E 검증

#### Task 019: 다크 모드 시각 마감 및 브랜드 커스터마이징 가이드
- 관련 파일: `src/styles/theme.css`, `docs/THEMING.md`
- 의존성: Task 006
- 구현 사항:
  - [ ] 라이트/다크 두 모드의 전 컴포넌트 시각 점검
  - [ ] CSS 변수 오버라이드 가이드 문서 작성
  - [ ] 브랜드 컬러 적용 예제 (3종 이상)
  - [ ] WCAG AA 자동 검증 스냅샷 추가

#### Task 020: 접근성(A11y) 강화 (5.2)
- 관련 파일: 전 컴포넌트
- 의존성: Phase 2~3
- 구현 사항:
  - [ ] Tab/Enter/Esc 키보드만으로 전체 기능 사용 검증
  - [ ] ARIA role/label/aria-live 속성 추가
  - [ ] 메시지 영역 `aria-live="polite"` 설정
  - [ ] axe-core 자동 검증 통합
  - [ ] 스크린 리더(NVDA/VoiceOver) 수동 검증 체크리스트

#### Task 021: 테스트 커버리지 80% 달성
- 관련 파일: `*.test.ts(x)`, `vitest.config.ts`
- 의존성: Phase 3 전체
- 구현 사항:
  - [ ] Vitest 커버리지 리포트 활성화
  - [ ] 어댑터/훅/컴포넌트 단위 테스트 보강
  - [ ] React 18 + 19 매트릭스 CI 구성
  - [ ] Playwright MCP E2E 시나리오 정리 (3 공급자 × 핵심 플로우)
  - [ ] 커버리지 80% 임계 통과 시 CI 그린
- ## 테스트 체크리스트
  - [ ] 정상 스트리밍 / 중단 / 에러 / 재시도 4종 시나리오
  - [ ] 첨부파일 전송 (이미지·PDF·텍스트) 시나리오
  - [ ] 테마 전환 + 마크다운 렌더 시나리오

#### Task 022: M3 RC 종합 점검 및 v0.9 태깅
- 의존성: Task 017~021
- 구현 사항:
  - [ ] 회귀 테스트 통과
  - [ ] 번들 크기/성능 KPI 재측정
  - [ ] **M3 v0.9 RC 태깅** (Git tag `v0.9.0`)

---

### Phase 5: 문서화·파일럿 적용·정식 릴리즈 (M4, 1주) — **M4 산출물**

#### Task 023: 사용자 문서 및 API 레퍼런스 작성
- 관련 파일: `README.md`, `docs/USAGE.md`, `docs/API.md`, `docs/MIGRATION.md`, `CHANGELOG.md`
- 의존성: Phase 4
- 구현 사항:
  - [ ] 설치 가이드 (`git+ssh` 방식, 버전 고정)
  - [ ] Quick Start (10분 내 첫 메시지)
  - [ ] Props/타입 전체 레퍼런스
  - [ ] Next.js App Router/Pages Router 가이드
  - [ ] 공급자별 기능 매트릭스 문서화
  - [ ] FAQ 및 트러블슈팅
  - [ ] 모든 문서는 한국어 우선 (영문 보조)

#### Task 024: 사내 파일럿 프로젝트 적용 (Next.js 1개 이상)
- 관련 파일: 사내 파일럿 레포(별도)
- 의존성: Task 023
- 구현 사항:
  - [ ] 후보 프로젝트 1~2건 선정 및 통합 PR 작성
  - [ ] 통합 코드량 20줄 이내 KPI 검증
  - [ ] 첫 응답 지연 2초 이하 KPI 측정
  - [ ] 피드백 수집 및 핫픽스 반영

#### Task 025: 릴리즈 프로세스 자동화 및 v1.0 GA 태깅
- 관련 파일: `.github/workflows/release.yml`, `CHANGELOG.md`
- 의존성: Task 023, 024
- 구현 사항:
  - [ ] GitHub Actions로 태그 push 시 dist 빌드 검증
  - [ ] CHANGELOG 자동 생성 (Conventional Commits)
  - [ ] Git tag `v1.0.0` 생성 및 GitHub Releases 노트 작성
  - [ ] Slack `#claude-chat-release` 공지 템플릿 준비
  - [ ] **M4 v1.0 GA 정식 릴리즈**

---

### Phase 6: 성능 최적화 및 확장 기능 (M5, 추후)

#### Task 026: 가상 스크롤 도입 (5.1)
- 의존성: M4 GA
- 구현 사항:
  - [ ] 메시지 1000건 이상에서 60fps 유지
  - [ ] react-virtuoso 또는 자체 구현 비교 후 채택
  - [ ] 자동 스크롤·스크롤 위치 보존과의 호환 검증

#### Task 027: LaTeX 수식 지원 (F-MD-03)
- 의존성: Task 014
- 구현 사항:
  - [ ] KaTeX 기반 인라인/블록 수식 렌더
  - [ ] 옵션 plugin으로 분리하여 번들 영향 최소화

#### Task 028: 토큰 사용량 onUsage 표준화 및 비용 추적 가이드
- 의존성: Task 012
- 구현 사항:
  - [ ] 3개 공급자 사용량 응답 정규화
  - [ ] 공급자별 요금 비교 문서 갱신

#### Task 029: 단일 파일 추출(하이브리드 사용) 모드 (7.5)
- 의존성: M4 GA
- 구현 사항:
  - [ ] 마크다운/Shiki 의존 제거 옵션 빌드 산출물 제공
  - [ ] 복사-붙여넣기용 단일 `ClaudeChat.tsx` 생성 스크립트

---

## KPI 추적 대시보드

| KPI | 목표 | 측정 시점 | 현재 |
| --- | --- | --- | --- |
| 설치 시간 | ≤ 10분 | M4 파일럿 | — |
| 통합 코드량 | ≤ 20줄 | M4 파일럿 | — |
| 번들 크기 (gzip) | ≤ 50KB | M2/M3 CI | **4KB** (v0.5.0, Shiki dynamic import 분리) |
| 첫 응답 지연 | ≤ 2초 | M2 이후 | **< 500ms** (mock 서버 기준, v0.5.0) |
| 사내 채택률 | ≥ 5개 (6개월) | M4 + 6개월 | — |
| 테스트 커버리지 | ≥ 80% | M3 CI | 94 tests / 15 suites (v0.5.0) |

---

## 의존성 다이어그램 (요약)

```
Phase 1 (001 → 002 → 003)
   ↓
Phase 2 (004,005,006 병렬 → 007 통합) ──► M1 v0.1
   ↓
Phase 3 (008 → 009,010,011 병렬 → 012 → 013,014,015 병렬 → 016) ──► M2 v0.5
   ↓
Phase 4 (017 → 018, 019, 020, 021 병렬 → 022) ──► M3 v0.9
   ↓
Phase 5 (023 → 024 → 025) ──► M4 v1.0 GA
   ↓
Phase 6 (026~029, 추후) ──► M5 v1.1+
```
