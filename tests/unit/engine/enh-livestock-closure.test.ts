/** Livestock husbandry closure: herd lifecycle invariants and poultry batch invariants. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { herdBreedingSpecies } from '../../../src/farmbench/engine/livestock-breeding.ts';
import {
  assessCopperRisk,
  colostrumStatus,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import {
  advanceHatcheryNight,
  advanceLayerProgramNight,
  layerProductionFactor,
  MAX_POULTRY_BATCHES,
  MOLT_COST_CENTS,
  placeChicks,
  poultryAlerts,
  registerPoultryCycle,
  setIncubatorEggs,
  setLayerLightProgram,
  startForcedMolt,
} from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertLivestock } from '../../../src/farmbench/engine/state/invariants-livestock.ts';
import type {
  FarmState,
  HerdState,
  PoultryBatchState,
} from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();
const HERD = 'H-001';
const SEED = 'enh-livestock-closure';

function base(): FarmState {
  return buildStartingState(catalog);
}

function register(state: FarmState, herdId = HERD): FarmState {
  const result = registerPoultryCycle(state, herdId);
  if (!result.ok) throw new TypeError(`register failed: ${result.code}`);
  return result.state;
}

function herd(state: FarmState, herdId = HERD): HerdState {
  const found = state.livestock.find((candidate) => candidate.id === herdId);
  if (found === undefined) throw new TypeError(`no herd ${herdId}`);
  return found;
}

function withBatches(
  state: FarmState,
  batches: readonly PoultryBatchState[],
): FarmState {
  const target = herd(state);
  const cycle = target.poultryCycle;
  if (cycle === undefined) throw new TypeError('no cycle');
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === target.id
        ? { ...candidate, poultryCycle: { ...cycle, batches } }
        : candidate,
    ),
  };
}

function finishedBatch(index: number): PoultryBatchState {
  return {
    id: `BATCH-FINISHED-${index}`,
    kind: 'broilers',
    phase: 'finish',
    eggsSet: 100,
    hatched: 80,
    birdCount: 0,
    setYearIndex: 0,
    setDay: 1,
    hatchYearIndex: 0,
    hatchDay: 22,
    placementYearIndex: 0,
    placementDay: 23,
  };
}

function incubatingBatch(index: number): PoultryBatchState {
  return {
    id: `BATCH-INCUBATING-${index}`,
    kind: 'layers',
    phase: 'incubating',
    eggsSet: 100,
    hatched: 0,
    birdCount: 0,
    setYearIndex: 0,
    setDay: 1,
  };
}

function poolBatches(state: FarmState): {
  readonly laying: readonly PoultryBatchState[];
} {
  const batches = herd(state).poultryCycle?.batches ?? [];
  return { laying: batches.filter((batch) => batch.phase === 'laying') };
}

/** Runs the hatch and rearing windows so a set batch becomes laying. */
function growToLaying(state: FarmState): FarmState {
  const batch = herd(state).poultryCycle?.batches.find(
    (candidate) => candidate.phase === 'incubating',
  );
  if (batch === undefined) throw new TypeError('no incubating batch');
  const hatchClock = clockAtTick(21 * 4 + 3);
  let next = advanceHatcheryNight(
    { ...state, clock: hatchClock },
    hatchClock,
    SEED,
  );
  const reared = herd(next).poultryCycle?.batches.find(
    (candidate) => candidate.id === batch.id,
  );
  if (reared?.phase !== 'rearing') {
    throw new TypeError('batch did not hatch to rearing');
  }
  const placed = placeChicks(next, HERD, batch.id, next.clock);
  if (!placed.ok) throw new TypeError(`placement failed: ${placed.code}`);
  next = placed.state;
  const layClock = clockAtTick(148 * 4 + 3);
  return advanceLayerProgramNight({ ...next, clock: layClock }, layClock);
}

// @lat: [[livestock#Poultry lifecycle and hatchery]]
describe('poultry incubator capacity', () => {
  test('finished batches no longer lock the incubator', () => {
    const state = register(base());
    const full = withBatches(
      state,
      Array.from({ length: MAX_POULTRY_BATCHES }, (_, index) =>
        finishedBatch(index),
      ),
    );
    const set = setIncubatorEggs(full, HERD, 100, full.clock);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new TypeError(set.code);
    const batches = herd(set.state).poultryCycle?.batches ?? [];
    expect(batches.filter((batch) => batch.phase === 'finish')).toHaveLength(0);
    expect(
      batches.filter((batch) => batch.phase === 'incubating'),
    ).toHaveLength(1);
    expect(() => assertLivestock(set.state)).not.toThrow();
  });

  test('simultaneously incubating batches still enforce the cap', () => {
    const state = register(base());
    const full = withBatches(
      state,
      Array.from({ length: MAX_POULTRY_BATCHES }, (_, index) =>
        incubatingBatch(index),
      ),
    );
    const set = setIncubatorEggs(full, HERD, 100, full.clock);
    expect(set.ok).toBe(false);
    if (set.ok) throw new TypeError('expected cap refusal');
    expect(set.code).toBe('VALIDATION_ERROR');
  });

  test('a set is never charged for eggs no batch can hold', () => {
    const state = register(base());
    const almost = withBatches(
      state,
      Array.from({ length: MAX_POULTRY_BATCHES - 1 }, (_, index) =>
        incubatingBatch(index),
      ),
    );
    const cash = almost.finance.cashCents;
    const set = setIncubatorEggs(almost, HERD, 1_000, almost.clock);
    expect(set.ok).toBe(false);
    if (set.ok) throw new TypeError('expected capacity refusal');
    expect(set.state.finance.cashCents).toBe(cash);
  });
});

// @lat: [[livestock#Poultry lifecycle and hatchery]]
describe('poultry layer program targeting', () => {
  function multiBatch(): FarmState {
    let state = register(base());
    const set = setIncubatorEggs(state, HERD, 100, state.clock);
    if (!set.ok) throw new TypeError(set.code);
    state = set.state;
    return growToLaying(state);
  }

  test('light with a batch id stamps only that batch', () => {
    const state = multiBatch();
    const laying = poolBatches(state).laying;
    expect(laying.length).toBeGreaterThanOrEqual(2);
    const second = laying[1];
    if (second === undefined) throw new TypeError('no second batch');
    const result = setLayerLightProgram(
      state,
      HERD,
      16,
      state.clock,
      second.id,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    const after = herd(result.state).poultryCycle?.batches ?? [];
    expect(
      after.find((batch) => batch.id === second.id)?.photoperiodHours,
    ).toBe(16);
    const others = after.filter(
      (batch) => batch.id !== second.id && batch.phase !== 'incubating',
    );
    expect(others.every((batch) => batch.photoperiodHours !== 16)).toBe(true);
  });

  test('light without a batch id reaches every eligible batch', () => {
    const state = multiBatch();
    const result = setLayerLightProgram(state, HERD, 15, state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    const eligible = (herd(result.state).poultryCycle?.batches ?? []).filter(
      (batch) => batch.phase === 'laying' || batch.phase === 'rearing',
    );
    expect(eligible.length).toBeGreaterThanOrEqual(2);
    expect(eligible.every((batch) => batch.photoperiodHours === 15)).toBe(true);
  });

  test('molt without a batch id refuses an ambiguous herd without charging', () => {
    const state = multiBatch();
    const cash = state.finance.cashCents;
    const result = startForcedMolt(state, HERD, state.clock);
    expect(result.ok).toBe(false);
    if (result.ok) throw new TypeError('expected batch requirement');
    expect(result.code).toBe('BATCH_REQUIRED');
    expect(result.state.finance.cashCents).toBe(cash);
  });

  test('molt with a batch id charges once and moves the herd count once', () => {
    const state = multiBatch();
    const laying = poolBatches(state).laying;
    const target = laying[1];
    if (target === undefined) throw new TypeError('no second batch');
    const cash = state.finance.cashCents;
    const result = startForcedMolt(state, HERD, state.clock, target.id);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError(result.code);
    expect(result.state.finance.cashCents).toBe(cash - MOLT_COST_CENTS);
    expect(herd(result.state).poultryCycle?.moltCount).toBe(1);
    const after = herd(result.state).poultryCycle?.batches ?? [];
    expect(after.find((batch) => batch.id === target.id)?.moltDay).toBe(
      state.clock.day,
    );
    expect(after.filter((batch) => batch.moltDay !== undefined)).toHaveLength(
      1,
    );
  });

  test('a second molt during recovery is refused without a charge', () => {
    const state = multiBatch();
    const laying = poolBatches(state).laying;
    const target = laying[0];
    if (target === undefined) throw new TypeError('no laying batch');
    const first = startForcedMolt(state, HERD, state.clock, target.id);
    if (!first.ok) throw new TypeError(first.code);
    const cash = first.state.finance.cashCents;
    const second = startForcedMolt(
      first.state,
      HERD,
      first.state.clock,
      target.id,
    );
    expect(second.ok).toBe(false);
    if (second.ok) throw new TypeError('expected molting guard');
    expect(second.code).toBe('ALREADY_MOLTING');
    expect(second.state.finance.cashCents).toBe(cash);
    expect(herd(second.state).poultryCycle?.moltCount).toBe(1);
  });

  test('an unknown batch id is rejected', () => {
    const state = multiBatch();
    expect(
      setLayerLightProgram(state, HERD, 16, state.clock, 'NO-BATCH').ok,
    ).toBe(false);
    expect(startForcedMolt(state, HERD, state.clock, 'NO-BATCH').ok).toBe(
      false,
    );
  });
});

// @lat: [[livestock#Poultry lifecycle and hatchery]]
describe('poultry registration keeps a mature flock productive', () => {
  test('the seeded laying batch is at point of lay, not day zero', () => {
    const state = register(base());
    const seeded = herd(state).poultryCycle?.batches[0];
    expect(seeded?.phase).toBe('laying');
    const now = state.clock.yearIndex * 365 + state.clock.day;
    const placed =
      (seeded?.placementYearIndex ?? 0) * 365 + (seeded?.placementDay ?? 0);
    expect(now - placed + (seeded?.ageOffsetDays ?? 0)).toBeGreaterThanOrEqual(
      126,
    );
    const factor = layerProductionFactor(herd(state), state.clock);
    expect(factor.layingHead).toBeGreaterThan(0);
    expect(factor.multiplier).toBeGreaterThan(0);
  });
});

// @lat: [[livestock#Herds]]
describe('herd lifecycle invariants over a three-year run', () => {
  test('head, cohorts and manure stay consistent without throwing', () => {
    let state = base();
    state = {
      ...state,
      runConfig: {
        ...state.runConfig,
        livestock: { detail: 'individual' as const },
      },
    };
    for (const [speciesId, head] of [
      ['beef_cow_calf', 20],
      ['dairy_cow', 6],
      ['sheep', 20],
      ['feedlot', 20],
    ] as const) {
      const bought = buyLivestock(state, { speciesId, head }, { catalog });
      expect(bought.code).toBe('OK');
      state = bought.state;
    }
    state = {
      ...state,
      livestock: state.livestock.map((candidate) => {
        const species = herdBreedingSpecies(candidate.speciesId);
        if (species === null) return candidate;
        return {
          ...candidate,
          breeding: { status: 'bred' as const, daysBred: 100, species },
        };
      }),
    };
    const system = createLivestockSystem(catalog.animals);
    const manureHigh = new Map(
      state.livestock.map((candidate) => [
        candidate.id,
        candidate.manureKg ?? 0,
      ]),
    );
    let sawCohorts = false;
    let sawBirth = false;
    let sawManureGrowth = false;
    let worstCohortOverHead = 0;
    let worstIndividualOverHead = 0;
    let worstCohortSlack = Number.POSITIVE_INFINITY;
    let manureDrops = 0;
    for (let day = 0; day < 3 * 365; day += 1) {
      for (let phase = 0; phase < 4; phase += 1) {
        state = runTick(state, [system], { seed: SEED }, undefined, {
          allowPartialSystems: true,
          validate: false,
        });
        assertLivestock(state);
        assertLedgerBalanced(state.ledger);
        for (const candidate of state.livestock) {
          const cohorts = candidate.cohorts ?? [];
          const cohortHead = cohorts.reduce(
            (sum, cohort) => sum + cohort.head,
            0,
          );
          if (cohorts.length > 0) {
            sawCohorts = true;
            worstCohortSlack = Math.min(
              worstCohortSlack,
              candidate.head - cohortHead,
            );
          }
          worstCohortOverHead = Math.max(
            worstCohortOverHead,
            cohortHead - candidate.head,
          );
          const activeIndividuals = (candidate.individuals ?? []).filter(
            (animal) =>
              animal.status === undefined || animal.status === 'active',
          ).length;
          worstIndividualOverHead = Math.max(
            worstIndividualOverHead,
            activeIndividuals - candidate.head,
          );
          const manure = candidate.manureKg ?? 0;
          if (!Number.isFinite(manure) || manure < 0) manureDrops += 1;
          const high = manureHigh.get(candidate.id) ?? 0;
          if (manure < high) manureDrops += 1;
          if (manure > high) sawManureGrowth = true;
          manureHigh.set(candidate.id, Math.max(high, manure));
          if ((candidate.movements ?? []).some((m) => m.kind === 'birth')) {
            sawBirth = true;
          }
          if (candidate.colostrum !== undefined) {
            const colostrum = candidate.colostrum;
            if (
              (colostrum.reserveL ?? 0) < 0 ||
              (colostrum.newborns ?? 0) < 0 ||
              (colostrum.calvesFed ?? 0) > (colostrum.newborns ?? 0)
            ) {
              throw new TypeError(
                `colostrum bookkeeping invalid on ${candidate.id}`,
              );
            }
          }
        }
      }
      // Keep the herd supplied so the run tests the lifecycle, not
      // starvation. The finance authority is unchanged: reserves are a
      // scenario input here, not a ledger write.
      state = {
        ...state,
        livestock: state.livestock.map((candidate) => ({
          ...candidate,
          feedReserveKg: Math.max(candidate.feedReserveKg ?? 0, 3_000),
          feedReserveValueCents: Math.max(
            candidate.feedReserveValueCents ?? 0,
            30_000,
          ),
          waterReserveL: Math.max(candidate.waterReserveL ?? 0, 5_000),
        })),
      };
      // Let open females cycle again so the three-year run covers repeated
      // calvings instead of a single gestation.
      state = {
        ...state,
        livestock: state.livestock.map((candidate) => {
          if (candidate.breeding?.status === 'bred' || candidate.head >= 30) {
            return candidate;
          }
          const species = herdBreedingSpecies(candidate.speciesId);
          if (species === null) return candidate;
          return {
            ...candidate,
            breeding: { status: 'bred' as const, daysBred: 0, species },
          };
        }),
      };
    }
    expect(sawCohorts).toBe(true);
    expect(sawBirth).toBe(true);
    expect(sawManureGrowth).toBe(true);
    expect(worstCohortOverHead).toBe(0);
    expect(worstCohortSlack).toBeGreaterThanOrEqual(0);
    expect(worstIndividualOverHead).toBeLessThanOrEqual(0);
    expect(manureDrops).toBe(0);
    // The run is a lifecycle test, not a starvation test: at least one herd
    // must still be alive with its cohorts consistent after three years.
    expect(
      state.livestock.reduce((sum, candidate) => sum + candidate.head, 0),
    ).toBeGreaterThan(0);
    for (const candidate of state.livestock) {
      expect(candidate.head).toBeGreaterThanOrEqual(0);
    }
  }, 180_000);
});

// @lat: [[unit-engine#Engine unit tests#Livestock husbandry closure]]
// @lat: [[livestock#Herds]]
describe('livestock husbandry safety invariants', () => {
  function diseased(state: FarmState): FarmState {
    return {
      ...state,
      livestock: state.livestock.map((candidate) =>
        candidate.id === HERD
          ? {
              ...candidate,
              disease: {
                pathogen: 'brucellosis',
                severity: 0.4,
                daysRemaining: 10,
                quarantined: true,
              },
            }
          : candidate,
      ),
    };
  }

  test('depopulate refuses a missing or zero head count without touching the herd', () => {
    const state = diseased(base());
    const before = herd(state);
    const cash = state.finance.cashCents;
    for (const args of [
      { action: 'depopulate', herdId: HERD, reason: 'test order' },
      { action: 'depopulate', herdId: HERD, head: 0, reason: 'test order' },
    ]) {
      const result = manageLivestock(state, args, { catalog });
      expect(result.code).toBe('VALIDATION_ERROR');
      const after = result.state.livestock.find(
        (candidate) => candidate.id === HERD,
      );
      expect(after?.head).toBe(before.head);
      expect(result.state.finance.cashCents).toBe(cash);
      expect(result.state.notices).toHaveLength(state.notices.length);
    }
  });

  test('depopulate removes exactly the ordered head and pays indemnity', () => {
    const state = diseased(base());
    const before = herd(state);
    const cash = state.finance.cashCents;
    const result = manageLivestock(
      state,
      { action: 'depopulate', herdId: HERD, head: 5, reason: 'test order' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const after = result.state.livestock.find(
      (candidate) => candidate.id === HERD,
    );
    expect(after?.head).toBe(before.head - 5);
    expect(result.state.finance.cashCents).toBeGreaterThan(cash);
    expect(() => assertLivestock(result.state)).not.toThrow();
    expect(() => assertLedgerBalanced(result.state.ledger)).not.toThrow();
  });

  test('depopulate removes the whole herd only with an explicit all flag', () => {
    const state = diseased(base());
    const result = manageLivestock(
      state,
      { action: 'depopulate', herdId: HERD, all: true, reason: 'test order' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.some((candidate) => candidate.id === HERD),
    ).toBe(false);
    expect(() => assertLedgerBalanced(result.state.ledger)).not.toThrow();
  });

  test('a future-dated birth stamp does not open the colostrum window', () => {
    const state = base();
    const stamped: HerdState = {
      ...herd(state),
      colostrum: {
        reserveL: 2,
        newborns: 1,
        lastBirthYearIndex: state.clock.yearIndex,
        lastBirthDay: state.clock.day + 1,
      },
    };
    expect(colostrumStatus(stamped, state.clock).windowOpen).toBe(false);
    const withStamp = {
      ...state,
      livestock: state.livestock.map((candidate) =>
        candidate.id === HERD ? stamped : candidate,
      ),
    };
    const fed = manageLivestock(
      withStamp,
      { action: 'give_colostrum', herdId: HERD, calves: 1 },
      { catalog },
    );
    expect(fed.code).toBe('VALIDATION_ERROR');
    expect(withStamp.livestock[0]?.colostrum?.reserveL).toBe(2);
  });

  test('a sheep alias gets the copper-free mineral recommendation', () => {
    const risk = assessCopperRisk({
      speciesId: 'ewe',
      productId: 'mineral-mix',
      quantityKg: 1,
      head: 10,
    });
    expect(risk.poisoned).toBe(true);
    expect(risk.recommendedProductId).toBe('sheep-mineral');
  });
});

expectTypeOf(registerPoultryCycle).not.toBeAny();
expectTypeOf(setIncubatorEggs).not.toBeAny();
expectTypeOf(setLayerLightProgram).not.toBeAny();
expectTypeOf(startForcedMolt).not.toBeAny();
expectTypeOf(advanceHatcheryNight).not.toBeAny();
expectTypeOf(advanceLayerProgramNight).not.toBeAny();
expectTypeOf(poultryAlerts).not.toBeAny();
expectTypeOf(MAX_POULTRY_BATCHES).not.toBeAny();
