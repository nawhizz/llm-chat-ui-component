import { describe, it, expect } from 'vitest';
import { createMessage } from './message';

describe('createMessage', () => {
  it('id, role, content, timestamp 필드를 반환한다', () => {
    const msg = createMessage('user', '안녕하세요');
    expect(msg.id).toBeTypeOf('string');
    expect(msg.id.length).toBeGreaterThan(0);
    expect(msg.role).toBe('user');
    expect(msg.content).toBe('안녕하세요');
    expect(msg.timestamp).toBeTypeOf('number');
  });

  it('attachments 미전달 시 undefined를 반환한다', () => {
    const msg = createMessage('assistant', '안녕');
    expect(msg.attachments).toBeUndefined();
  });

  it('attachments 전달 시 그대로 포함한다', () => {
    const attachment = {
      id: 'att-1',
      kind: 'text' as const,
      mimeType: 'text/plain',
      filename: 'hello.txt',
      size: 5,
      data: 'hello',
    };
    const msg = createMessage('user', '파일 첨부', [attachment]);
    expect(msg.attachments).toHaveLength(1);
    expect(msg.attachments![0].id).toBe('att-1');
  });

  it('ChatError가 instanceof로 식별 가능하다', async () => {
    const { ChatError } = await import('@/adapters/types');
    const err = new ChatError('network', '연결 실패', 'claude', true);
    expect(err instanceof ChatError).toBe(true);
    expect(err instanceof Error).toBe(true);
    expect(err.name).toBe('ChatError');
  });
});
