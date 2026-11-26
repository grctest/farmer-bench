/** T5 poultry rations + shearing tick relief: phased broiler SKUs at herd level, sheep-gated shear relief. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { recordCareTask } from '../../../src/farmbench/engine/care.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  FLY_WINDOW_DAYS,
  flyWindowId,
  herdDiscipline,
  isFlySeason,
  programmePenalties,
  SHEAR_HEAT_RECOVERY_SHARE,
  SHEAR_RELIEF_DAYS,
  shearReliefActive,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  evaluateRation,
  RATION_PRODUCTS,
  SPECIES_RATIONS,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();

const BROILER_PHASE_SKUS = [
  'broiler-starter',
  'broiler-grower',
  'broiler-finisher',
] as const;

/** With inventory (T5 phased SKUs included). */
function withInventory(
  state: FarmState,
  productId: string,
  quantity: number,
  unit: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { id: `T-${productId}`, productId, quantity, unit, valueCents },
    ],
  };
}

/** Stocked (phased broiler lots plus the legacy fallback lots). */
function stocked(state: FarmState): FarmState {
  let next = state;
  next = withInventory(next, 'broiler-starter', 500, 'kg', 27_500);
  next = withInventory(next, 'broiler-grower', 500, 'kg', 25_000);
  next = withInventory(next, 'broiler-finisher', 500, 'kg', 22_500);
  next = withInventory(next, 'layer-ration', 500, 'kg', 19_000);
  next = withInventory(next, 'cattle-grain', 500, 'kg', 15_000);
  next = withInventory(next, 'soy-meal', 500, 'kg', 27_500);
  next = withInventory(next, 'hay', 1000, 'kg', 18_000);
  return next;
}

/** Buy species. */
function buySpecies(speciesId: string, head: number): FarmState {
  const initial = stocked(buildStartingState(catalog));
  const bought = buyLivestock(initial, { speciesId, head }, { catalog });
  expect(bought.code).toBe('OK');
  const herdId = (bought.data as { herdId: string }).herdId;
  expect(
    bought.state.livestock.find((herd) => herd.id === herdId),
  ).toBeDefined();
  return bought.state;
}

/** Herd by species. */
function herdBySpecies(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find((herd) => herd.speciesId === speciesId);
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

/** Feed. */
function feed(
  state: FarmState,
  herdId: string,
  lotId: string,
  quantityKg: number,
  extra: Record<string, unknown> = {},
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    { action: 'feed', herdId, inventoryLotId: lotId, quantityKg, ...extra },
    { catalog },
  );
}

/** Tick once. */
function tickOnce(state: FarmState, seed = 'chunk-t5-poultry'): FarmState {
  const system = createLivestockSystem(catalog.animals);
  const clock = { ...state.clock, phase: 'night' as const };
  const next = system.run(state, { completedClock: clock, seed });
  return next as FarmState;
}

/** A hot day (heat stress + fly season share the same tick). */
function hotDay(seed: string): number {
  for (let day = 1; day <= 365; day += 1) {
    if (weatherForRunDay({ seed, yearIndex: 0, day }).tMaxC >= 34) return day;
  }
  for (let day = 1; day <= 365; day += 1) {
    if (weatherForRunDay({ seed, yearIndex: 0, day }).tMaxC >= 32) return day;
  }
  throw new Error(`no hot day for seed ${seed}`);
}

// @lat: [[unit-engine#Engine unit tests#T5 closed list: phased broiler SKUs agree four ways]]
describe('T5 closed list: phased broiler SKUs agree four ways', () => {
  test('feed.json, RATION_PRODUCTS, broiler ration card and broiler feed[] match', async () => {
    const feedJson = (await Bun.file(
      new URL(
        '../../../src/farmbench/catalog/data/products/feed.json',
        import.meta.url,
      ),
    ).json()) as {
      products: readonly { id: string }[];
    };
    const shipped = feedJson.products.map((product) => product.id);
    for (const sku of BROILER_PHASE_SKUS) {
      expect(shipped).toContain(sku);
      expect([...RATION_PRODUCTS]).toContain(sku);
      expect(
        catalog.products.products.some((product) => product.id === sku),
      ).toBe(true);
    }
    expect(SPECIES_RATIONS['broiler']?.required).toEqual([
      ...BROILER_PHASE_SKUS,
    ]);
    expect(
      catalog.animals.animals.find((animal) => animal.id === 'broiler')?.feed,
    ).toEqual([...BROILER_PHASE_SKUS]);
  });

  test('phased programme is complete; layer-ration is substitute-only', () => {
    const phased = evaluateRation('broiler', [...BROILER_PHASE_SKUS]);
    expect(phased.complete).toBe(true);
    expect(phased.outputMultiplier).toBe(1);
    const layered = evaluateRation('broiler', ['layer-ration']);
    expect(layered.complete).toBe(false);
    expect(layered.substituteOnly).toBe(true);
    expect(layered.outputMultiplier).toBeLessThan(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#T5 herd-level phase feeding (one-cohort roll-up proof)]]
describe('T5 herd-level phase feeding (one-cohort roll-up proof)', () => {
  test('phased broiler ration outperforms layer-ration feeding, all else equal', () => {
    // Confounder controls: same seed/day/clock, head, age (30 d -> grower),
    // feedLot phase (grower), 7-day transition (no acidosis), reserves,
    // water and health; no brooder/parasite/bunk seams on either side.
    // 300 head is the published broiler batch minimum.
    const base = buySpecies('broiler', 300);
    const herd = herdBySpecies(base, 'broiler');
    const lot = (productId: string): string => {
      const found = base.inventory.find((lot) => lot.productId === productId);
      if (found === undefined) throw new Error(`missing ${productId} lot`);
      return found.id;
    };
    const ready = (state: FarmState): FarmState => ({
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              daysSinceBirth: 30,
              avgWeightKg: 1.2,
              feedReserveKg: 200,
              feedReserveValueCents: 6_000,
              waterReserveL: 2000,
              healthPct: 100,
            }
          : candidateHerd,
      ),
    });
    let phasedState = base;
    for (const sku of BROILER_PHASE_SKUS) {
      const fed = feed(phasedState, herd.id, lot(sku), 10, {
        components: [...BROILER_PHASE_SKUS],
        transitionDays: 7,
        phase: 'grower',
      });
      expect(fed.code).toBe('OK');
      phasedState = fed.state;
    }
    expect(
      [
        ...(phasedState.livestock.find(
          (matchingHerd) => matchingHerd.id === herd.id,
        )?.feedLot?.components ?? []),
      ].sort(),
    ).toEqual([...BROILER_PHASE_SKUS].sort());
    const layered = feed(base, herd.id, lot('layer-ration'), 10, {
      components: ['layer-ration'],
      transitionDays: 7,
      phase: 'grower',
    });
    expect(layered.code).toBe('OK');
    expect((layered.data as { rationComplete: boolean }).rationComplete).toBe(
      false,
    );

    const phasedAfter = tickOnce(ready(phasedState));
    const layeredAfter = tickOnce(ready(layered.state));
    const gain = (state: FarmState): number =>
      (state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.avgWeightKg ?? 0) - 1.2;
    expect(gain(phasedAfter)).toBeGreaterThan(0);
    expect(gain(phasedAfter)).toBeGreaterThan(gain(layeredAfter));
  });
});

// @lat: [[unit-engine#Engine unit tests#T5 shear-date seam]]
describe('T5 shear-date seam', () => {
  test('husbandry shear stamps the relief seam the tick reads', () => {
    const initial = buildStartingState(catalog);
    const herd = initial.livestock[0];
    if (herd === undefined) throw new Error('no starter herd');
    const stamped = recordCareTask(initial, herd.id, 'shear');
    const care = stamped.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    )?.care;
    expect(care?.lastShearYearIndex).toBe(initial.clock.yearIndex);
    expect(care?.lastShearDay).toBe(initial.clock.day);
    if (care === undefined) throw new Error('shear stamp missing');
    expect(
      shearReliefActive(
        { speciesId: 'sheep', care },
        initial.clock.yearIndex * 365 + initial.clock.day,
      ),
    ).toBe(true);
  });

  test('relief window: active when fresh, spent after SHEAR_RELIEF_DAYS', () => {
    const ordinal = 100;
    const fresh = shearReliefActive(
      {
        speciesId: 'sheep',
        care: {
          lastShearYearIndex: 0,
          lastShearDay: ordinal - 10,
          recentTasks: [],
        },
      },
      ordinal,
    );
    const stale = shearReliefActive(
      {
        speciesId: 'sheep',
        care: {
          lastShearYearIndex: 0,
          lastShearDay: ordinal - SHEAR_RELIEF_DAYS - 1,
          recentTasks: [],
        },
      },
      ordinal,
    );
    expect(fresh).toBe(true);
    expect(stale).toBe(false);
    expect(SHEAR_HEAT_RECOVERY_SHARE).toBe(0.5);
  });
});

// @lat: [[unit-engine#Engine unit tests#T5 shorn-vs-unshorn heat/fly divergence (sheep only)]]
describe('T5 shorn-vs-unshorn heat/fly divergence (sheep only)', () => {
  const seed = 'chunk-t5-poultry';
  const day = hotDay(seed);
  const ordinal = day;

  function discipline(
    sheepCare: HerdState['care'],
  ): ReturnType<typeof herdDiscipline> {
    return herdDiscipline(
      {
        id: 'H-SHEEP',
        speciesId: 'sheep',
        head: 20,
        valueCents: 500_000,
        ...(sheepCare === undefined ? {} : { care: sheepCare }),
        parasiteProgramme: {},
      },
      {
        seed,
        day,
        yearIndex: 0,
        phase: 'night',
        night: true,
        clockOrdinal: ordinal,
        calvedSwine: false,
      },
    );
  }

  test('shorn sheep pay less heat and fly penalty than unshorn twins', () => {
    const shorn = discipline({
      lastShearYearIndex: 0,
      lastShearDay: ordinal - 10,
      recentTasks: [],
    });
    const unshorn = discipline(undefined);
    expect(unshorn.healthPenalty).toBeGreaterThan(shorn.healthPenalty);
    expect(unshorn.healthPenalty - shorn.healthPenalty).toBeCloseTo(0.25, 10);
    expect(shorn.gainMultiplier).toBeGreaterThan(unshorn.gainMultiplier);
    expect(
      shorn.notices.some((notice) => notice.includes('shorn fleece')),
    ).toBe(true);
    expect(
      unshorn.notices.some((notice) => notice.includes('shorn fleece')),
    ).toBe(false);
  });

  test('tick-level: shorn flock holds condition through the hot tick', () => {
    const setup = (shorn: boolean): FarmState => {
      const base = buySpecies('sheep', 20);
      const herd = herdBySpecies(base, 'sheep');
      return {
        ...base,
        clock: { ...base.clock, day, phase: 'night' as const },
        livestock: base.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                healthPct: 100,
                feedReserveKg: 400,
                feedReserveValueCents: 12_000,
                waterReserveL: 2000,
                parasiteProgramme: {},
                ...(shorn
                  ? {
                      care: {
                        lastShearYearIndex: 0,
                        lastShearDay: ordinal - 10,
                        recentTasks: [],
                      },
                    }
                  : {}),
              }
            : candidateHerd,
        ),
      };
    };
    const shornAfter = tickOnce(setup(true), seed);
    const unshornAfter = tickOnce(setup(false), seed);
    const health = (state: FarmState): number =>
      state.livestock.find((herd) => herd.speciesId === 'sheep')?.healthPct ??
      0;
    expect(health(shornAfter)).toBeGreaterThan(health(unshornAfter));
  });
});

// @lat: [[unit-engine#Engine unit tests#T5 non-sheep discipline is byte-identical with the seam present]]
describe('T5 non-sheep discipline is byte-identical with the seam present', () => {
  const seed = 'chunk-t5-poultry';
  const day = hotDay(seed);

  test('every non-sheep species ignores shearing exactly', () => {
    for (const speciesId of [
      'layer',
      'broiler',
      'beef_cow_calf',
      'feedlot',
      'swine',
      'dairy_cow',
    ]) {
      const input = {
        seed,
        day,
        yearIndex: 0,
        phase: 'night',
        night: true,
        clockOrdinal: day,
        calvedSwine: false,
      } as const;
      const base: HerdState = {
        id: `H-${speciesId}`,
        speciesId,
        head: 20,
        valueCents: 500_000,
        parasiteProgramme: {},
        feedLot: {
          components: [...(SPECIES_RATIONS[speciesId]?.required ?? [])],
        },
      };
      const withShear: HerdState = {
        ...base,
        care: {
          lastShearYearIndex: 0,
          lastShearDay: day - 10,
          recentTasks: [],
        },
      };
      expect(herdDiscipline(withShear, input)).toEqual(
        herdDiscipline(base, input),
      );
      expect(shearReliefActive(withShear, day)).toBe(false);
    }
  });

  test('programmePenalties fly block ignores the flag off-species and off-season', () => {
    const input = {
      speciesId: 'swine',
      lastFecOrdinal: null,
      fecEpg: null,
      lastDrenchProduct: null,
      flyWindowId: null,
      currentFlyWindowId: 'FLY-0-summer',
      footbathRotationId: 'FB-1',
      lastFootbathOrdinal: day,
      housingCheckOrdinal: day,
      clockOrdinal: day,
      wetMonth: false,
      flySeason: true,
    } as const;
    expect(programmePenalties({ ...input, shornSheep: true })).toEqual(
      programmePenalties(input),
    );
    const sheepCalm = {
      ...input,
      speciesId: 'sheep',
      flySeason: false,
      currentFlyWindowId: 'FLY-0-off',
    } as const;
    expect(programmePenalties({ ...sheepCalm, shornSheep: true })).toEqual(
      programmePenalties(sheepCalm),
    );
  });

  test('fly control suppresses strike only inside its 90-day window', () => {
    const strikeNotice =
      'fly control not set for the season: strike and stress';
    const base = {
      speciesId: 'sheep',
      lastFecOrdinal: 900,
      fecEpg: null,
      lastDrenchProduct: null,
      flyWindowId: 'FLY-0-summer',
      currentFlyWindowId: 'FLY-1-summer',
      footbathRotationId: 'FB-1',
      lastFootbathOrdinal: 900,
      housingCheckOrdinal: 900,
      clockOrdinal: 1_000,
      wetMonth: false,
      flySeason: true,
    } as const;
    const unprotected = programmePenalties(base);
    expect(unprotected.notices).toContain(strikeNotice);
    const fresh = programmePenalties({
      ...base,
      flyControlDay: 1_000 - (FLY_WINDOW_DAYS - 1),
      currentDay: 1_000,
    });
    expect(fresh.notices).not.toContain(strikeNotice);
    expect(fresh.healthPenaltyPerDay).toBeLessThan(
      unprotected.healthPenaltyPerDay,
    );
    const expired = programmePenalties({
      ...base,
      flyControlDay: 1_000 - FLY_WINDOW_DAYS,
      currentDay: 1_000,
    });
    expect(expired.notices).toContain(strikeNotice);
    expect(expired.healthPenaltyPerDay).toBe(unprotected.healthPenaltyPerDay);
  });

  test('fly window id shares the 27C summer/off boundary', () => {
    expect(isFlySeason(27)).toBe(true);
    expect(isFlySeason(26.999)).toBe(false);
    expect(flyWindowId(2, 27)).toBe('FLY-2-summer');
    expect(flyWindowId(2, 26.999)).toBe('FLY-2-off');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(RATION_PRODUCTS).not.toBeAny();
expectTypeOf(SHEAR_HEAT_RECOVERY_SHARE).not.toBeAny();
expectTypeOf(SHEAR_RELIEF_DAYS).not.toBeAny();
expectTypeOf(SPECIES_RATIONS).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(evaluateRation).not.toBeAny();
expectTypeOf(herdDiscipline).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
expectTypeOf(programmePenalties).not.toBeAny();
expectTypeOf(recordCareTask).not.toBeAny();
expectTypeOf(shearReliefActive).not.toBeAny();
