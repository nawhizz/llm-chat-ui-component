import { describe, it, expect, vi } from 'vitest';
import { parseSseStream } from './sse';

/** 문자열 배열을 ReadableStream으로 변환하는 헬퍼 */
function makeStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

/** ReadableStream으로 mock Response 생성 */
function makeResponse(chunks: string[]): Response {
  return new Response(makeStream(chunks));
}

/** generator에서 모든 이벤트 수집 헬퍼 */
async function collectEvents(response: Response, signal?: AbortSignal) {
  const events = [];
  for await (const event of parseSseStream(response, signal)) {
    events.push(event);
  }
  return events;
}

describe('parseSseStream', () => {
  it('Anthropic 형식: event+data 파싱', async () => {
    const response = makeResponse([
      'event: content_block_delta\ndata: {"type":"text_delta","text":"Hello"}\n\n',
      'event: message_stop\ndata: {}\n\n',
    ]);

    const events = await collectEvents(response);

    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({
      event: 'content_block_delta',
      data: '{"type":"text_delta","text":"Hello"}',
    });
    expect(events[1]).toEqual({
      event: 'message_stop',
      data: '{}',
    });
  });

  it('OpenAI 형식: data only + [DONE] 마커 포함', async () => {
    const response = makeResponse([
      'data: {"choices":[{"delta":{"content":"Hi"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":" there"}}]}\n\n',
      'data: [DONE]\n\n',
    ]);

    const events = await collectEvents(response);

    expect(events).toHaveLength(3);
    expect(events[0].data).toBe('{"choices":[{"delta":{"content":"Hi"}}]}');
    expect(events[1].data).toBe('{"choices":[{"delta":{"content":" there"}}]}');
    expect(events[2].data).toBe('[DONE]');
    expect(events[0].event).toBeUndefined();
  });

  it('Gemini JSON 청크: 라인 단위 분리', async () => {
    const response = makeResponse([
      'data: {"candidates":[{"content":{"parts":[{"text":"안녕"}]}}]}\n\n',
      'data: {"candidates":[{"content":{"parts":[{"text":"하세요"}]},"finishReason":"STOP"}]}\n\n',
    ]);

    const events = await collectEvents(response);

    expect(events).toHaveLength(2);
    expect(JSON.parse(events[0].data).candidates[0].content.parts[0].text).toBe('안녕');
    expect(JSON.parse(events[1].data).candidates[0].finishReason).toBe('STOP');
  });

  it('멀티라인 data: \\n으로 join', async () => {
    const response = makeResponse([
      'data: line1\ndata: line2\ndata: line3\n\n',
    ]);

    const events = await collectEvents(response);

    expect(events).toHaveLength(1);
    expect(events[0].data).toBe('line1\nline2\nline3');
  });

  it('abort 시 즉시 중단 — reader.cancel() 호출', async () => {
    const controller = new AbortController();
    const cancelSpy = vi.fn().mockResolvedValue(undefined);

    // 느린 스트림 시뮬레이션 (절대 닫히지 않음)
    const stream = new ReadableStream<Uint8Array>({
      start(ctrl) {
        const encoder = new TextEncoder();
        ctrl.enqueue(encoder.encode('data: first\n\n'));
        // 이후 청크는 abort 후에도 오지 않음
      },
      cancel: cancelSpy,
    });
    const response = new Response(stream);

    const events: unknown[] = [];
    const promise = (async () => {
      for await (const event of parseSseStream(response, controller.signal)) {
        events.push(event);
        controller.abort(); // 첫 이벤트 후 abort
      }
    })();

    await promise;

    expect(cancelSpy).toHaveBeenCalled();
    expect(events).toHaveLength(1);
  });
});
