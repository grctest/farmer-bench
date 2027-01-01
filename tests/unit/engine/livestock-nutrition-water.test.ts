/** Livestock nutrition and water: complete rations on a curve, bunk hazards, transitions, water sizing and freeze. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  assessBunkSpace,
  assessColdWetNewborn,
  conceptionProbability,
  evaluateRation,
  heatFertilityFactor,
  heatIntakeFactor,
  priceByproductAgainstRation,
  sortingWastePct,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { waterFreezeFraction } from '../../../src/farmbench/engine/livestock-reserves.ts';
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
const SEED = 'chunk-e1';

/** Stocked. */
function stocked(state: FarmState): FarmState {
  const lots: Array<[string, number, string, number]> = [
    ['cattle-grain', 500, 'kg', 15_000],
    ['soy-meal', 500, 'kg', 27_500],
    ['fodder-roots', 500, 'kg', 10_000],
    ['mineral-mix', 100, 'kg', 20_000],
    ['hay', 1000, 'kg', 18_000],
    ['silage', 1000, 'kg', 6_000],
    ['tmr-ration', 500, 'kg', 22_500],
    ['layer-ration', 500, 'kg', 19_000],
  ];
  return {
    ...state,
    inventory: [
      ...state.inventory,
      ...lots.map(([productId, quantity, unit, valueCents], i) => ({
        id: `T-${productId}-${i}`,
        productId,
        quantity,
        unit,
        valueCents,
      })),
    ],
  };
}

/** Buy species. */
function buySpecies(speciesId: string, head: number): FarmState {
  const bought = buyLivestock(
    stocked(buildStartingState(catalog)),
    {
      speciesId,
      head,
    },
    { catalog },
  );
  expect(bought.code).toBe('OK');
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
function tickOnce(state: FarmState, seed = SEED): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed,
  }) as FarmState;
}

// @lat: [[unit-engine#Engine unit tests#complete rations degrade on a curve, not a cliff]]
describe('complete rations degrade on a curve, not a cliff', () => {
  test('swine completeness slides 1 to 0.75 to 0.5 instead of passing/failing', () => {
    expect(
      evaluateRation('swine', [
        'cattle-grain',
        'soy-meal',
        'fodder-roots',
        'mineral-mix',
      ]).outputMultiplier,
    ).toBe(1);
    const partial = evaluateRation('swine', ['cattle-grain', 'soy-meal']);
    expect(partial.complete).toBe(false);
    expect(partial.outputMultiplier).toBe(0.45);
    expect(partial.missing).toEqual(['fodder-roots', 'mineral-mix']);
  });

  test('layer substitute-only rations cut eggs through the yield curve', () => {
    const setup = (components: string[]): FarmState => {
      const base = buySpecies('layer', 40);
      const herd = herdBySpecies(base, 'layer');
      const lot = base.inventory.find((lot) =>
        components.includes(lot.productId),
      );
      if (!lot) throw new Error('missing feed lot');
      let next = base;
      for (const component of components) {
        const componentLot = next.inventory.find(
          (lot) => lot.productId === component,
        );
        if (!componentLot) throw new Error(`missing ${component}`);
        const fed = feed(next, herd.id, componentLot.id, 20, {
          components,
          transitionDays: 7,
        });
        expect(fed.code).toBe('OK');
        next = fed.state;
      }
      return {
        ...next,
        livestock: next.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                feedReserveKg: 400,
                feedReserveValueCents: 15_200,
                waterReserveL: 2000,
                productUnits: 0,
              }
            : candidateHerd,
        ),
      };
    };
    const full = tickOnce(setup(['layer-ration'])).livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.productUnits;
    const substitute = tickOnce(setup(['cattle-grain'])).livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.productUnits;
    expect(full).toBeGreaterThan(substitute ?? 0);
    expect(substitute).toBeGreaterThan(0);
  });

  test('by-products price against the solver with variability discounts', () => {
    const brewers = priceByproductAgainstRation({
      byproductId: 'brewers-grain',
      basePriceCentsPerKg: 30,
      variabilityPct: 15,
    });
    expect(brewers.recognised).toBe(true);
    expect(brewers.feedValue).toBe(0.8);
    expect(brewers.netValueCentsPerKg).toBeLessThan(30 * 0.8 + 1);
    const straw = priceByproductAgainstRation({
      byproductId: 'straw',
      basePriceCentsPerKg: 18,
    });
    expect(straw.recognised).toBe(true);
    expect(straw.netValueCentsPerKg).toBeGreaterThanOrEqual(0);
    const unknown = priceByproductAgainstRation({
      byproductId: 'sweepings',
      basePriceCentsPerKg: 5,
    });
    expect(unknown.recognised).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#bunk space and sorting waste]]
describe('bunk space and sorting waste', () => {
  test('crowded bunks discount intake on a curve', () => {
    const ok = assessBunkSpace('dairy_cow', 40, 60);
    expect(ok.code).toBe('BUNK_OK');
    expect(ok.intakeDiscount).toBe(0);
    const crowded = assessBunkSpace('dairy_cow', 40, 30);
    expect(crowded.code).toBe('BUNK_CROWDED');
    expect(crowded.intakeDiscount).toBeGreaterThan(0);
    expect(crowded.intakeDiscount).toBeLessThanOrEqual(0.35);
  });

  test('feed records bunk space; crowded fills flag BUNK_CROWDED', () => {
    const base = buySpecies('dairy_cow', 6);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((lot) => lot.productId === 'tmr-ration');
    if (!tmr) throw new Error('missing tmr');
    const crowded = feed(base, herd.id, tmr.id, 100, { bunkCmPerHead: 20 });
    expect(crowded.code).toBe('OK');
    expect((crowded.data as { feedHazardCode: string }).feedHazardCode).toBe(
      'BUNK_CROWDED',
    );
    expect(
      crowded.state.livestock.find(
        (matchingHerd) => matchingHerd.id === herd.id,
      )?.feedLot?.bunkCmPerHead,
    ).toBe(20);
    const sized = feed(base, herd.id, tmr.id, 100, { bunkCmPerHead: 60 });
    expect(sized.code).toBe('OK');
  });

  test('grain-heavy mixes lose feed to sorting before the bin', () => {
    expect(sortingWastePct(50)).toBe(0);
    expect(sortingWastePct(80)).toBeGreaterThan(0);
    expect(sortingWastePct(100)).toBeLessThanOrEqual(0.25);
  });
});

// @lat: [[unit-engine#Engine unit tests#abrupt-vs-stepped transition proof]]
describe('abrupt-vs-stepped transition proof', () => {
  test('abrupt grain shifts scour; a caller transitionDays claim does not suppress it', () => {
    const base = buySpecies('beef_cow_calf', 6);
    const herd = herdBySpecies(base, 'beef_cow_calf');
    const hay = base.inventory.find((lot) => lot.productId === 'hay');
    const grain = base.inventory.find(
      (lot) => lot.productId === 'cattle-grain',
    );
    if (!hay || !grain) throw new Error('missing feed lots');
    const winter = (state: FarmState): FarmState =>
      feed(state, herd.id, hay.id, 50, {
        components: ['hay', 'mineral-mix'],
        rationId: 'winter',
      }).state;

    const abrupt = feed(winter(base), herd.id, grain.id, 50, {
      components: ['cattle-grain', 'hay', 'mineral-mix'],
      rationId: 'summer',
    });
    expect(abrupt.code).toBe('OK');
    expect((abrupt.data as { feedHazardCode: string }).feedHazardCode).toBe(
      'ACIDOSIS_RISK',
    );
    const abruptAfter = tickOnce(abrupt.state);
    expect(
      abruptAfter.notices.some(
        (notice) => notice.code === 'HUSBANDRY_DISCIPLINE',
      ),
    ).toBe(true);

    const stepped = feed(winter(base), herd.id, grain.id, 50, {
      components: ['cattle-grain', 'hay', 'mineral-mix'],
      rationId: 'summer',
      transitionDays: 7,
    });
    expect(stepped.code).toBe('OK');
    const steppedAfter = tickOnce(stepped.state);
    expect(
      steppedAfter.notices.some(
        (notice) => notice.code === 'HUSBANDRY_DISCIPLINE',
      ),
    ).toBe(true);
  });

  test('moldy feed is priced: health down and dairy milk dumped', () => {
    const base = buySpecies('dairy_cow', 6);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((lot) => lot.productId === 'tmr-ration');
    if (!tmr) throw new Error('missing tmr lot');
    const withMilk: FarmState = {
      ...base,
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, healthPct: 90, productUnits: 40 }
          : candidateHerd,
      ),
    };
    const fed = feed(withMilk, herd.id, tmr.id, 50, { moldRisk: 'moldy' });
    expect(fed.code).toBe('OK');
    expect((fed.data as { feedHazardCode: string }).feedHazardCode).toBe(
      'MYCOTOXIN_RISK',
    );
    const after = fed.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    expect(after?.healthPct).toBeLessThan(90);
    expect(after?.productUnits).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#water sizing and the shared freeze model]]
describe('water sizing and the shared freeze model', () => {
  test('undersized troughs discount drinkability; sized troughs persist', () => {
    const base = buySpecies('sheep', 60);
    const herd = herdBySpecies(base, 'sheep');
    const small = manageLivestock(
      base,
      {
        action: 'water',
        herdId: herd.id,
        waterAction: 'fill',
        quantityL: 500,
        troughSpaces: 1,
        flowLpm: 0.5,
      },
      { catalog },
    );
    expect(small.code).toBe('WATER_UNDERSIZED');
    expect(
      small.state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.waterQuality?.qualityScore,
    ).toBeLessThan(1);

    const sized = manageLivestock(
      base,
      {
        action: 'water',
        herdId: herd.id,
        waterAction: 'fill',
        quantityL: 500,
        troughSpaces: 3,
        flowLpm: 3,
      },
      { catalog },
    );
    expect(sized.code).toBe('OK');
  });

  test('freeze reuses the one shared model and logs intake loss first', () => {
    let coldDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      if (dailyWeather('chunk-e1-freeze', day).tMinC <= -5) {
        coldDay = day;
        break;
      }
    }
    const clock = {
      yearIndex: 0,
      day: coldDay,
      phase: 'night' as const,
      ticks: 1,
    };
    const mk = (heated: boolean): FarmState => {
      const base = buySpecies('layer', 60);
      const herd = herdBySpecies(base, 'layer');
      return {
        ...base,
        clock,
        livestock: base.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                feedReserveKg: 500,
                feedReserveValueCents: 19_000,
                waterReserveL: 8,
                waterQuality: {
                  qualityScore: 1,
                  frozenFraction: 0,
                  heated,
                  troughSpaces: 3,
                  flowLpm: 3,
                  testedYearIndex: 0,
                  testedDay: coldDay,
                },
              }
            : candidateHerd,
        ),
      };
    };
    const system = createLivestockSystem(catalog.animals);
    const frozen = system.run(mk(false), {
      completedClock: clock,
      seed: 'chunk-e1-freeze',
    }) as FarmState;
    const heated = system.run(mk(true), {
      completedClock: clock,
      seed: 'chunk-e1-freeze',
    }) as FarmState;
    const frozenEggs = frozen.livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.productUnits;
    const heatedEggs = heated.livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.productUnits;
    expect(heatedEggs).toBeGreaterThan(frozenEggs ?? 0);
    // One model only: the tick stores exactly the shared freeze fraction.
    const tMin = dailyWeather('chunk-e1-freeze', coldDay).tMinC;
    expect(
      frozen.livestock.find((herd) => herd.speciesId === 'layer')?.waterQuality
        ?.frozenFraction,
    ).toBe(waterFreezeFraction(tMin, false));
    // Leading indicator: the freeze is logged before health moves.
    expect(
      frozen.notices.some(
        (notice) =>
          notice.code === 'HUSBANDRY_DISCIPLINE' &&
          notice.message.includes('frozen'),
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#thermal micro-environments (livestock-nutrition-water)]]
describe('thermal micro-environments', () => {
  /** Cold wet day. */
  function coldWetDay(): number {
    for (let day = 1; day <= 365; day += 1) {
      const wx = weatherForRunDay({
        seed: 'chunk-e1-shelter',
        yearIndex: 0,
        day,
      });
      if (wx.tMinC <= 2 && wx.precipMm >= 2) return day;
    }
    throw new Error('no cold-wet day in test weather');
  }

  test('shelter plus dry bedding beats open plus wet at the same temperature', () => {
    const day = coldWetDay();
    const clock = { yearIndex: 0, day, phase: 'night' as const, ticks: 1 };
    const setup = (shelterKind: string, bedded: boolean): FarmState => {
      const base = buySpecies('sheep', 20);
      const herd = herdBySpecies(base, 'sheep');
      const sheltered = manageLivestock(
        base,
        { action: 'shelter', herdId: herd.id, shelterKind },
        { catalog },
      );
      expect(sheltered.code).toBe('OK');
      return {
        ...sheltered.state,
        clock,
        livestock: sheltered.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                daysSinceBirth: 2,
                healthPct: 90,
                feedReserveKg: 500,
                feedReserveValueCents: 9_000,
                waterReserveL: 2000,
                care: {
                  recentTasks: [],
                  ...(bedded
                    ? { lastBeddingYearIndex: 0, lastBeddingDay: day }
                    : { lastBeddingYearIndex: -1, lastBeddingDay: day }),
                },
              }
            : candidateHerd,
        ),
      };
    };
    const barnDry = tickOnce(setup('barn', true), 'chunk-e1-shelter');
    const openWet = tickOnce(setup('open', false), 'chunk-e1-shelter');
    const barnHead = barnDry.livestock.find(
      (herd) => herd.speciesId === 'sheep',
    )?.head;
    const openHead = openWet.livestock.find(
      (herd) => herd.speciesId === 'sheep',
    )?.head;
    const barnHealth = barnDry.livestock.find(
      (herd) => herd.speciesId === 'sheep',
    )?.healthPct;
    const openHealth = openWet.livestock.find(
      (herd) => herd.speciesId === 'sheep',
    )?.healthPct;
    expect(barnHead).toBe(20);
    expect(openHead).toBeLessThan(20);
    expect(barnHealth).toBeGreaterThan(openHealth ?? 0);
    expect(
      openWet.notices.some(
        (notice) =>
          notice.code === 'HUSBANDRY_DISCIPLINE' &&
          notice.message.includes('exposure'),
      ),
    ).toBe(true);
  });

  test('heat cuts intake and fertility before mortality moves', () => {
    expect(heatIntakeFactor(25)).toBe(1);
    expect(heatIntakeFactor(35)).toBeLessThan(1);
    expect(heatIntakeFactor(35)).toBeGreaterThan(0.7);
    expect(heatFertilityFactor(25)).toBe(1);
    const cool = conceptionProbability({ semenSku: 'standard' }).probability;
    const hot = conceptionProbability({
      semenSku: 'standard',
      tMaxC: 38,
    }).probability;
    expect(hot).toBeLessThan(cool);
    expect(hot).toBeGreaterThan(0);
    expect(
      assessColdWetNewborn({ shelterKind: 'barn', beddingDry: true }).code,
    ).toBe('SHELTER_OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#winter stored-forage switchover]]
describe('winter stored-forage switchover', () => {
  /** Winter clock (day 300: pasture stalled). */
  function winterClock(): FarmState['clock'] {
    return { yearIndex: 0, day: 300, phase: 'night' as const, ticks: 1 };
  }

  /** Dairy herd with a stocked bin on the winter clock. */
  function winterDairy(feedReserveKg: number): FarmState {
    const base = buySpecies('dairy_cow', 6);
    const herd = herdBySpecies(base, 'dairy_cow');
    return {
      ...base,
      clock: winterClock(),
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              feedReserveKg,
              feedReserveValueCents: Math.round(feedReserveKg * 30),
              waterReserveL: 2000,
              lactationDay: 150,
              scc: 100,
              mastitis: 0,
              productUnits: 0,
              healthPct: 100,
            }
          : candidateHerd,
      ),
    };
  }

  test('winter debits hay/silage, tops up the reserve and lifts the ration', () => {
    const hayBefore =
      winterDairy(0).inventory.find((lot) => lot.productId === 'hay')
        ?.quantity ?? 0;
    const silageBefore =
      winterDairy(0).inventory.find((lot) => lot.productId === 'silage')
        ?.quantity ?? 0;
    expect(hayBefore).toBeGreaterThan(0);
    expect(silageBefore).toBeGreaterThan(0);
    const after = tickOnce(winterDairy(0), SEED);
    const hayAfter =
      after.inventory.find((lot) => lot.productId === 'hay')?.quantity ?? 0;
    const silageAfter =
      after.inventory.find((lot) => lot.productId === 'silage')?.quantity ?? 0;
    // Stored forage moved into the bin (fill-to-need, then eaten same tick).
    expect(hayAfter).toBeLessThan(hayBefore);
    expect(silageAfter).toBeLessThan(silageBefore);
    expect(hayBefore - hayAfter + (silageBefore - silageAfter)).toBeGreaterThan(
      0,
    );
    const herd = after.livestock.find((herd) => herd.speciesId === 'dairy_cow');
    // The stored ration feeds milk even from an empty bin.
    expect(herd?.productUnits ?? 0).toBeGreaterThan(0);
  });

  test('winter rations exceed the summer baseline draw', () => {
    const summer: FarmState = {
      ...winterDairy(100),
      clock: { yearIndex: 0, day: 150, phase: 'night' as const, ticks: 1 },
    };
    const summerAfter = tickOnce(summer, SEED);
    const winterAfter = tickOnce(winterDairy(100), SEED);
    const summerDraw =
      100 -
      (summerAfter.livestock.find((herd) => herd.speciesId === 'dairy_cow')
        ?.feedReserveKg ?? 0);
    const winterDraw =
      100 -
      (winterAfter.livestock.find((herd) => herd.speciesId === 'dairy_cow')
        ?.feedReserveKg ?? 0);
    // Winter stored rations (hay 8 + silage 25 kg/head/day, cold-lifted)
    // draw more than the 22 kg/head/day summer baseline.
    expect(winterDraw).toBeGreaterThan(summerDraw);
  });

  test('summer ticks leave hay/silage untouched', () => {
    const summer: FarmState = {
      ...winterDairy(0),
      clock: { yearIndex: 0, day: 150, phase: 'night' as const, ticks: 1 },
    };
    const hayBefore =
      summer.inventory.find((lot) => lot.productId === 'hay')?.quantity ?? 0;
    const after = tickOnce(summer, SEED);
    expect(
      after.inventory.find((lot) => lot.productId === 'hay')?.quantity,
    ).toBe(hayBefore);
  });
});

// @lat: [[unit-engine#Engine unit tests#hazard lots scale ration quality in the tick]]
describe('hazard lots scale ration quality in the tick', () => {
  test('a urea lot zeroes the usable ration while a clean lot feeds milk', () => {
    const base = buySpecies('dairy_cow', 6);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((lot) => lot.productId === 'tmr-ration');
    if (!tmr) throw new Error('missing tmr lot');
    const setup = (feedLotId: string): FarmState => ({
      ...base,
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              feedReserveKg: 100,
              feedReserveValueCents: 3_000,
              waterReserveL: 2000,
              lactationDay: 150,
              scc: 100,
              mastitis: 0,
              productUnits: 0,
              healthPct: 100,
              feedLot: { ...(candidateHerd.feedLot ?? {}), feedLotId },
            }
          : candidateHerd,
      ),
      inventory: [
        ...base.inventory,
        {
          id: 'L-UREA',
          productId: 'urea',
          quantity: 500,
          unit: 'kg',
          valueCents: 5_000,
        },
      ],
    });
    const clean = tickOnce(setup(tmr.id), SEED);
    const hazard = tickOnce(setup('L-UREA'), SEED);
    const cleanMilk =
      clean.livestock.find((herd) => herd.speciesId === 'dairy_cow')
        ?.productUnits ?? 0;
    const hazardMilk =
      hazard.livestock.find((herd) => herd.speciesId === 'dairy_cow')
        ?.productUnits ?? 0;
    expect(cleanMilk).toBeGreaterThan(0);
    expect(hazardMilk).toBe(0);
    // Condition drifts down on the zeroed ration.
    const cleanCondition = clean.livestock.find(
      (herd) => herd.speciesId === 'dairy_cow',
    )?.conditionScore;
    const hazardCondition = hazard.livestock.find(
      (herd) => herd.speciesId === 'dairy_cow',
    )?.conditionScore;
    expect(hazardCondition ?? 5).toBeLessThanOrEqual(cleanCondition ?? 5);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assessBunkSpace).not.toBeAny();
expectTypeOf(assessColdWetNewborn).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(conceptionProbability).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(evaluateRation).not.toBeAny();
expectTypeOf(heatFertilityFactor).not.toBeAny();
expectTypeOf(heatIntakeFactor).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
expectTypeOf(priceByproductAgainstRation).not.toBeAny();
expectTypeOf(sortingWastePct).not.toBeAny();
expectTypeOf(waterFreezeFraction).not.toBeAny();
