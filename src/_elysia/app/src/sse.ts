// @lat: [[operator-dashboard#Operator dashboard#Server entry and HTTP#Streaming transport]]
export interface SseStreamOptions {
  readonly ringSize?: number;
  readonly heartbeatMs?: number;
  readonly maxQueuedBytes?: number;
  readonly onClose?: () => void;
}

interface RingEntry {
  readonly id: number;
  readonly frame: string;
}

const DEFAULT_RING_SIZE = 500;
const DEFAULT_HEARTBEAT_MS = 15_000;
const DEFAULT_MAX_QUEUED_BYTES = 2_097_152;

export class SseStream {
  readonly response: Response;

  private readonly ringSize: number;
  private readonly maxQueuedBytes: number;
  private readonly onClose: (() => void) | undefined;
  private readonly encoder = new TextEncoder();
  private readonly ring: RingEntry[] = [];
  private readonly beforeStart: string[] = [];
  private controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private nextId = 1;
  private lastId = 0;
  private closed = false;
  private closeNotified = false;

  constructor(options: SseStreamOptions = {}) {
    this.ringSize = options.ringSize ?? DEFAULT_RING_SIZE;
    this.maxQueuedBytes = options.maxQueuedBytes ?? DEFAULT_MAX_QUEUED_BYTES;
    this.onClose = options.onClose;
    const heartbeatMs = options.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
    const body = new ReadableStream<Uint8Array>(
      {
        start: (controller) => {
          this.controller = controller;
          for (const frame of this.beforeStart.splice(0)) {
            controller.enqueue(this.encoder.encode(frame));
          }
          if (this.closed) controller.close();
        },
        cancel: () => {
          this.closed = true;
          this.stopHeartbeat();
          this.notifyClose();
        },
      },
      {
        highWaterMark: this.maxQueuedBytes,
        size: (chunk) => chunk?.byteLength ?? 0,
      },
    );
    this.response = new Response(body, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
    if (heartbeatMs > 0) {
      this.heartbeat = setInterval(() => {
        this.write(': heartbeat\n\n');
      }, heartbeatMs);
      this.heartbeat.unref?.();
    }
  }

  get lastEventId(): number {
    return this.lastId;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  send(event: string, data: unknown, id?: number): number {
    if (this.closed) return this.lastId;
    const eventId = id ?? this.nextId;
    this.nextId = Math.max(this.nextId, eventId + 1);
    this.lastId = Math.max(this.lastId, eventId);
    const frame = `id: ${eventId}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    this.ring.push({ id: eventId, frame });
    while (this.ring.length > this.ringSize) this.ring.shift();
    this.write(frame);
    return eventId;
  }

  replayAfter(lastEventId: number): void {
    for (const entry of this.ring) {
      if (entry.id > lastEventId) this.write(entry.frame);
    }
  }

  close(event = 'stream_closed', data?: unknown): void {
    if (this.closed) return;
    if (data !== undefined) this.send(event, data);
    else this.send(event, { kind: event });
    this.end();
  }

  end(): void {
    if (this.closed) return;
    this.closed = true;
    this.stopHeartbeat();
    this.controller?.close();
    this.notifyClose();
  }

  private notifyClose(): void {
    if (this.closeNotified) return;
    this.closeNotified = true;
    this.onClose?.();
  }

  private write(frame: string): void {
    if (this.closed && this.controller === undefined) return;
    if (this.controller === undefined) {
      this.beforeStart.push(frame);
      return;
    }
    const desired = this.controller.desiredSize;
    if (desired !== null && desired < 0) {
      this.closed = true;
      this.stopHeartbeat();
      try {
        this.controller.close();
      } catch {
        // already closed
      }
      this.notifyClose();
      return;
    }
    try {
      this.controller.enqueue(this.encoder.encode(frame));
    } catch {
      this.closed = true;
      this.stopHeartbeat();
      this.notifyClose();
    }
  }

  private stopHeartbeat(): void {
    if (this.heartbeat !== undefined) {
      clearInterval(this.heartbeat);
      this.heartbeat = undefined;
    }
  }
}

export function parseLastEventId(
  request: Request,
  url: URL,
): number | undefined {
  const header = request.headers.get('last-event-id');
  const query = url.searchParams.get('lastEventId');
  const raw = header ?? query;
  if (raw === null || raw.length === 0) return undefined;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}
