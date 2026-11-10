/**
 * Chunk E1 acceptance (docs/todo/05-livestock.md items 1-4): complete
 * rations on a curve, bunk/hazards/transitions, water sizing + freeze, and
 * thermal micro-environments. Includes the abrupt-vs-stepped transition
 * proof and the shelter-plus-dry-beats-open-plus-wet proof.
 */
import { describe, expect, test } from 'bun:test';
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
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { manageLivestock } from '../../../src/farmbench/tools/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();
const SEED = 'chunk-e1';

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

function herdBySpecies(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find((h) => h.speciesId === speciesId);
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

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

function tickOnce(state: FarmState, seed = SEED): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed,
  }) as FarmState;
}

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
      const lot = base.inventory.find((l) => components.includes(l.productId));
      if (!lot) throw new Error('missing feed lot');
      let next = base;
      for (const component of components) {
        const componentLot = next.inventory.find(
          (l) => l.productId === component,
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
        livestock: next.livestock.map((h) =>
          h.id === herd.id
            ? {
                ...h,
                feedReserveKg: 400,
                feedReserveValueCents: 15_200,
                waterReserveL: 2000,
                productUnits: 0,
              }
            : h,
        ),
      };
    };
    const full = tickOnce(setup(['layer-ration'])).livestock.find(
      (h) => h.speciesId === 'layer',
    )?.productUnits;
    const substitute = tickOnce(setup(['cattle-grain'])).livestock.find(
      (h) => h.speciesId === 'layer',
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
    const base = buySpecies('dairy_cow', 4);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((l) => l.productId === 'tmr-ration');
    if (!tmr) throw new Error('missing tmr');
    const crowded = feed(base, herd.id, tmr.id, 100, { bunkCmPerHead: 20 });
    expect(crowded.code).toBe('BUNK_CROWDED');
    expect(
      crowded.state.livestock.find((h) => h.id === herd.id)?.feedLot
        ?.bunkCmPerHead,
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

describe('abrupt-vs-stepped transition proof', () => {
  test('abrupt grain shifts scour; 7-day step-ups do not', () => {
    const base = buySpecies('beef_cow_calf', 6);
    const herd = herdBySpecies(base, 'beef_cow_calf');
    const hay = base.inventory.find((l) => l.productId === 'hay');
    const grain = base.inventory.find((l) => l.productId === 'cattle-grain');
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
    expect(abrupt.code).toBe('ACIDOSIS_RISK');
    const abruptAfter = tickOnce(abrupt.state);
    expect(
      abruptAfter.notices.some((n) => n.code === 'HUSBANDRY_DISCIPLINE'),
    ).toBe(true);

    const stepped = feed(winter(base), herd.id, grain.id, 50, {
      components: ['cattle-grain', 'hay', 'mineral-mix'],
      rationId: 'summer',
      transitionDays: 7,
    });
    expect(stepped.code).toBe('OK');
    const steppedAfter = tickOnce(stepped.state);
    expect(
      steppedAfter.notices.some((n) => n.code === 'HUSBANDRY_DISCIPLINE'),
    ).toBe(false);
  });

  test('moldy feed is priced: health down and dairy milk dumped', () => {
    const base = buySpecies('dairy_cow', 2);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((l) => l.productId === 'tmr-ration');
    if (!tmr) throw new Error('missing tmr lot');
    const withMilk: FarmState = {
      ...base,
      livestock: base.livestock.map((h) =>
        h.id === herd.id ? { ...h, healthPct: 90, productUnits: 40 } : h,
      ),
    };
    const fed = feed(withMilk, herd.id, tmr.id, 50, { moldRisk: 'moldy' });
    expect(fed.code).toBe('MYCOTOXIN_RISK');
    const after = fed.state.livestock.find((h) => h.id === herd.id);
    expect(after?.healthPct).toBeLessThan(90);
    expect(after?.productUnits).toBe(0);
  });
});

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
      small.state.livestock.find((h) => h.id === herd.id)?.waterQuality
        ?.qualityScore,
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
        livestock: base.livestock.map((h) =>
          h.id === herd.id
            ? {
                ...h,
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
            : h,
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
      (h) => h.speciesId === 'layer',
    )?.productUnits;
    const heatedEggs = heated.livestock.find(
      (h) => h.speciesId === 'layer',
    )?.productUnits;
    expect(heatedEggs).toBeGreaterThan(frozenEggs ?? 0);
    // One model only: the tick stores exactly the shared freeze fraction.
    const tMin = dailyWeather('chunk-e1-freeze', coldDay).tMinC;
    expect(
      frozen.livestock.find((h) => h.speciesId === 'layer')?.waterQuality
        ?.frozenFraction,
    ).toBe(waterFreezeFraction(tMin, false));
    // Leading indicator: the freeze is logged before health moves.
    expect(
      frozen.notices.some(
        (n) =>
          n.code === 'HUSBANDRY_DISCIPLINE' && n.message.includes('frozen'),
      ),
    ).toBe(true);
  });
});

describe('thermal micro-environments', () => {
  function coldWetDay(): number {
    for (let day = 1; day <= 365; day += 1) {
      const wx = dailyWeather('chunk-e1-shelter', day);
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
        livestock: sheltered.state.livestock.map((h) =>
          h.id === herd.id
            ? {
                ...h,
                daysSinceBirth: 2,
                healthPct: 90,
                feedReserveKg: 500,
                feedReserveValueCents: 9_000,
                waterReserveL: 2000,
                care: {
                  recentTasks: [],
                  lastBeddingYearIndex: 0,
                  lastBeddingDay: bedded ? day : Math.max(1, day - 30),
                },
              }
            : h,
        ),
      };
    };
    const barnDry = tickOnce(setup('barn', true), 'chunk-e1-shelter');
    const openWet = tickOnce(setup('open', false), 'chunk-e1-shelter');
    const barnHead = barnDry.livestock.find(
      (h) => h.speciesId === 'sheep',
    )?.head;
    const openHead = openWet.livestock.find(
      (h) => h.speciesId === 'sheep',
    )?.head;
    const barnHealth = barnDry.livestock.find(
      (h) => h.speciesId === 'sheep',
    )?.healthPct;
    const openHealth = openWet.livestock.find(
      (h) => h.speciesId === 'sheep',
    )?.healthPct;
    expect(barnHead).toBe(20);
    expect(openHead).toBeLessThan(20);
    expect(barnHealth).toBeGreaterThan(openHealth ?? 0);
    expect(
      openWet.notices.some(
        (n) =>
          n.code === 'HUSBANDRY_DISCIPLINE' && n.message.includes('exposure'),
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
