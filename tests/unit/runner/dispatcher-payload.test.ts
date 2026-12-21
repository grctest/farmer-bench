/** Dispatcher idempotency and payload limits. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Duplicate call IDs never repeat mutations; payload limits hold. */
// @lat: [[unit-runner#Runner unit tests#dispatcher idempotency and payload limits]]
describe('dispatcher idempotency and payload limits', () => {
  test('duplicate call IDs return the cached envelope without re-applying', async () => {
    const run = await createRun({ seed: 'idempotency-mutation-test' });
    const session = createSession(run);
    const scheduledBefore = session.run.state.scheduled.length;

    const args = {
      productId: 'corn',
      quantity: 100,
      priceCents: 100,
      expiresDay: 10,
    };
    const first = await invokeTool(
      session,
      'place_limit_order',
      args,
      'duplicate-call',
    );
    expect(first.code).toBe('OK');
    expect(session.run.state.scheduled).toHaveLength(scheduledBefore + 1);
    const afterFirst = session.run.state;

    const second = await invokeTool(
      session,
      'place_limit_order',
      args,
      'duplicate-call',
    );
    expect(second).toEqual(first);
    expect(session.run.state).toBe(afterFirst);
    expect(session.run.state.scheduled).toHaveLength(scheduledBefore + 1);
    expect(session.roundsUsed).toBe(1);
  });

  test('oversized payloads are rejected with PAYLOAD_TOO_LARGE', async () => {
    const run = await createRun({ seed: 'payload-limit-test' });
    const session = createSession(run);
    const oversized = { blob: 'x'.repeat(64 * 1024 + 1) };
    const result = await invokeTool(session, 'get_observation', oversized);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PAYLOAD_TOO_LARGE');
    expect(result.data).toMatchObject({ limit: 64 * 1024 });
  });

  test('payloads at the limit are not rejected for size', async () => {
    const run = await createRun({ seed: 'payload-boundary-test' });
    const session = createSession(run);
    const padding = 64 * 1024 - JSON.stringify({ blob: '' }).length - 1;
    const boundary = { blob: 'x'.repeat(Math.max(0, padding)) };
    const encoded = JSON.stringify(boundary).length;
    expect(encoded).toBeLessThanOrEqual(64 * 1024);
    const result = await invokeTool(session, 'get_observation', boundary);
    expect(result.code).not.toBe('PAYLOAD_TOO_LARGE');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
