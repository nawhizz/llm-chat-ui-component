'use client';

// ClaudeChat 컴포넌트를 /api/llm 프록시와 연결하는 채팅 페이지
import { ClaudeChat } from '@your-org/claude-chat';
import '@your-org/claude-chat/styles';

export default function ChatPage() {
  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <ClaudeChat
        apiEndpoint="/api/llm"
        provider="claude"
        model="claude-opus-4-7"
      />
    </div>
  );
}
