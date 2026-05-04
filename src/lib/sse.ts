// sse.ts - 공급자 중립 SSE(Server-Sent Events) 파서 유틸리티
// fetch Response.body ReadableStream을 SseEvent로 yield하는 async generator

/** SSE 단일 이벤트 */
export interface SseEvent {
  /** 이벤트 타입 (event: 필드) */
  event?: string;
  /** 데이터 페이로드 (data: 필드, 멀티라인은 \n으로 join) */
  data: string;
}

/**
 * fetch Response.body를 읽어 SseEvent를 순서대로 yield한다.
 * AbortSignal로 스트림을 즉시 중단할 수 있다.
 */
export async function* parseSseStream(
  response: Response,
  signal?: AbortSignal,
): AsyncIterable<SseEvent> {
  if (!response.body) return;

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');

  // abort 시 reader를 즉시 cancel
  const onAbort = () => {
    void reader.cancel();
  };
  signal?.addEventListener('abort', onAbort, { once: true });

  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel();
        return;
      }

      const { done, value } = await reader.read();

      if (done) {
        // 스트림 종료 — 남은 버퍼 처리
        if (buffer.trim()) {
          const event = parseEventBlock(buffer);
          if (event) yield event;
        }
        break;
      }

      buffer += decoder.decode(value);

      // \n\n 또는 \r\n\r\n 구분자로 이벤트 블록 분리
      const delimiter = buffer.includes('\r\n\r\n') ? '\r\n\r\n' : '\n\n';
      const parts = buffer.split(delimiter);

      // 마지막 불완전 청크는 버퍼에 보관
      buffer = parts.pop() ?? '';

      for (const block of parts) {
        if (!block.trim()) continue;
        const event = parseEventBlock(block);
        if (event) yield event;
      }
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
}

/** 단일 SSE 이벤트 블록 문자열을 SseEvent로 파싱 */
function parseEventBlock(block: string): SseEvent | null {
  const lines = block.split(/\r?\n/);
  let eventType: string | undefined;
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith(':')) {
      // 주석 라인 — 무시
      continue;
    } else if (line.startsWith('event:')) {
      eventType = line.slice('event:'.length).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trimStart());
    } else if (line === '') {
      continue;
    }
  }

  if (dataLines.length === 0) return null;

  return {
    ...(eventType !== undefined && { event: eventType }),
    data: dataLines.join('\n'),
  };
}
