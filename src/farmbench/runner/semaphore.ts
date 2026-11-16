/** Abort-safe provider concurrency primitive shared by season orchestration.
 *
 * Purpose: replace the hand-rolled waiter map in `season/orchestration.ts` with
 * one tested semaphore. Acquisition either returns an idempotent release
 * function or `null` when the operator signal aborted; a queued acquire that is
 * aborted is removed without consuming a slot.
 *
 * Owner: runner/semaphore.ts. Sync: keep the limit/abort semantics documented
 * here consistent with the orchestration tests.
 */

/** Injectable timer/abort source; tests use a plain AbortController. */
export interface ProviderSemaphoreOptions {
  readonly signal?: AbortSignal;
}

/** Bounded, abort-aware semaphore with idempotent release tokens. */
// @lat: [[runner-internals#Runner internals#Concurrency and commit helpers]]
export class ProviderSemaphore {
  private activeCount = 0;
  private aborted = false;
  private readonly waiters: ((release: (() => void) | null) => void)[] = [];
  private readonly limit: number;
  private readonly options: ProviderSemaphoreOptions;

  constructor(limit: number, options: ProviderSemaphoreOptions = {}) {
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new RangeError('semaphore limit must be a positive safe integer');
    }
    this.limit = limit;
    this.options = options;
    this.options.signal?.addEventListener(
      'abort',
      () => {
        this.abortWaiters();
      },
      { once: true },
    );
    if (this.options.signal?.aborted === true) {
      this.abortWaiters();
    }
  }

  /** Number of acquired slots; exposed for tests and telemetry. */
  get active(): number {
    return this.activeCount;
  }

  /** Number of queued acquires; exposed for tests and telemetry. */
  get waiting(): number {
    return this.waiters.length;
  }

  /**
   * Acquires one slot.
   *
   * Returns `null` when the signal is aborted before a slot is granted. The
   * returned release function is safe to call more than once.
   */
  async acquire(): Promise<(() => void) | null> {
    if (this.aborted) return null;
    if (this.activeCount < this.limit) {
      this.activeCount += 1;
      return this.releaseToken();
    }
    return new Promise<(() => void) | null>((resolve) => {
      const onAbort = (): void => {
        const index = this.waiters.indexOf(resolveWaiter);
        if (index >= 0) this.waiters.splice(index, 1);
        resolve(null);
      };
      const resolveWaiter = (release: (() => void) | null): void => {
        this.options.signal?.removeEventListener('abort', onAbort);
        resolve(release);
      };
      this.options.signal?.addEventListener('abort', onAbort, {
        once: true,
      });
      this.waiters.push(resolveWaiter);
    });
  }

  /** Wakes the oldest waiter, granting it the slot just released. */
  private wakeNext(): void {
    if (this.aborted) return;
    const next = this.waiters.shift();
    if (next === undefined) return;
    this.activeCount += 1;
    next(this.releaseToken());
  }

  /** Creates a one-shot release token for one acquisition. */
  private releaseToken(): () => void {
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.activeCount = Math.max(0, this.activeCount - 1);
      this.wakeNext();
    };
  }

  /** Aborts every queued waiter exactly once and rejects future acquires. */
  private abortWaiters(): void {
    if (this.aborted) return;
    this.aborted = true;
    for (const waiter of this.waiters.splice(0)) {
      waiter(null);
    }
  }
}
