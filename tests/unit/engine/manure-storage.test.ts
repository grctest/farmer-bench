/** Manure storage: fill levels, hauling, export and on-farm composting. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceManureStorageNight,
  applyFinishedCompost,
  buildCompostPile,
  dailyManureKg,
  daysToFull,
  haulManure,
  manureAlerts,
  manureStorageFor,
  registerManureFacility,
  turnCompost,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { assertManureStorageMassConservation } from '../../../src/farmbench/engine/state/manure-invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'manure-tests';

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}
const FACILITY = 'MF-TEST';

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  return buildStartingState(catalog);
}

function registered(state: FarmState, capacity = 10_000): FarmState {
  const withHerdPool: FarmState = {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      manureKg: (herd.manureKg ?? 0) + 1_000,
    })),
  };
  const result = registerManureFacility(
    withHerdPool,
    FACILITY,
    'pit',
    capacity,
  );
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

function facilityLevel(state: FarmState): number {
  return manureStorageFor(state)?.facilities[0]?.levelKg ?? 0;
}

/** Accumulates several nights of generation for tests needing a usable level. */
function withLevel(state: FarmState, nights = 40): FarmState {
  let next = state;
  for (let index = 0; index < nights; index += 1) {
    next = {
      ...next,
      livestock: next.livestock.map((herd) => ({
        ...herd,
        manureKg: (herd.manureKg ?? 0) + 100,
      })),
    };
    next = advanceManureStorageNight(next, next.clock, SEED);
  }
  return next;
}

// @lat: [[environmental-systems#Manure storage and valorization]]
// @lat: [[unit-engine#Manure storage and valorization]]
describe('manure storage and valorization', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(manureStorageFor(state)).toBeUndefined();
    expect(manureAlerts(state)).toHaveLength(0);
    expect(advanceManureStorageNight(state, state.clock, SEED)).toBe(state);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('registration is bounded and validated', async () => {
    const state = registered(await base());
    expect(manureStorageFor(state)?.facilities[0]?.capacityKg).toBe(10_000);
    expect(registerManureFacility(state, FACILITY, 'pit', 100).ok).toBe(false);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('night generation is deterministic and fills the store', async () => {
    const state = registered(await base());
    expect(dailyManureKg(state)).toBeGreaterThan(0);
    const first = advanceManureStorageNight(state, state.clock, SEED);
    const second = advanceManureStorageNight(state, state.clock, SEED);
    expect(facilityLevel(first)).toBe(facilityLevel(second));
    expect(facilityLevel(first)).toBeGreaterThan(0);
    expect(daysToFull(first, FACILITY)).toBeGreaterThan(0);
    expect(() => assertStateInvariants(first)).not.toThrow();
  });

  test('overflow posts a fine and caps the level', async () => {
    const state = registered(await base(), 1);
    const filled = advanceManureStorageNight(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          manureStorage: {
            ...(manureStorageFor(state) ?? {
              facilities: [],
              windrows: [],
              hauls: [],
            }),
            facilities: [
              {
                ...(manureStorageFor(state)?.facilities[0] as NonNullable<
                  NonNullable<
                    NonNullable<FarmState['extendedSystems']>['manureStorage']
                  >['facilities'][number]
                >),
                levelKg: 1,
              },
            ],
          },
        },
      },
      state.clock,
      SEED,
    );
    expect(facilityLevel(filled)).toBeLessThanOrEqual(1);
    expect(
      filled.notices.some((notice) => notice.code === 'MANURE_OVERFLOW'),
    ).toBe(true);
    expect(filled.finance.cashCents).toBeLessThan(state.finance.cashCents);
  });

  test('sustained overflow keeps charging an ongoing duty', async () => {
    const state = registered(await base(), 1);
    const storage = manureStorageFor(state);
    const facility = storage?.facilities[0];
    if (storage === undefined || facility === undefined) {
      throw new TypeError('no facility');
    }
    const full: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: [{ ...facility, levelKg: 1 }],
        },
      },
    };
    const first = advanceManureStorageNight(full, full.clock, SEED);
    const fed: FarmState = {
      ...first,
      livestock: first.livestock.map((item) => ({
        ...item,
        manureKg: (item.manureKg ?? 0) + 10,
      })),
    };
    const second = advanceManureStorageNight(fed, fed.clock, SEED);
    expect(second.finance.cashCents).toBeLessThan(first.finance.cashCents);
    expect(
      second.notices.filter((notice) => notice.code === 'MANURE_OVERFLOW'),
    ).toHaveLength(1);
  });

  test('overflow notice names the enabling tool', async () => {
    const state = registered(await base(), 1);
    const storage = manureStorageFor(state);
    const facility = storage?.facilities[0];
    if (storage === undefined || facility === undefined) {
      throw new TypeError('no facility');
    }
    const full: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: [{ ...facility, levelKg: 1 }],
        },
      },
    };
    const filled = advanceManureStorageNight(full, full.clock, SEED);
    const notice = filled.notices.find(
      (item) => item.code === 'MANURE_OVERFLOW',
    );
    expect(notice?.enablingTool).toBe('manage_manure');
  });

  test('mass conservation fails closed on missing ledger and sub-kg drift', async () => {
    const state = registered(await base(), 100);
    const storage = manureStorageFor(state);
    const facility = storage?.facilities[0];
    if (storage === undefined || facility === undefined) {
      throw new TypeError('no facility');
    }
    const withStorage = (
      levelDelta: number,
      dropLedger: boolean,
    ): FarmState => ({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: [{ ...facility, levelKg: facility.levelKg + levelDelta }],
          ...(dropLedger ? { massLedger: undefined } : {}),
        },
      },
    });
    expect(() =>
      assertManureStorageMassConservation(withStorage(0, false)),
    ).not.toThrow();
    expect(() =>
      assertManureStorageMassConservation(withStorage(0.5, false)),
    ).toThrow('manure storage mass is not conserved');
    expect(() =>
      assertManureStorageMassConservation(withStorage(0, true)),
    ).toThrow('manure storage mass ledger is missing');
  });

  test('haul reduces fill and charges freight', async () => {
    const state = registered(await base());
    const prepared = withLevel(state);
    const level = facilityLevel(prepared);
    expect(level).toBeGreaterThan(10);
    const cash = prepared.finance.cashCents;
    const hauled = haulManure(
      prepared,
      FACILITY,
      10,
      12,
      prepared.clock,
      false,
    );
    expect(hauled.ok).toBe(true);
    if (!hauled.ok) throw new TypeError('haul failed');
    expect(facilityLevel(hauled.state)).toBeLessThan(level);
    expect(hauled.state.finance.cashCents).toBeLessThan(cash);
    expect(
      haulManure(prepared, FACILITY, level + 500, 12, prepared.clock, false).ok,
    ).toBe(false);
  });

  test('export earns a provisional credit', async () => {
    const state = registered(await base());
    const prepared = withLevel(state);
    expect(facilityLevel(prepared)).toBeGreaterThan(10);
    const cash = prepared.finance.cashCents;
    const sold = haulManure(prepared, FACILITY, 10, 5, prepared.clock, true);
    expect(sold.ok).toBe(true);
    if (!sold.ok) throw new TypeError('sale failed');
    expect(
      (manureStorageFor(sold.state)?.hauls[0]?.revenueCents ?? 0) > 0,
    ).toBe(true);
    expect(sold.state.finance.cashCents).toBeGreaterThan(cash - 10_000);
  });

  test('compost cures after three turns and can be applied', async () => {
    let state = registered(await base());
    state = withLevel(state);
    expect(facilityLevel(state)).toBeGreaterThan(50);
    const built = buildCompostPile(state, FACILITY, 50, state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('pile failed');
    const windrowId = built.data.id;
    expect(turnCompost(built.state, windrowId, built.state.clock).ok).toBe(
      false,
    );
    let withTurns = built.state;
    const fieldId = withTurns.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    expect(
      applyFinishedCompost(withTurns, windrowId, fieldId, withTurns.clock).ok,
    ).toBe(false);
    for (let turn = 0; turn < 3; turn += 1) {
      const later = {
        ...withTurns,
        clock: clockOn(
          withTurns.clock.yearIndex,
          withTurns.clock.day + 7 * (turn + 1),
          withTurns.clock.phase,
        ),
      };
      const turned = turnCompost(later, windrowId, later.clock);
      expect(turned.ok).toBe(true);
      if (!turned.ok) throw new TypeError('turn failed');
      withTurns = turned.state;
    }
    const mature = {
      ...withTurns,
      clock: clockOn(
        withTurns.clock.yearIndex,
        withTurns.clock.day + 60,
        withTurns.clock.phase,
      ),
    };
    const cured = advanceManureStorageNight(mature, mature.clock, SEED);
    expect(manureStorageFor(cured)?.windrows[0]?.cured).toBe(true);
    const applied = applyFinishedCompost(
      cured,
      windrowId,
      fieldId,
      cured.clock,
    );
    expect(applied.ok).toBe(true);
    if (applied.ok) {
      expect(manureStorageFor(applied.state)?.windrows).toHaveLength(0);
    }
    expect(() => assertStateInvariants(cured)).not.toThrow();
  });

  test('alerts feed the daily observation', async () => {
    let state = registered(await base(), 20);
    for (let day = 0; day < 5; day += 1) {
      state = advanceManureStorageNight(state, state.clock, SEED);
    }
    expect(manureAlerts(state).length).toBeGreaterThan(0);
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('manure:'),
      ),
    ).toBe(true);
  });

  test('invariants reject malformed facilities', async () => {
    const state = registered(await base());
    const invalid = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          ...(manureStorageFor(state) as NonNullable<
            FarmState['extendedSystems']
          >['manureStorage']),
          facilities: [
            {
              ...(manureStorageFor(state)?.facilities[0] as NonNullable<
                NonNullable<
                  NonNullable<FarmState['extendedSystems']>['manureStorage']
                >['facilities'][number]
              >),
              levelKg: 99_999,
            },
          ],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('manure tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'manure-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_manure', {
      action: 'haul',
      facilityId: 'NO-SUCH',
      kg: 10,
      distanceKm: 5,
    });
    expect(bad.code).toBe('NOT_FOUND');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(registerManureFacility).not.toBeAny();
expectTypeOf(advanceManureStorageNight).not.toBeAny();
expectTypeOf(daysToFull).not.toBeAny();
