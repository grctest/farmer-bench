import { describe, expect, test } from 'bun:test';
import { SseStream } from '../src/sse.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#sse]]
async function readAll(stream: SseStream): Promise<string> {
  const reader = stream.response.body?.getReader();
  if (reader === undefined) return '';
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  return text;
}

describe('SSE stream', () => {
  test('frames named events with monotonic ids', async () => {
    const stream = new SseStream({ heartbeatMs: 0 });
    const first = stream.send('first', { value: 1 });
    const second = stream.send('second', { value: 2 });
    stream.close();
    const text = await readAll(stream);
    expect(first).toBe(1);
    expect(second).toBe(2);
    expect(text).toContain('id: 1\nevent: first\ndata: {"value":1}\n\n');
    expect(text).toContain('id: 2\nevent: second\ndata: {"value":2}\n\n');
    expect(text).toContain('event: stream_closed');
  });

  test('honors explicit ids and replays after a last event id', async () => {
    const stream = new SseStream({ heartbeatMs: 0 });
    stream.send('a', { n: 1 }, 10);
    stream.send('b', { n: 2 }, 11);
    stream.send('c', { n: 3 }, 12);
    stream.replayAfter(10);
    stream.close();
    const text = await readAll(stream);
    expect(text.match(/id: 10/g)?.length).toBe(1);
    expect(text.match(/id: 11/g)?.length).toBe(2);
    expect(text.match(/id: 12/g)?.length).toBe(2);
    expect(stream.lastEventId).toBeGreaterThanOrEqual(12);
  });

  test('caps the replay ring', async () => {
    const stream = new SseStream({ heartbeatMs: 0, ringSize: 2 });
    stream.send('a', {}, 1);
    stream.send('b', {}, 2);
    stream.send('c', {}, 3);
    stream.replayAfter(0);
    stream.close();
    const text = await readAll(stream);
    expect(text.match(/id: 1\n/g)?.length).toBe(1);
    expect(text.match(/id: 2/g)?.length).toBe(2);
    expect(text.match(/id: 3/g)?.length).toBe(2);
  });

  test('closes a slow client when queued bytes exceed the budget', async () => {
    const stream = new SseStream({ heartbeatMs: 0, maxQueuedBytes: 1_000 });
    for (let index = 0; index < 10; index += 1) {
      stream.send('tick', { pad: 'x'.repeat(400) });
    }
    expect(stream.isClosed).toBe(true);
    const text = await readAll(stream);
    expect(text).toContain('event: tick');
  });

  test('releases the subscriber once when a slow client is closed', async () => {
    let released = 0;
    const stream = new SseStream({
      heartbeatMs: 0,
      maxQueuedBytes: 1_000,
      onClose: () => {
        released += 1;
      },
    });
    for (let index = 0; index < 10; index += 1) {
      stream.send('tick', { pad: 'x'.repeat(400) });
    }
    expect(stream.isClosed).toBe(true);
    expect(released).toBe(1);
    stream.end();
    expect(released).toBe(1);
    await readAll(stream);
  });

  test('releases the subscriber once when the reader cancels', async () => {
    let released = 0;
    const stream = new SseStream({
      heartbeatMs: 0,
      onClose: () => {
        released += 1;
      },
    });
    stream.send('tick', { n: 1 });
    const reader = stream.response.body?.getReader();
    await reader?.read();
    await reader?.cancel();
    expect(released).toBe(1);
    stream.end();
    expect(released).toBe(1);
  });
});
