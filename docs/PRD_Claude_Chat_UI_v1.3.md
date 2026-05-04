# 제품 요구사항 문서 (PRD)
# LLM 채팅 UI 컴포넌트

> Claude · ChatGPT · Gemini 통합 지원 React 컴포넌트 모듈

| 항목 | 내용 |
| --- | --- |
| 버전 | 1.3 |
| 작성일 | 2026-04-19 |
| 변경 사항 | 다중 LLM 공급자 지원 |
| 배포 방식 | Private GitHub + Git 설치 |

---

## 1. 개요

### 1.1 배경

Claude.ai의 채팅 UI는 독특한 시각적 위계를 가진다. 사용자 메시지는 둥근 박스 안에 담겨 우측으로 정렬되고, Claude의 응답은 박스 없이 본문 그대로 렌더링된다. 이 비대칭 구조는 긴 AI 응답이 화면에 자연스럽게 녹아들게 하여 "읽기 중심"의 경험을 만든다.

다수의 내부 프로젝트에서 이런 스타일의 채팅 UI가 필요하지만, 매 프로젝트마다 처음부터 구현하는 것은 비효율적이며 스타일 일관성도 유지하기 어렵다. 본 프로젝트는 이를 해결하기 위한 재사용 가능한 React 컴포넌트 모듈을 정의한다.

### 1.2 목적

- Claude.ai 스타일의 비대칭 채팅 UI를 React 컴포넌트로 제공한다.
- Private GitHub 레포 기반으로 여러 프로젝트에서 한 줄 명령으로 설치·사용할 수 있게 한다.
- Claude, ChatGPT, Gemini 3개 주요 LLM API를 어댑터 패턴으로 내장하여 prop 하나로 공급자 전환 가능하게 한다.
- 마크다운·코드 블록·첨부파일·다크 모드를 기본 지원한다.

### 1.3 범위

**포함 (In-scope)**

- React 18+ 환경에서 동작하는 컴포넌트 라이브러리
- Claude(Anthropic), ChatGPT(OpenAI), Gemini(Google) API 연동 어댑터 내장 (스트리밍 포함)
- 공급자 전환을 위한 통합 추상화 레이어 (Provider-agnostic 메시지 모델)
- 마크다운 렌더링 및 코드 블록 문법 강조
- 이미지·PDF·텍스트 파일 첨부 기능 (공급자별 지원 범위 내)
- 라이트/다크 모드 테마 자동 전환 및 수동 설정
- Private GitHub 기반 배포 및 버전 관리 체계

**미포함 (Out-of-scope)**

- 서버 사이드 인증·사용자 관리 시스템
- 채팅 이력 영구 저장(DB) 기능 — 호스트 앱에서 구현
- 음성 입력·음성 응답 기능
- 다국어 UI 현지화 (v1은 한국어/영어만 지원)
- Claude·ChatGPT·Gemini 외 LLM 공급자(Mistral, Llama 등) 내장 지원 (향후 확장 가능하나 v1 범위 아님)

---

## 2. 타깃 사용자

### 2.1 1차 사용자: 개발자 (컴포넌트 소비자)

- 사내 프로덕트에 채팅 UI를 빠르게 붙여야 하는 React 개발자
- AI 기능을 프로토타이핑·사내 도구·고객 대응 도구에 얹고자 하는 엔지니어
- 디자인 시스템을 깊이 커스터마이징할 여유는 없지만 기본 품질은 타협할 수 없는 팀

### 2.2 2차 사용자: 최종 이용자

- 호스트 앱을 통해 컴포넌트를 직접 사용하는 일반 사용자
- Claude.ai와 유사한 UX에 익숙한 사용자 — 학습 곡선 최소화가 목표

---

## 3. 핵심 가치 및 성공 지표

### 3.1 핵심 가치

- **설치 마찰 최소화:** `npm install git+ssh://...` 한 줄로 완료
- **시각적 일관성:** Claude.ai의 레이아웃 규칙을 그대로 재현
- **공급자 독립성:** Claude·ChatGPT·Gemini 간 prop 한 줄 변경으로 전환 가능
- **즉시 실사용 가능:** API 키만 주입하면 동작하는 완성도
- **유지보수 효율:** 버전 업데이트가 모든 사용 프로젝트에 반영 가능

### 3.2 성공 지표 (KPI)

| 지표 | 설명 | 목표치 |
| --- | --- | --- |
| 설치 시간 | 레포 URL 획득 후 화면에 첫 메시지가 렌더링되기까지 | 10분 이내 |
| 통합 코드량 | 호스트 앱에서 작성해야 하는 최소 코드 줄수 | 20줄 이내 |
| 번들 크기 | gzip 압축 후 컴포넌트 본체 크기 (의존성 제외) | 50KB 이하 |
| 첫 응답 지연 | 사용자 메시지 전송부터 첫 토큰 렌더링까지 | 2초 이하 |
| 사내 채택률 | 출시 후 6개월 내 본 모듈을 사용하는 사내 프로젝트 수 | 5개 이상 |

---

## 4. 기능 요구사항

### 4.1 채팅 UI 레이아웃 (F-UI)

#### F-UI-01 비대칭 메시지 렌더링

- 사용자 메시지: 둥근 모서리 박스(radius 12px), 우측 정렬, 최대 폭 75%
- AI 응답 메시지: 박스 없음, 좌측 정렬, 본문 텍스트로 자연스럽게 렌더링
- 메시지 간 수직 간격 24px 유지

#### F-UI-02 입력창

- 화면 하단 고정 또는 inline 모드 선택 가능 (prop으로 제어)
- Shift+Enter로 줄바꿈, Enter로 전송
- 입력창 내부에 첨부파일 버튼 및 전송 버튼 배치

#### F-UI-03 자동 스크롤

- 새 메시지 도착 시 하단으로 자동 스크롤
- 사용자가 수동으로 위로 스크롤한 경우 자동 스크롤 일시 중단
- "맨 아래로 이동" 플로팅 버튼 표시

### 4.2 LLM 공급자 연동 (F-LLM)

#### F-LLM-01 공급자 선택

- `provider` prop으로 `"claude" | "openai" | "gemini"` 중 하나 선택 (기본값: `"claude"`)
- 런타임에 prop 변경으로 공급자 전환 가능 — 전환 시 진행 중인 스트리밍은 자동 중단
- 각 공급자별 어댑터는 공통 인터페이스(`LLMAdapter`)를 구현하여 호환성 보장

#### F-LLM-02 Claude 어댑터

- Anthropic Messages API (`/v1/messages`) 호출
- 모델 기본값: `claude-opus-4-7`, prop으로 override 가능
- 이미지·PDF·텍스트 첨부 모두 지원

#### F-LLM-03 ChatGPT 어댑터

- OpenAI Chat Completions API (`/v1/chat/completions`) 호출
- 모델 기본값: `gpt-4o` (사용자 지정 가능)
- 이미지 첨부 지원, PDF는 텍스트 추출 후 전송

#### F-LLM-04 Gemini 어댑터

- Google Generative Language API (`/v1beta/models/{model}:streamGenerateContent`) 호출
- 모델 기본값: `gemini-2.0-flash` (사용자 지정 가능)
- 이미지·PDF 첨부 지원 (Gemini의 multimodal 입력 활용)

#### F-LLM-05 공통 API 구조

- API 키는 prop 또는 환경변수로 주입 — 컴포넌트 내부 하드코딩 금지
- 모든 공급자에 대해 백엔드 프록시 구현 예제 제공 (Express, Fastify, Next.js Route Handler)
- 공급자별 차이를 추상화한 공통 메시지 모델(`ChatMessage`) 사용
- 시스템 프롬프트, `max_tokens`, `temperature` 등 주요 파라미터는 공통 prop으로 노출

#### F-LLM-06 스트리밍 응답

- 세 공급자 모두 SSE 기반 토큰 단위 스트리밍 수신
- 공급자별 이벤트 포맷 차이를 어댑터 내부에서 정규화하여 동일한 콜백으로 전달
- 토큰이 도착하는 대로 타이핑 효과로 점진적 렌더링
- 스트리밍 중단 버튼 제공 (AbortController 기반)
- React 19.2+ 환경에서는 `useEffectEvent` 훅으로 props 변경 시 불필요한 재연결 방지 (React 18에서는 ref 기반 우회 패턴 적용)

#### F-LLM-07 오류 처리

- 공급자별 오류 코드(HTTP 상태, 에러 타입)를 공통 `ChatError` 타입으로 변환
- API 오류(401, 429, 500 등)를 사용자 친화적 메시지로 변환
- 네트워크 단절 시 자동 재시도 (최대 3회, exponential backoff)
- `onError` 콜백 prop으로 호스트 앱에 오류 전파 — 공급자 정보 포함

### 4.3 마크다운 및 코드 블록 (F-MD)

#### F-MD-01 마크다운 렌더링

- GFM(GitHub Flavored Markdown) 표준 지원
- 헤딩, 리스트, 인용구, 표, 링크, 이미지, 수평선 지원
- 인라인 코드는 monospace 폰트 + 배경색 처리

#### F-MD-02 코드 블록

- Shiki 또는 highlight.js 기반 문법 강조
- 최소 20개 언어 지원 (JS, TS, Python, Java, Go, Rust, SQL 등)
- "복사" 버튼 기본 제공, 언어 라벨 표시
- 긴 코드 블록은 가로 스크롤 처리

#### F-MD-03 LaTeX 수식 (선택적)

- KaTeX 기반 인라인/블록 수식 렌더링 지원 (v1.1 이후)

### 4.4 첨부파일 지원 (F-ATT)

#### F-ATT-01 파일 선택

- 첨부 버튼 클릭 또는 드래그 앤 드롭 지원
- 클립보드 붙여넣기(Ctrl+V)로 이미지 첨부 지원

#### F-ATT-02 지원 파일 형식

- 이미지: PNG, JPG, GIF, WebP (최대 5MB)
- 문서: PDF, TXT, MD (최대 10MB)
- 기타 형식은 prop으로 허용 확장 가능

#### F-ATT-03 파일 미리보기

- 이미지는 썸네일 렌더링, 문서는 파일명 + 아이콘 표시
- 전송 전 제거 버튼 제공

#### F-ATT-04 API 전송 (공급자별 정규화)

- 이미지: 세 공급자 모두 base64 인코딩 후 각 API의 image 콘텐츠 블록으로 전송
- PDF: Claude·Gemini는 document/multimodal 입력으로 직접 전송, ChatGPT는 텍스트 추출 후 전송
- 파일 형식별 지원 여부를 어댑터 내부에서 자동 감지, 미지원 시 `onError`로 알림

### 4.5 다크 모드 및 테마 (F-THEME)

#### F-THEME-01 모드 전환

- `light` / `dark` / `system`(기본값) 세 가지 모드
- `system` 모드는 `prefers-color-scheme` 미디어 쿼리 자동 감지
- 런타임에 prop으로 변경 가능

#### F-THEME-02 CSS 변수 기반 커스터마이징

- 주요 색상(배경, 텍스트, 사용자 메시지 배경, 강조색)은 CSS 변수로 노출
- 호스트 앱에서 변수 오버라이드만으로 브랜드 컬러 적용 가능
- 색상 대비는 WCAG AA 기준(4.5:1) 이상 유지

---

## 5. 비기능 요구사항

### 5.1 성능

- 초기 렌더링: 100ms 이내
- 메시지 100개까지 스크롤 시 60fps 유지 (가상 스크롤은 v1.1 이후 고려)
- 번들 크기: 본체 50KB 이하 (gzip), 의존성 포함 200KB 이하

### 5.2 접근성

- 키보드만으로 모든 기능 사용 가능 (Tab, Enter, Esc)
- ARIA 속성으로 스크린 리더 호환
- 메시지 영역은 `aria-live="polite"`로 실시간 음성 안내 지원

### 5.3 호환성

**React 버전**

- **최소 요구:** React 18.0 이상
- **권장:** React 19.2 이상 (2025년 10월 안정화)
- 권장 근거: `useEffectEvent` 훅으로 스트리밍 중 props 변경 시 연결 재생성 이슈 해결 가능, React Server Components 공식 안정화로 Next.js App Router와의 통합 품질 향상
- React 18과 19 양쪽에서 동일한 공개 API 유지 — `peerDependencies`는 `"^18.0.0 || ^19.0.0"`으로 선언

**브라우저 및 프레임워크**

- 모던 브라우저: Chrome/Edge/Safari/Firefox 최신 2개 메이저 버전
- **Next.js 1급 지원:** App Router(13+) 및 Pages Router 양쪽 공식 지원
- SSR 환경과 호환 — 모든 클라이언트 전용 컴포넌트에 `"use client"` 선언
- Remix, Vite, CRA 등 다른 React 프레임워크에서도 동작
- TypeScript 타입 정의(`.d.ts`) 기본 포함

### 5.4 보안

- API 키는 절대 컴포넌트 번들에 포함되지 않음
- 권장 아키텍처: 호스트 앱의 백엔드 프록시를 통한 API 호출
- 마크다운 렌더링 시 XSS 방지 — `dangerouslySetInnerHTML` 직접 사용 금지
- 첨부파일 MIME 타입 및 확장자 이중 검증

---

## 6. 기술 아키텍처

### 6.1 기술 스택

| 영역 | 선택 기술 | 근거 |
| --- | --- | --- |
| 프레임워크 | React 18+ (19.2+ 권장) | useEffectEvent, RSC 안정화 활용 |
| 언어 | TypeScript | 타입 안정성 및 DX |
| 빌드 | Vite + tsup | ESM/CJS 동시 출력, 트리셰이킹 |
| 스타일링 | CSS Modules + CSS Variables | 외부 CSS 라이브러리 의존성 최소화 |
| 마크다운 | react-markdown + remark-gfm | 안전하고 확장성 있는 표준 라이브러리 |
| 코드 하이라이팅 | Shiki (lazy load) | VS Code 수준 품질, 번들 분리 가능 |
| API 클라이언트 | 어댑터 레이어 (fetch + SSE 직접 구현) | 공급자별 SDK 의존 회피, 번들 경량화 |
| 테스트 | Vitest + Testing Library | Vite 생태계 통합 |

### 6.2 컴포넌트 구조

```
src/
├── ClaudeChat.tsx          // 최상위 컴포넌트 (통합 진입점)
├── components/
│   ├── MessageList.tsx     // 메시지 목록 렌더링
│   ├── UserMessage.tsx     // 사용자 메시지 (박스형)
│   ├── AssistantMessage.tsx// AI 응답 (박스 없음)
│   ├── ChatInput.tsx       // 입력창 + 첨부
│   ├── CodeBlock.tsx       // 코드 블록 + 복사
│   └── Attachment.tsx      // 첨부파일 미리보기
├── hooks/
│   ├── useLLMStream.ts     // 공급자 독립 스트리밍 훅
│   └── useTheme.ts         // 테마 관리 훅
├── adapters/
│   ├── types.ts            // LLMAdapter 인터페이스 정의
│   ├── claude.ts           // Anthropic Messages API 어댑터
│   ├── openai.ts           // OpenAI Chat Completions 어댑터
│   ├── gemini.ts           // Google Generative Language 어댑터
│   └── index.ts            // 공급자 팩토리
├── lib/
│   ├── message.ts          // 공통 ChatMessage 모델
│   ├── sse.ts              // SSE 파서 (공통 유틸)
│   └── markdown.ts         // 마크다운 파서 설정
├── styles/
│   ├── theme.css           // CSS 변수 정의
│   └── chat.module.css     // 컴포넌트 스타일
└── index.ts                // public exports
```

### 6.3 공개 API (사용 예시)

**기본 사용: Claude**

```jsx
import { ClaudeChat } from '@your-org/claude-chat';

<ClaudeChat
  provider="claude"
  apiEndpoint="/api/llm"        // 백엔드 프록시 URL
  model="claude-opus-4-7"
  systemPrompt="You are a helpful assistant."
  theme="system"
/>
```

**공급자 전환: ChatGPT**

```jsx
<ClaudeChat
  provider="openai"
  apiEndpoint="/api/llm"
  model="gpt-4o"
/>
```

**공급자 전환: Gemini**

```jsx
<ClaudeChat
  provider="gemini"
  apiEndpoint="/api/llm"
  model="gemini-2.0-flash"
/>
```

**LLMAdapter 인터페이스 (내부 정의)**

```ts
interface LLMAdapter {
  readonly name: 'claude' | 'openai' | 'gemini';
  sendMessage(params: {
    messages: ChatMessage[];
    model: string;
    systemPrompt?: string;
    maxTokens?: number;
    temperature?: number;
    signal?: AbortSignal;
  }): AsyncIterable<ChatChunk>;
}
```

### 6.4 Next.js 통합 가이드

Next.js는 현재 React 생태계에서 가장 널리 사용되는 프레임워크이며, Route Handler를 통해 API 프록시를 프로젝트 내부에서 해결할 수 있다는 점에서 본 컴포넌트와 궁합이 매우 좋다. 따라서 Next.js를 단순 호환 대상이 아닌 1급 지원 환경(first-class target)으로 지정한다.

#### 6.4.1 App Router (Next.js 13+) 사용 예시

**라이브러리 내부: 클라이언트 컴포넌트 선언**

```tsx
// src/ClaudeChat.tsx (라이브러리 내부)
"use client";
import { useState } from 'react';
export function ClaudeChat(props) { /* ... */ }
```

**사용처: 서버 컴포넌트에서 그대로 import**

```tsx
// app/chat/page.tsx (서버 컴포넌트)
import { ClaudeChat } from '@your-org/claude-chat';

export default function ChatPage() {
  return <ClaudeChat apiEndpoint="/api/llm" />;
}
```

라이브러리에서 `"use client"`를 이미 선언하므로, 사용자는 서버 컴포넌트 안에서도 별도 설정 없이 import할 수 있다.

#### 6.4.2 API 프록시: Route Handler 템플릿

별도의 백엔드 서버 없이 Next.js 하나로 프론트엔드와 API 프록시를 모두 해결할 수 있다. API 키는 서버 환경변수로만 존재하며 클라이언트 번들에는 포함되지 않는다. 공급자별로 다른 키를 환경변수로 관리하며, 요청 본문의 `provider` 필드로 분기한다.

```ts
// app/api/llm/route.ts
export async function POST(req: Request) {
  const { provider, ...body } = await req.json();

  const config = {
    claude: {
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
    },
    openai: {
      url: 'https://api.openai.com/v1/chat/completions',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    },
    gemini: {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${body.model}:streamGenerateContent?key=${process.env.GEMINI_API_KEY}`,
      headers: {},
    },
  }[provider];

  const upstream = await fetch(config.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...config.headers },
    body: JSON.stringify(body),
  });

  return new Response(upstream.body, {
    headers: { 'Content-Type': 'text/event-stream' },
  });
}
```

#### 6.4.3 Pages Router 사용 시 주의사항

- Pages Router에서는 `"use client"` 지시어가 필요 없으며, 컴포넌트는 자동으로 클라이언트에서 렌더링된다.
- API 프록시는 `pages/api/llm.ts`에 일반 API Route로 구현
- SSR 시 hydration mismatch 방지를 위해 초기 메시지 상태는 빈 배열로 유지하고, `useEffect` 내에서만 브라우저 API(`localStorage` 등)에 접근

#### 6.4.4 SSR 환경에서 피해야 할 패턴

- 모듈 최상위 스코프에서 `window`, `document`, `localStorage`, `navigator` 직접 참조 금지
- 브라우저 전용 API는 반드시 `useEffect` 또는 이벤트 핸들러 내부에서만 호출
- 타사 라이브러리 중 SSR 미지원 패키지는 `next/dynamic`의 `ssr: false` 옵션으로 로드

#### 6.4.5 CSS 처리

- CSS Modules는 Next.js에서 네이티브 지원 — 별도 설정 불필요
- CSS 변수(`theme.css`)는 `globals.css`에 import하거나 `layout.tsx`에서 로드 권장

### 6.5 공급자별 기능 매트릭스

세 공급자는 API 구조와 기능 지원 범위가 서로 다르다. 본 컴포넌트는 공통 기능을 기본 지원하며, 공급자별 차이는 어댑터 내부에서 흡수하거나 호스트 앱에 명시적으로 알린다.

| 기능 | Claude | ChatGPT | Gemini |
| --- | --- | --- | --- |
| 기본 모델 | claude-opus-4-7 | gpt-4o | gemini-2.0-flash |
| SSE 스트리밍 | ○ | ○ | ○ |
| 이미지 입력 | ○ | ○ | ○ |
| PDF 직접 입력 | ○ | △ (텍스트 추출) | ○ |
| 시스템 프롬프트 | ○ (별도 필드) | ○ (role: system) | ○ (systemInstruction) |
| 스트리밍 중단 | ○ | ○ | ○ |
| API 엔드포인트 | api.anthropic.com | api.openai.com | generativelanguage.googleapis.com |

> 범례: ○ 완전 지원, △ 부분 지원 또는 우회 구현

---

## 7. 배포 및 유지보수

### 7.1 배포 방식

Private GitHub 레포지토리에 소스를 호스팅하고, 사용처 프로젝트에서는 `package.json`의 `dependencies`에 Git URL을 직접 참조하여 설치한다.

**설치 명령**

```bash
npm install git+ssh://git@github.com:your-org/claude-chat.git#v1.0.0
```

또는 `package.json`에 다음과 같이 기록:

```json
"dependencies": {
  "@your-org/claude-chat": "git+ssh://git@github.com:your-org/claude-chat.git#v1.0.0"
}
```

### 7.2 버전 관리 (Semantic Versioning)

- **MAJOR:** 호환성 깨지는 변경 (prop 이름 변경, 제거 등)
- **MINOR:** 하위 호환 기능 추가
- **PATCH:** 버그 수정, 내부 리팩토링
- 모든 릴리즈는 Git tag로 기록 (예: v1.0.0, v1.1.0)
- 사용처는 tag 또는 branch 이름을 `#` 뒤에 명시하여 버전 고정

### 7.3 릴리즈 프로세스

1. 기능 개발 브랜치에서 작업 후 PR 생성
2. 리뷰 및 CI 통과 후 `main` 브랜치에 머지
3. `CHANGELOG.md` 업데이트 및 버전 번호 bump
4. Git tag 생성 및 push
5. 릴리즈 노트 작성 (GitHub Releases)
6. 사용 프로젝트에 공지 (Slack 채널 #claude-chat-release)

### 7.4 브랜치 전략

- **main:** 항상 배포 가능한 안정 버전
- **develop:** 다음 MINOR 버전 통합 브랜치
- **feature/\*:** 개별 기능 개발
- **hotfix/\*:** 긴급 패치

### 7.5 하이브리드 사용 지원

npm 설치 방식 외에도 단일 파일 복사-붙여넣기를 원하는 사용자를 위해, 주요 컴포넌트(`ClaudeChat.tsx`)는 최소한의 내부 의존성만 갖도록 설계한다. 마크다운·코드 하이라이팅 같은 외부 라이브러리가 필요한 기능은 plugin 구조로 분리하여, 기본 채팅 UI만 필요한 경우 단일 파일로도 추출 가능하게 한다.

---

## 8. 마일스톤

| 단계 | 버전 | 주요 산출물 | 기간 |
| --- | --- | --- | --- |
| M1 | v0.1 (Alpha) | UI 레이아웃, Mock 데이터 기반 렌더링 | 2주 |
| M2 | v0.5 (Beta) | 3개 공급자 어댑터(Claude/ChatGPT/Gemini) 구현, 스트리밍, 마크다운/코드 블록 | 4주 |
| M3 | v0.9 (RC) | 첨부파일, 다크 모드, 오류 처리, 테스트 커버리지 80% | 2주 |
| M4 | v1.0 (GA) | 문서화, 사내 파일럿 프로젝트 적용(Next.js 1개 이상 포함), 정식 릴리즈 | 1주 |
| M5 | v1.1 | 가상 스크롤, LaTeX 지원, 성능 최적화 | 추후 |

---

## 9. 리스크 및 대응

| 리스크 | 영향 | 대응 전략 |
| --- | --- | --- |
| LLM API 스펙 변경 | 특정 공급자 기능 동작 중단 | 어댑터 레이어로 변경 영향 국소화, 각 공급자별 CI 통합 테스트, 빠른 패치 릴리즈 |
| Git 설치 방식의 CI 속도 저하 | 빌드 시간 증가 | pre-built dist 브랜치 제공 또는 private npm registry 검토 |
| SSR 환경 호환성 이슈 | Next.js 등에서 hydration 오류 발생 | 라이브러리 내부 `"use client"` 선언, Next.js 샘플 프로젝트로 CI 테스트 |
| 번들 크기 증가 | 호스트 앱 로딩 성능 저하 | Shiki lazy load, plugin 분리, 번들 크기 CI 검사 |
| API 키 노출 사고 | 보안 사고, 비용 폭증 | 백엔드 프록시 아키텍처 강제, 문서 최상단 경고 |
| React 18/19 양립 복잡도 | 버전별 분기 코드로 유지보수 부담 | 버전 감지 유틸로 분기 최소화, CI에서 18/19 양쪽 매트릭스 테스트 |
| 공급자별 기능 비대칭 | 특정 공급자에서만 동작하는 기능 발생 | 공통 기능 위주로 API 설계, 공급자별 차이는 매트릭스 문서화 및 onError로 명시적 통지 |
| 공급자별 요금 체계 차이 | 예상치 못한 비용 발생 | 토큰 사용량 onUsage 콜백으로 노출, 공급자별 요금 비교 문서 제공 |

---

## 10. 부록

### 10.1 참고 자료

- Anthropic Messages API 공식 문서: <https://docs.claude.com>
- OpenAI Chat Completions API 공식 문서: <https://platform.openai.com/docs/api-reference/chat>
- Google Gemini API 공식 문서: <https://ai.google.dev/gemini-api/docs>
- Claude.ai 공식 채팅 UI (레퍼런스)
- react-markdown: <https://github.com/remarkjs/react-markdown>
- Shiki: <https://shiki.matsu.io>
- React 19.2 공식 릴리즈 노트: <https://react.dev/blog/2025/10/01/react-19-2>
- React 버전 아카이브: <https://react.dev/versions>
- Next.js Server Components: <https://nextjs.org/docs/app/building-your-application/rendering/server-components>
- Next.js Client Components: <https://nextjs.org/docs/app/building-your-application/rendering/client-components>
- Next.js Route Handlers: <https://nextjs.org/docs/app/building-your-application/routing/route-handlers>

### 10.2 용어

- **어댑터 패턴:** 공통 인터페이스로 서로 다른 시스템을 호환 가능하게 만드는 디자인 패턴
- **LLM:** Large Language Model, Claude·GPT·Gemini 등 대규모 언어 모델
- **SSE:** Server-Sent Events, 서버→클라이언트 단방향 스트리밍 프로토콜
- **GFM:** GitHub Flavored Markdown, 표·체크박스 등이 포함된 마크다운 확장
- **WCAG:** Web Content Accessibility Guidelines, 웹 접근성 국제 표준
- **SemVer:** Semantic Versioning, MAJOR.MINOR.PATCH 버전 체계

### 10.3 변경 이력

| 버전 | 일자 | 변경 내용 |
| --- | --- | --- |
| 1.0 | 2026-04-19 | 초안 작성 |
| 1.1 | 2026-04-19 | Next.js 1급 지원 격상, 6.4 Next.js 통합 가이드 신설, Route Handler 예시 추가, 마일스톤/리스크/참고자료 보강 |
| 1.2 | 2026-04-19 | React 버전 세분화 (최소 18+, 권장 19.2+), useEffectEvent 활용 명시, 18/19 양립 리스크 추가, React 19.2 공식 문서 참고자료 추가 |
| 1.3 | 2026-04-19 | 다중 LLM 공급자 지원(Claude/ChatGPT/Gemini) 어댑터 패턴 도입, 4.2 LLM 연동 섹션 전면 개편, 6.5 공급자별 기능 매트릭스 신설, 공급자별 리스크 및 참고자료 추가 |
