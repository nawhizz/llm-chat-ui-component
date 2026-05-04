import { useState } from 'react';
import { ClaudeChat } from '@/ClaudeChat';
import { mockSeed } from '@/lib/mock-messages';
import type { Theme } from '@/types';


/** 개발 서버 데모 앱 */
export function App() {
  const [theme, setTheme] = useState<Theme>('system');

  const themes: Theme[] = ['system', 'light', 'dark'];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {/* 데모 컨트롤 바 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          borderBottom: '1px solid #e5e7eb',
          fontSize: '0.875rem',
          flexShrink: 0,
        }}
      >
        <span style={{ fontWeight: 600 }}>LLM Chat UI Dev</span>
        <span style={{ color: '#9ca3af' }}>|</span>
        <span style={{ color: '#6b7280' }}>테마:</span>
        {themes.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTheme(t)}
            style={{
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              background: theme === t ? '#2563eb' : 'transparent',
              color: theme === t ? '#fff' : '#374151',
              cursor: 'pointer',
              fontSize: '0.8125rem',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ClaudeChat 컴포넌트 */}
      <div style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        <ClaudeChat
          apiEndpoint=""
          theme={theme}
          initialMessages={mockSeed}
          className="chat-full-height"
        />
      </div>
    </div>
  );
}
