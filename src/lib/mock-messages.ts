// mock-messages.ts - 개발 서버 시각 검증용 시드 메시지
import { createMessage } from '@/lib/message';

/** 개발/데모용 초기 메시지 시드 */
export const mockSeed = [
  createMessage('user', '안녕하세요! 이 라이브러리는 어떤 기능을 제공하나요?'),
  createMessage(
    'assistant',
    '안녕하세요! LLM Chat UI 컴포넌트 라이브러리입니다. Claude, OpenAI, Gemini 세 공급자를 단일 인터페이스로 추상화하여 `<ClaudeChat>` 컴포넌트 하나로 스트리밍 채팅을 구현할 수 있습니다.',
  ),
  createMessage('user', '다크 모드도 지원하나요?'),
  createMessage(
    'assistant',
    '네, 라이트/다크/시스템 세 가지 테마를 지원합니다. `theme` prop으로 설정하거나 우측 상단의 토글 버튼으로 실시간 전환할 수 있습니다. `prefers-color-scheme` 미디어 쿼리를 자동으로 감지합니다.',
  ),
  createMessage('user', '파일 첨부는 어떻게 되나요?'),
  createMessage(
    'assistant',
    '이미지(PNG/JPEG/GIF/WebP), PDF, 텍스트 파일을 지원합니다. 드래그앤드롭, 클릭 선택, 클립보드 붙여넣기로 첨부할 수 있으며 공급자별 지원 형식이 자동으로 정규화됩니다. Phase 4에서 완전히 구현될 예정입니다.',
  ),
];
