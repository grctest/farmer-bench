/** ProviderSemaphore contract tests: limits, queueing, and abort safety. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { ProviderSemaphore } from '../../../src/farmbench/runner/semaphore.ts';

// @lat: [[unit-runner#Runner unit tests#ProviderSemaphore]]
describe('ProviderSemaphore', () => {
  test('limits concurrent acquisitions and wakes waiters in order', async () => {
    const semaphore = new ProviderSemaphore(1);
    const first = await semaphore.acquire();
    expect(first).not.toBeNull();
    expect(semaphore.active).toBe(1);

    const order: number[] = [];
    const secondPromise = semaphore.acquire().then((release) => {
      order.push(2);
      return release;
    });
    const thirdPromise = semaphore.acquire().then((release) => {
      order.push(3);
      return release;
    });
    expect(semaphore.waiting).toBe(2);

    first?.();
    const second = await secondPromise;
    expect(second).not.toBeNull();
    expect(order).toEqual([2]);
    second?.();
    const third = await thirdPromise;
    expect(third).not.toBeNull();
    expect(order).toEqual([2, 3]);
    third?.();
    expect(semaphore.active).toBe(0);
  });

  test('release tokens are idempotent', async () => {
    const semaphore = new ProviderSemaphore(1);
    const release = await semaphore.acquire();
    expect(release).not.toBeNull();
    release?.();
    release?.();
    expect(semaphore.active).toBe(0);
    const again = await semaphore.acquire();
    expect(again).not.toBeNull();
    again?.();
  });

  test('abort before acquire returns null', async () => {
    const controller = new AbortController();
    controller.abort();
    const semaphore = new ProviderSemaphore(1, { signal: controller.signal });
    expect(await semaphore.acquire()).toBeNull();
    expect(semaphore.active).toBe(0);
  });

  test('abort while queued resolves null without consuming a slot', async () => {
    const controller = new AbortController();
    const semaphore = new ProviderSemaphore(1, { signal: controller.signal });
    const held = await semaphore.acquire();
    expect(held).not.toBeNull();

    const queued = semaphore.acquire();
    expect(semaphore.waiting).toBe(1);
    controller.abort();
    expect(await queued).toBeNull();
    expect(semaphore.waiting).toBe(0);
    expect(semaphore.active).toBe(1);

    held?.();
    expect(await semaphore.acquire()).toBeNull();
  });

  test('rejects invalid limits', () => {
    expect(() => new ProviderSemaphore(0)).toThrow(RangeError);
    expect(() => new ProviderSemaphore(-1)).toThrow(RangeError);
    expect(() => new ProviderSemaphore(1.5)).toThrow(RangeError);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ProviderSemaphore).not.toBeAny();
