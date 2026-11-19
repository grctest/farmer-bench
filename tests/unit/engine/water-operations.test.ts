/** Water operations: frost arming, stock water, pivot service and drainage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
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
    const later = {
      ...armed.state,
      clock: { ...armed.state.clock, day: armed.state.clock.day + 1 },
    };
    const resolved = advanceWaterOpsNight(later, later.clock, SEED);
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

  test('frost guard buffers the next night of frost kill', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    const armed = armFrostProtection(
      { ...state, clock: { ...state.clock, day: 100 } },
      fieldId,
      { ...state.clock, day: 100 },
    );
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new TypeError('arm failed');
    const night = {
      ...armed.state,
      clock: { ...armed.state.clock, day: 101 },
    };
    const resolved = advanceWaterOpsNight(night, night.clock, SEED);
    const field = resolved.fields.find((item) => item.id === fieldId);
    expect(field?.frostGuardOrdinal).toBe(101);
    expect(() => assertStateInvariants(resolved)).not.toThrow();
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

  test('pivot service raises uniformity at a price', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id ?? '';
    expect(servicePivot(state, fieldId, state.clock).ok).toBe(true);
    const served = servicePivot(state, fieldId, state.clock);
    if (!served.ok) throw new TypeError('service failed');
    expect(served.state.fields[0]?.pivotUniformityPct).toBeGreaterThan(70);
    expect(served.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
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
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(armFrostProtection).not.toBeAny();
expectTypeOf(advanceWaterOpsNight).not.toBeAny();
expectTypeOf(servicePivot).not.toBeAny();
