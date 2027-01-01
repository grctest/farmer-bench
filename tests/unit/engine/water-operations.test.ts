/** Water operations: frost arming, stock water, pivot service and drainage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWaterOpsNight,
  armFrostProtection,
  checkStockWater,
  installTroughHeater,
  servicePivot,
  setDrainageOutlet,
  waterOpsAlerts,
  waterOpsFor,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'water-ops-tests';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[land-water#Water operations]]
// @lat: [[unit-engine#Water operations]]
describe('water operations', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(waterOpsFor(state).frostArms).toHaveLength(0);
    expect(waterOpsAlerts(state)).toHaveLength(0);
    expect(advanceWaterOpsNight(state, state.clock, SEED)).toEqual(state);
  });

  test('frost protection is armed then resolved at night', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const cash = state.finance.cashCents;
    const armed = armFrostProtection(state, fieldId, state.clock);
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new TypeError('arm failed');
    expect(armed.state.finance.cashCents).toBeLessThan(cash);
    expect(waterOpsFor(armed.state).frostArms[0]?.resolved).toBe(false);
    const night = {
      ...armed.state,
      clock: armed.state.clock,
    };
    const resolved = advanceWaterOpsNight(night, night.clock, SEED);
    expect(waterOpsFor(resolved).frostArms[0]?.resolved).toBe(true);
    expect(
      resolved.notices.some((n) => n.code === 'FROST_PROTECTION_RESULT'),
    ).toBe(true);
    expect(() => assertStateInvariants(resolved)).not.toThrow();
  });

  test('trough heaters make stock water deterministic and clear', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    const heated = installTroughHeater(state, herdId, state.clock);
    expect(heated.ok).toBe(true);
    if (!heated.ok) throw new TypeError('heater failed');
    const first = checkStockWater(
      heated.state,
      herdId,
      heated.state.clock,
      SEED,
    );
    const second = checkStockWater(
      heated.state,
      herdId,
      heated.state.clock,
      SEED,
    );
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.data).toEqual(second.data);
    }
    expect(
      waterOpsFor(first.ok ? first.state : heated.state).heatedTroughs,
    ).toContain(herdId);
  });

  test('heating an empty trough clears the outage gate and allows refilling', async () => {
    const run = await createRun({ seed: 'water-heater-refill' });
    const session = createSession(run);
    const herdId = session.run.state.livestock[0]?.id ?? '';
    const heater = await invokeTool(session, 'manage_water_ops', {
      action: 'heater',
      herdId,
    });
    expect(heater.code).toBe('OK');
    const herd = session.run.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(herd?.waterQuality?.heated).toBe(true);
    expect(herd?.waterQuality?.frozenFraction).toBe(0);
    expect(herd?.stockWaterClearDay).toBe(session.run.state.clock.day);
    const water = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      quantityL: 15,
    });
    expect(water.code).toBe('OK');
  });

  test('frost guard buffers the booked night of frost kill', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const clock = {
      ...state.clock,
      day: 100,
      ticks: (100 - 1) * 4,
    };
    const armed = armFrostProtection({ ...state, clock }, fieldId, clock);
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new TypeError('arm failed');
    const resolved = advanceWaterOpsNight(armed.state, clock, SEED);
    const field = resolved.fields.find((item) => item.id === fieldId);
    expect(field?.frostGuardOrdinal).toBe(100);
    expect(() => assertStateInvariants(resolved)).not.toThrow();
  });

  test('an arm is consumed only on its booked night, never a later one', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const armedClock = { ...state.clock, day: 100, ticks: (100 - 1) * 4 };
    const armed = armFrostProtection(
      { ...state, clock: armedClock },
      fieldId,
      armedClock,
    );
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new TypeError('arm failed');
    const missedClock = { ...state.clock, day: 101, ticks: (101 - 1) * 4 };
    const missed = { ...armed.state, clock: missedClock };
    const resolved = advanceWaterOpsNight(missed, missedClock, SEED);
    const field = resolved.fields.find((item) => item.id === fieldId);
    expect(field?.frostGuardOrdinal).toBeUndefined();
    expect(waterOpsFor(resolved).frostArms).toHaveLength(0);
  });

  test('resolved arms are pruned so the record cap cannot end a season', async () => {
    let state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    for (let day = 1; day <= 30; day += 1) {
      state = {
        ...state,
        clock: { ...state.clock, day, ticks: (day - 1) * 4 },
      };
      const armed = armFrostProtection(state, fieldId, state.clock);
      expect(armed.ok).toBe(true);
      if (!armed.ok) throw new TypeError('arm failed');
      state = advanceWaterOpsNight(armed.state, state.clock, SEED);
      expect(() => assertStateInvariants(state)).not.toThrow();
    }
    expect(waterOpsFor(state).frostArms.length).toBeLessThanOrEqual(1);
  });

  test('FB-11-02 a due frost arm resolves before the same Night agronomy gates', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const armed = armFrostProtection(state, fieldId, state.clock);
    if (!armed.ok) throw new TypeError('arm failed');
    const clock = { ...armed.state.clock, phase: 'night' as const };
    const next = createAgronomySystem().run(
      { ...armed.state, clock },
      { completedClock: clock, seed: SEED },
    );
    expect(waterOpsFor(next).frostArms[0]?.resolved).toBe(true);
    expect(
      next.fields.find((field) => field.id === fieldId)?.frostGuardOrdinal,
    ).toBe(clock.yearIndex * 365 + clock.day);
  });

  test('stock water check is seeded and bounded', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    const first = checkStockWater(state, herdId, state.clock, SEED);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('check failed');
    const second = checkStockWater(state, herdId, state.clock, SEED);
    if (second.ok) {
      expect(waterOpsFor(second.state).troughChecks[0]?.frozenFraction).toBe(
        waterOpsFor(first.state).troughChecks[0]?.frozenFraction,
      );
    }
  });

  test('pivot service raises uniformity to the maintained band at a price', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const clogged = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const served = servicePivot(clogged, fieldId, clogged.clock);
    if (!served.ok) throw new TypeError('service failed');
    expect(served.state.fields[0]?.pivotUniformityPct).toBe(68);
    expect(served.state.finance.cashCents).toBeLessThan(
      clogged.finance.cashCents,
    );
    // A dryland field with no irrigation system cannot be serviced into one.
    expect(servicePivot(state, fieldId, state.clock).ok).toBe(false);
  });

  test('drainage outlet requires a tiled field', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    expect(setDrainageOutlet(state, fieldId, 'controlled').ok).toBe(false);
    const tiled = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              drainage: {
                ...(field.drainage ?? {
                  acres: field.acres,
                  tileInstalled: true,
                  tile: null,
                  wetSpotFraction: 0,
                  waterwayFraction: 0,
                }),
              },
            }
          : field,
      ),
    } as FarmState;
    const controlled = setDrainageOutlet(tiled, fieldId, 'controlled');
    expect(controlled.ok).toBe(true);
    if (controlled.ok) {
      expect(controlled.state.fields[0]?.drainage?.outletControl).toBe(
        'controlled',
      );
    }
  });

  test('stock-water regressions: frozen refusal, empty refill, thaw, multi-day fill', async () => {
    const run = await createRun({ seed: '1', spatial: { gridEnabled: false } });
    const session = createSession(run);
    const clock = {
      ...session.run.state.clock,
      day: 279,
      ticks: (279 - 1) * 4,
    };
    session.run.state = {
      ...session.run.state,
      clock,
      paddocks: [
        {
          id: 'P-COLD',
          acres: 10,
          forageKgHa: 2_000,
          forageCeilingKgHa: 2_500,
          forageCeilingMaxKgHa: 2_500,
          restDays: 30,
          residualCm: 12,
          parasiteLoad: 0,
          fenceOk: true,
          waterHeated: false,
        },
      ],
    };
    const frozen = await invokeTool(session, 'check_rotation', {
      paddockId: 'P-COLD',
    });
    expect(frozen.code).toBe('WATER_FROZEN');
    expect(frozen.status).toBe('rejected');
    expect(frozen.harness).not.toBe(true);

    const herdId = session.run.state.livestock[0]?.id ?? '';
    session.run.state = {
      ...session.run.state,
      livestock: session.run.state.livestock.map((herd) =>
        herd.id === herdId ? { ...herd, waterReserveL: 0 } : herd,
      ),
    };
    const fill = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      quantityL: 100,
    });
    expect(fill.code).toBe('OK');

    const tooBig = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      quantityL: 1_000_000,
    });
    expect(tooBig.code).toBe('VALIDATION_ERROR');
    expect((tooBig.data as { reserveCapDays?: number }).reserveCapDays).toBe(7);

    const thaw = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      waterAction: 'thaw',
      herdId,
    });
    expect(thaw.code).toBe('OK');
    const thawedHerd = session.run.state.livestock.find(
      (herd) => herd.id === herdId,
    );
    expect(thawedHerd?.stockWaterClearDay).toBe(279);
    expect(thawedHerd?.waterQuality?.heated).not.toBe(true);

    const heater = await invokeTool(session, 'manage_water_ops', {
      action: 'heater',
      herdId,
    });
    expect(heater.code).toBe('OK');
    expect((heater.data as { costCents?: number }).costCents).toBe(3_500);
  });

  test('heater echoes cost and heats only the herd trough', async () => {
    const run = await createRun({
      seed: '1',
      spatial: { gridEnabled: false },
      livestockDetail: 'herd',
    });
    const session = createSession(run);
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const heater = await invokeTool(session, 'manage_water_ops', {
      action: 'heater',
      herdId: herd.id,
    });
    expect(heater.code).toBe('OK');
    expect((heater.data as { costCents?: number }).costCents).toBe(3_500);
    const heated = session.run.state.livestock.find(
      (item) => item.id === herd.id,
    );
    expect(heated?.waterQuality?.heated).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(armFrostProtection).not.toBeAny();
expectTypeOf(advanceWaterOpsNight).not.toBeAny();
expectTypeOf(servicePivot).not.toBeAny();
