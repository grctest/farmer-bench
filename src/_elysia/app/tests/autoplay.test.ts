import { describe, expect, test } from 'bun:test';
import {
  createRun,
  createSession,
  invokeBatch,
  runDispatcherNoopYear,
} from '../src/benchmark.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#autoplay]]
describe('dispatcher-backed autoplay', () => {
  test('reads the farm and advances a phase', async () => {
    const run = await createRun({ seed: 'guided-autoplay' });
    const session = createSession(run);

    const read = await invokeBatch(session, [
      { name: 'get_observation', args: {} },
    ]);
    expect(read[0]?.ok).toBe(true);

    const phase = session.run.state.clock.phase;
    const advanced = await invokeBatch(session, [
      { name: 'end_phase', args: {} },
    ]);
    expect(advanced[0]?.ok).toBe(true);
    expect(session.run.state.clock.phase).not.toBe(phase);
  });

  test('runs a full no-op year through the dispatcher', async () => {
    const result = await runDispatcherNoopYear('guided-autoplay-year');
    expect(result.steps).toBeGreaterThan(0);
    expect(result.finalHash.length).toBeGreaterThan(0);
  }, 120_000);
});
