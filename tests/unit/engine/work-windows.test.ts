/** Work windows: seeded smoke/lightning flags and consolidated assessment. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWorkWindowNight,
  assessWorkWindow,
  enableWorkWindows,
  workWindowAlerts,
  workWindowForDay,
} from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'window-tests';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[weather#Work windows]]
// @lat: [[unit-engine#Weather work windows]]
describe('weather work windows', () => {
  test('flags are deterministic by seed and day', () => {
    expect(workWindowForDay(SEED, 0, 100)).toEqual(
      workWindowForDay(SEED, 0, 100),
    );
    expect(workWindowForDay(SEED, 0, 100).smokeIndex).toBeGreaterThanOrEqual(0);
    expect(workWindowForDay(SEED, 0, 100).smokeIndex).toBeLessThanOrEqual(100);
  });

  test('flags vary by year index for the same seed and day', () => {
    expect(workWindowForDay(SEED, 0, 100)).not.toEqual(
      workWindowForDay(SEED, 1, 100),
    );
  });

  test('absent seam yields open windows without reasons', async () => {
    const state = await base();
    const windows = assessWorkWindow(state, true);
    expect(windows.spray.status).toBe('open');
    expect(windows.outdoor.status).toBe('open');
    expect(workWindowAlerts(state)).toHaveLength(0);
  });

  test('night pass caches flags and assessments reflect them', async () => {
    const state = await base();
    const next = advanceWorkWindowNight(
      enableWorkWindows(state),
      state.clock,
      SEED,
    );
    const expectedDay = state.clock.day === 365 ? 1 : state.clock.day + 1;
    expect(next.extendedSystems?.workWindow?.today.day).toBe(expectedDay);
    expect(next).not.toBe(state);
    const windows = assessWorkWindow(next, true);
    expect(['open', 'marginal', 'closed']).toContain(windows.spray.status);
    expect(() => buildObservation(next)).not.toThrow();
  });

  test('trafficability closes outdoor work independently of smoke', async () => {
    const state = await base();
    expect(assessWorkWindow(state, false).outdoor.status).toBe('closed');
    expect(assessWorkWindow(state, false).outdoor.reasons).toContain(
      'trafficability',
    );
  });

  test('work window tool is reachable', async () => {
    const run = await createRun({ seed: 'window-tools' });
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
    });
    expect(result.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(workWindowForDay).not.toBeAny();
expectTypeOf(assessWorkWindow).not.toBeAny();
