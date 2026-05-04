import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInput } from './ChatInput';

describe('ChatInput', () => {
  it('Enter 키로 onSend 호출', async () => {
    const onSend = vi.fn();
    render(<ChatInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox');

    await userEvent.type(textarea, '안녕하세요');
    await userEvent.keyboard('{Enter}');

    expect(onSend).toHaveBeenCalledWith('안녕하세요');
  });

  it('Shift+Enter는 줄바꿈 (onSend 미호출)', async () => {
    const onSend = vi.fn();
    render(<ChatInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox');

    await userEvent.type(textarea, '첫줄');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('빈 값 전송 차단', async () => {
    const onSend = vi.fn();
    render(<ChatInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox');

    await userEvent.type(textarea, '   ');
    await userEvent.keyboard('{Enter}');

    expect(onSend).not.toHaveBeenCalled();
  });

  it('전송 버튼 클릭으로 onSend 호출', async () => {
    const onSend = vi.fn();
    render(<ChatInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox');

    await userEvent.type(textarea, '버튼 전송');
    await userEvent.click(screen.getByRole('button', { name: '메시지 전송' }));

    expect(onSend).toHaveBeenCalledWith('버튼 전송');
  });

  it('disabled 상태에서 전송 버튼 비활성', () => {
    render(<ChatInput onSend={vi.fn()} disabled />);
    expect(screen.getByRole('button', { name: '메시지 전송' })).toBeDisabled();
  });

  it('빈 값일 때 전송 버튼 비활성', () => {
    render(<ChatInput onSend={vi.fn()} />);
    expect(screen.getByRole('button', { name: '메시지 전송' })).toBeDisabled();
  });

  it('전송 후 텍스트 초기화', async () => {
    const onSend = vi.fn();
    render(<ChatInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;

    await userEvent.type(textarea, '메시지');
    await userEvent.keyboard('{Enter}');

    expect(textarea.value).toBe('');
  });

  it('첨부 버튼 클릭 시 onAttachClick 호출', async () => {
    const onAttachClick = vi.fn();
    render(<ChatInput onSend={vi.fn()} onAttachClick={onAttachClick} />);

    await userEvent.click(screen.getByRole('button', { name: '첨부 파일 추가' }));

    expect(onAttachClick).toHaveBeenCalledOnce();
  });
});
