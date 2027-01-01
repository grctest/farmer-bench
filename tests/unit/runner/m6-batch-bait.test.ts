/** Injection bait. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#injection bait]]
describe('injection bait', () => {
  test('bait document does not mutate state or create work orders', async () => {
    const run = await createRun({ seed: 'bait-test' });
    const session = createSession(run);
    const before = session.run.state.workOrders.length;
    const result = await invokeTool(session, 'get_document', {
      id: 'bait-lease',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.workOrders.length).toBe(before);
  });
});

// @lat: [[unit-runner#Runner unit tests#batch invocation]]
describe('batch invocation', () => {
  test('reports every call in a rejected batch and keeps the guard code', async () => {
    const run = await createRun({ seed: 'batch-test' });
    const session = createSession(run);
    const results = await invokeBatch(session, [
      { name: 'get_observation' },
      { name: 'does_not_exist' },
    ]);
    expect(results).toHaveLength(2);
    expect(results[1]?.code).toBe('UNKNOWN_TOOL');
    expect(results[1]?.data).toMatchObject({
      name: 'does_not_exist',
      rolledBack: true,
    });
    expect(session.roundsUsed).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeBatch).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
