/** Dispatcher scripted driver. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../../src/farmbench/engine/facade.ts';
import { bankruptcyReason } from '../../../src/farmbench/engine/scoring.ts';
import { createManagedRun } from '../../../src/farmbench/persistence/run-manager.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  runDispatcherNoopYear,
  runDispatcherNoopYears,
} from '../../../src/farmbench/runner/dispatcher-scripted.ts';

// @lat: [[unit-runner#Runner unit tests#dispatcher scripted driver]]
describe('dispatcher scripted driver', () => {
  test('completes a no-op year', async () => {
    const result = await runDispatcherNoopYear('dispatcher-noop');
    expect(result.steps).toBe(1460);
    expect(result.finalHash).toBeTruthy();
  });

  test('honours a day horizon instead of a whole crop year', async () => {
    const result = await runDispatcherNoopYears('dispatcher-horizon', 1, {
      horizonDays: 1,
    });
    expect(result.steps).toBe(4);
    expect(result.finalHash).toBeTruthy();
  }, 90_000);

  test('exposes terminal metadata in the result envelope', async () => {
    const result = await runDispatcherNoopYears(
      'dispatcher-terminal-metadata',
      1,
      { horizonDays: 1 },
    );
    expect(result.requestedSteps).toBe(4);
    expect(result.bankruptcyReason).toBeNull();
    expect(result.outcome).toBe('completed');
    expect(result.navBasis).toBe('holding');
  }, 90_000);

  test('persists per-phase snapshots through session persistence', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'dispatcher-persist-'));
    try {
      const run = await createRun({ seed: 'dispatcher-persist' });
      const opened = await createManagedRun(
        { dataDir },
        {
          provider: 'scripted',
          modelKey: 'local',
          runId: 'noop-persist',
          seed: 'dispatcher-persist',
          catalogHash: run.catalogHash,
          state: run.state,
          catalog: run.catalog,
        },
      );
      try {
        const result = await runDispatcherNoopYears('dispatcher-persist', 1, {
          horizonDays: 1,
          persistence: { runId: 'noop-persist', store: opened.store },
        });
        expect(result.steps).toBe(4);
        const snapshots = opened.store.listSnapshots('noop-persist');
        expect(snapshots.map((entry) => entry.tick)).toEqual([0, 1, 2, 3, 4]);
        expect(snapshots.map((entry) => entry.clock.phase)).toEqual([
          'morning',
          'afternoon',
          'evening',
          'night',
          'morning',
        ]);
        expect(bankruptcyReason(result.finalState ?? run.state)).toBeNull();
      } finally {
        await opened.close();
      }
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 90_000);

  test('exercises reflect and a bounded multi-day sleep', async () => {
    const run = await createRun({ seed: 'dispatcher-control-tools' });
    const session = createSession(run);
    expect((await invokeTool(session, 'end_phase', {})).ok).toBe(true);
    expect((await invokeTool(session, 'end_phase', {})).ok).toBe(true);
    const evening = await invokeTool(session, 'end_phase', { reflect: true });
    expect(evening.ok).toBe(true);
    expect(session.reflectionPhase).toBe(true);
    expect((await invokeTool(session, 'reflect', {})).ok).toBe(true);
    expect((await invokeTool(session, 'end_day', {})).ok).toBe(true);
    expect(session.reflectionPhase).toBe(false);

    const sleepRun = await createRun({ seed: 'dispatcher-control-sleep' });
    const sleeper = createSession(sleepRun);
    const slept = await invokeTool(sleeper, 'end_phase', {
      wake_in_days: 3,
      interrupt: 'none',
    });
    expect(slept.ok).toBe(true);
    expect(sleeper.run.state.clock.day).toBe(4);
    expect(sleeper.run.state.clock.phase).toBe('morning');
    expect(sleeper.run.state.clock.ticks).toBe(12);
  }, 120_000);

  test('matches direct-engine state after a no-op year', async () => {
    const seed = 'dispatcher-direct-parity';
    const dispatched = await runDispatcherNoopYear(seed);
    const run = await createRun({ seed });
    const session = createSession(run);
    for (let step = 0; step < 1460; step += 1) {
      session.run = endPhase(
        session.run,
        session.systems,
        session.expectedSystems,
      );
    }
    expect(snapshot(session.run).stateHash).toBe(dispatched.finalHash);
  }, 90_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(runDispatcherNoopYear).not.toBeAny();
expectTypeOf(runDispatcherNoopYears).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
