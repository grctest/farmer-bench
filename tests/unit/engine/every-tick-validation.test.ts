/** Every-tick validation: the cheap summary tier runs in every phase. */
import { describe, expect, test } from 'bun:test';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { assertSummaryInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  runTick,
  type TickSystem,
} from '../../../src/farmbench/engine/tick.ts';

// @lat: [[unit-engine#Engine unit tests#every-tick-validation]]
/** A system that silently inflates cash without a matching ledger posting. */
function corruptCashSystem(): TickSystem {
  return {
    name: 'climate',
    run: (state) => ({
      ...state,
      finance: { ...state.finance, cashCents: state.finance.cashCents + 1 },
    }),
  };
}

/** A post-scheduler system that corrupts a deep field-chemistry seam. */
function corruptPostSchedulerSystem(): TickSystem {
  return {
    name: 'agronomy',
    run: (state) => ({
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0 ? { ...field, weedSeedbank: 7 } : field,
      ),
    }),
  };
}

/** Advances a valid state to `target` phase with no systems, bounded to a day. */
function atPhase(
  state: FarmState,
  target: 'morning' | 'afternoon' | 'evening' | 'night',
): FarmState {
  let current = state;
  for (let step = 0; step < 4 && current.clock.phase !== target; step += 1) {
    current = runTick(current);
  }
  expect(current.clock.phase).toBe(target);
  return current;
}

describe('every-tick summary validation', () => {
  test('accepts the untouched starting state', async () => {
    const run = await createRun({ seed: 'every-tick-clean' });
    expect(() => assertSummaryInvariants(run.state)).not.toThrow();
  });

  test('rejects cash/ledger drift introduced on a day-phase tick', async () => {
    const run = await createRun({ seed: 'every-tick-cash' });
    for (const phase of ['morning', 'afternoon', 'evening'] as const) {
      const state = atPhase(run.state, phase);
      expect(() =>
        runTick(state, [corruptCashSystem()], undefined, undefined, {
          allowPartialSystems: true,
        }),
      ).toThrow(/ledger cash/);
    }
  });

  test('rejects cash/ledger drift even when the full hub is disabled', async () => {
    const run = await createRun({ seed: 'every-tick-bench' });
    expect(() =>
      runTick(run.state, [corruptCashSystem()], {}, undefined, {
        allowPartialSystems: true,
        validate: false,
      }),
    ).toThrow(/ledger cash/);
  });

  test('validate: false still skips the O(state) hub (benchmark path)', async () => {
    const run = await createRun({ seed: 'every-tick-hub' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('seed farm has no parcels');
    const duplicated = {
      ...run.state,
      land: {
        ...run.state.land,
        parcels: [parcel, { ...parcel }],
      },
    };
    // Duplicate ids now fail on the every-tick summary tier even without the
    // full hub.
    expect(() =>
      runTick(duplicated, [], {}, undefined, {
        allowPartialSystems: true,
        validate: false,
      }),
    ).toThrow(/duplicate/i);
    expect(() => runTick(duplicated)).toThrow(/duplicate/i);
    // A deep field-chemistry violation still needs the O(state) hub.
    const deepCorrupted = runTick(
      run.state,
      [corruptPostSchedulerSystem()],
      {},
      undefined,
      {
        allowPartialSystems: true,
        validate: false,
      },
    );
    expect(deepCorrupted.fields[0]?.weedSeedbank).toBe(7);
  });

  test('endPhase rejects drift on a day tick without waiting for Night', async () => {
    const run = await createRun({ seed: 'every-tick-facade' });
    expect(run.state.clock.phase).not.toBe('night');
    expect(() => endPhase(run, [corruptCashSystem()], ['climate'])).toThrow(
      /ledger cash/,
    );
  });

  test('summary tier rejects a negative finance counter', async () => {
    const run = await createRun({ seed: 'every-tick-negative' });
    const corrupted = {
      ...run.state,
      finance: { ...run.state.finance, debtCents: -1 },
    };
    expect(() => assertSummaryInvariants(corrupted)).toThrow(
      /negative or unsafe/,
    );
  });

  test('normal ticks pass through a full day', async () => {
    let run = await createRun({ seed: 'every-tick-normal' });
    const start = run.state.clock.ticks;
    for (let tick = 0; tick < 4; tick += 1) {
      run = endPhase(run);
    }
    expect(run.state.clock.ticks).toBe(start + 4);
  });

  test('benchmark ticks (validate: false) pass through a full day', async () => {
    let run = await createRun({ seed: 'every-tick-bench-day' });
    const start = run.state.clock.ticks;
    for (let tick = 0; tick < 4; tick += 1) {
      run = endPhase(run, undefined, undefined, { validate: false });
    }
    expect(run.state.clock.ticks).toBe(start + 4);
  });

  test('tick-end hub rejects a post-scheduler deep violation when validate is true', async () => {
    const run = await createRun({ seed: 'every-tick-post-scheduler' });
    expect(() =>
      runTick(run.state, [corruptPostSchedulerSystem()], {}, undefined, {
        allowPartialSystems: true,
        validate: true,
      }),
    ).toThrow(/weed seedbank/);
  });

  test('validateAlways rejects a post-scheduler deep violation on a day tick', async () => {
    const run = await createRun({
      seed: 'every-tick-validate-always',
      validateAlways: true,
    });
    expect(run.validateAlways).toBe(true);
    expect(run.state.clock.phase).not.toBe('night');
    expect(() =>
      endPhase(run, [corruptPostSchedulerSystem()], ['agronomy']),
    ).toThrow(/weed seedbank/);
  });

  test('Night close rejects a post-scheduler deep violation under the default cadence', async () => {
    const run = await createRun({ seed: 'every-tick-night-close' });
    const night = atPhase(run.state, 'night');
    expect(night.clock.phase).toBe('night');
    expect(() =>
      endPhase(
        { ...run, state: night },
        [corruptPostSchedulerSystem()],
        ['agronomy'],
      ),
    ).toThrow(/weed seedbank/);
  });
});
