// ChatInput - 사용자 입력 영역 컴포넌트
// textarea 기반 controlled 입력, Enter 전송, Shift+Enter 줄바꿈, 첨부·전송 버튼 포함

import { useState } from 'react';
import type { InputMode } from '@/types';
import styles from '@/styles/chat.module.css';

/** ChatInput Props */
export interface ChatInputProps {
  /** 메시지 전송 시 호출 */
  onSend: (text: string) => void;
  /** 전송 비활성 여부 */
  disabled?: boolean;
  /** 입력창 배치 모드 */
  mode?: InputMode;
  /** textarea placeholder 텍스트 */
  placeholder?: string;
  /** 첨부 버튼 클릭 시 콜백 (Phase 4에서 실제 구현) */
  onAttachClick?: () => void;
}

/** 사용자 입력 영역 컴포넌트 */
export function ChatInput({
  onSend,
  disabled = false,
  mode = 'fixed',
  placeholder = '메시지를 입력하세요...',
  onAttachClick,
}: ChatInputProps) {
  const [value, setValue] = useState('');

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue('');
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  }

  const modeClass = mode === 'fixed' ? styles.chatInputFixed : styles.chatInputInline;

  return (
    <div className={`${styles.chatInput} ${modeClass}`}>
      <div className={styles.chatInputInner}>
        <textarea
          className={styles.chatInputTextarea}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
        />
        <div className={styles.chatInputButtons}>
          <button
            type="button"
            className={styles.chatInputAttach}
            onClick={onAttachClick}
            aria-label="첨부 파일 추가"
            disabled={disabled}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M16.5 10.5L10 17C8.067 18.933 4.933 18.933 3 17C1.067 15.067 1.067 11.933 3 10L9.5 3.5C10.828 2.172 12.972 2.172 14.3 3.5C15.628 4.828 15.628 6.972 14.3 8.3L7.793 14.807C7.012 15.588 5.738 15.588 4.957 14.807C4.176 14.026 4.176 12.752 4.957 11.971L10.5 6.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className={styles.chatInputSend}
            onClick={handleSend}
            disabled={disabled || !value.trim()}
            aria-label="메시지 전송"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M17.5 2.5L9.5 10.5M17.5 2.5L12.5 17.5L9.5 10.5L2.5 7.5L17.5 2.5Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
