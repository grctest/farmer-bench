/** Layer-hen readiness acceptance regressions grounded in findings-and-fixes.md. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  beddingStalenessPenaltyPerDay,
  creditCareReserves,
} from '../../../src/farmbench/engine/care.ts';
import { winterBeddingShortfall } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  heatIntakeFactor,
  layerFeedIndex,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import {
  insideControlZone,
  orderStandstill,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import {
  LIVESTOCK_SALE_GATE_CODES,
  livestockSaleGate,
} from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { registerPoultryCycle } from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  cullQuoteForHerd,
  manageLivestock,
} from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  buyLivestock,
  eggShellQualityMultiplier,
  sellLivestockProduct,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { animalCareToolEntries } from '../../../src/farmbench/tools/registry/animal-care.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-layer-hen]]
const catalog = await loadCatalogBundle();
const SEED = 'animals-layer-hen';

function base(): FarmState {
  return buildStartingState(catalog);
}

function withHerd(state: FarmState, patch: Partial<HerdState>): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-001' ? { ...herd, ...patch } : herd,
    ),
  };
}

function herdOf(state: FarmState): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === 'H-001');
  if (herd === undefined) throw new Error('missing H-001');
  return herd;
}

function manage(
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  return manageLivestock(state, args, { catalog, seed: SEED });
}

function animalCare(
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const entry = animalCareToolEntries.find(
    (candidate) => candidate.tool.name === 'husbandry_task',
  );
  if (entry === undefined) throw new Error('missing husbandry_task tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

/** Collects every accrued egg unit on H-001 into one inventory lot. */
function collectEggs(state: FarmState, productUnits = 120): FarmState {
  const drawn = withHerd(state, { productUnits });
  const result = manage(drawn, {
    action: 'collect',
    herdId: 'H-001',
    product: 'eggs',
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function sellEggs(state: FarmState, extra: Record<string, unknown> = {}) {
  return sellLivestockProduct(
    state,
    { product: 'eggs', qty: 120, ...extra },
    { catalog, seed: SEED },
  );
}

describe('LH-01 range egg premium reaches the live sale', () => {
  test('free-range housing earns the published 1.12 premium, caged does not', () => {
    const confined = sellEggs(
      collectEggs(withHerd(base(), { housing: 'confined' })),
    );
    const range = sellEggs(collectEggs(withHerd(base(), { housing: 'range' })));
    expect(confined.code).toBe('OK');
    expect(range.code).toBe('OK');
    const cagedRevenue = (confined.data as { revenueCents: number })
      .revenueCents;
    const rangeRevenue = (range.data as { revenueCents: number }).revenueCents;
    expect(
      (range.data as { eggHousingPremium: number }).eggHousingPremium,
    ).toBeCloseTo(1.12, 5);
    expect(
      (confined.data as { eggHousingPremium: number }).eggHousingPremium,
    ).toBe(1);
    // Range housing also carries its published welfare points, so the cash
    // ratio exceeds the pure 1.12 egg factor; the factor itself is exact.
    expect(rangeRevenue / cagedRevenue).toBeGreaterThan(1.12);
    expect(rangeRevenue / cagedRevenue).toBeLessThan(1.16);
  });

  test('caller price and egg premium arguments cannot forge revenue', () => {
    const priced = sellEggs(
      collectEggs(withHerd(base(), { housing: 'range' })),
      {
        price: 99999,
        eggPremium: 99,
      },
    );
    expect(priced.code).toBe('INVALID_SALE');
    const ignored = sellEggs(
      collectEggs(withHerd(base(), { housing: 'confined' })),
      {
        eggPremium: 99,
      },
    );
    expect(ignored.code).toBe('OK');
    expect(
      (ignored.data as { ignoredCallerArgs: string[] }).ignoredCallerArgs,
    ).toContain('eggPremium');
    expect((ignored.data as { revenueCents: number }).revenueCents).toBe(
      (
        sellEggs(collectEggs(withHerd(base(), { housing: 'confined' })))
          .data as {
          revenueCents: number;
        }
      ).revenueCents,
    );
  });
});

describe('LH-02 bought and opening layers carry an age clock', () => {
  test('opening H-001 and a bought flock start at documented pullet maturity', () => {
    expect(herdOf(base()).daysSinceBirth).toBe(126);
    const empty = { ...base(), livestock: [] };
    const result = buyLivestock(
      empty,
      { species: 'layer', head: 60 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const bought = result.state.livestock.find(
      (herd) => herd.speciesId === 'layer',
    );
    expect(bought?.daysSinceBirth).toBe(126);
    expect((result.data as { ageDays: number }).ageDays).toBe(126);
  });

  test('caller age flags stay ignored and cannot force a spent-hen class', () => {
    const empty = { ...base(), livestock: [] };
    const result = buyLivestock(
      empty,
      { species: 'layer', head: 60, ageDays: 400, adult: true },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const ignored = (result.data as { ignoredArgs: string[] }).ignoredArgs;
    expect(ignored).toContain('ageDays');
    expect(ignored).toContain('adult');
    const bought = result.state.livestock.find(
      (herd) => herd.speciesId === 'layer',
    );
    expect(bought?.daysSinceBirth).toBe(126);
    expect(
      cullQuoteForHerd(result.state, bought as HerdState, { catalog })
        .cullClass,
    ).toBe('prime');
  });
});

describe('LH-03 species cap applies with a named housing', () => {
  test('a large coop cannot bypass the 1500-head layer cap', () => {
    const state: FarmState = {
      ...base(),
      livestock: [],
      housings: [
        { id: 'BIG', kind: 'freerange', capacityHead: 20000, condition: 100 },
      ],
    };
    const result = buyLivestock(
      state,
      { species: 'layer', head: 1600, housingId: 'BIG' },
      { catalog },
    );
    expect(result.code).toBe('HOUSING_CAP_EXCEEDED');
    expect((result.data as { cap: number }).cap).toBe(1500);
    expect(result.state).toBe(state);
  });

  test('a small coop still rejects with HOUSING_FULL', () => {
    const state: FarmState = {
      ...base(),
      livestock: [],
      housings: [
        { id: 'SMALL', kind: 'freerange', capacityHead: 10, condition: 100 },
      ],
    };
    const result = buyLivestock(
      state,
      { species: 'layer', head: 60, housingId: 'SMALL' },
      { catalog },
    );
    expect(result.code).toBe('HOUSING_FULL');
    expect(result.state).toBe(state);
  });
});

describe('LH-05 spent-hen salvage price is authoritative', () => {
  test('catalog floor lifts a spent-hen quote and sale to 150c/head', () => {
    const state = withHerd(base(), {
      daysSinceBirth: 520,
      conditionScore: 3,
      healthPct: 80,
    });
    const quote = cullQuoteForHerd(state, herdOf(state), { catalog });
    expect(quote.cullClass).toBe('spent_hen');
    expect(quote.priceCentsPerHead).toBeGreaterThanOrEqual(150);
    const result = manage(state, { action: 'sell', herdId: 'H-001', head: 1 });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { priceCentsPerHead: number }).priceCentsPerHead,
    ).toBeGreaterThanOrEqual(150);
  });

  test('a caller cannot upgrade the class nor set its own price', () => {
    const state = withHerd(base(), {
      daysSinceBirth: 520,
      conditionScore: 3,
      healthPct: 80,
    });
    const quote = cullQuoteForHerd(state, herdOf(state), { catalog });
    const result = manage(state, {
      action: 'sell',
      herdId: 'H-001',
      head: 1,
      cullClass: 'prime',
      priceCentsPerHead: 99999,
    });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { rejectedCullArgs: string[] }).rejectedCullArgs,
    ).toContain('cullClass');
    expect(
      (result.data as { priceCentsPerHead: number }).priceCentsPerHead,
    ).toBe(quote.priceCentsPerHead);
  });
});

describe('LH-06 seasonal layer feed index reaches feed valuation', () => {
  test('winter and summer index values are applied and reported by the feed tool', () => {
    const withFeed = (day: number): FarmState => ({
      ...base(),
      clock: { ...base().clock, day },
      inventory: [
        ...base().inventory,
        {
          id: 'RATION',
          productId: 'layer-ration',
          quantity: 1000,
          unit: 'kg',
          valueCents: 10000,
        },
      ],
    });
    const winter = manage(withFeed(15), {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'RATION',
      quantityKg: 100,
    });
    const summer = manage(withFeed(197), {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'RATION',
      quantityKg: 100,
    });
    expect(winter.code).toBe('OK');
    expect(summer.code).toBe('OK');
    expect(
      (winter.data as { layerFeedIndex: number }).layerFeedIndex,
    ).toBeCloseTo(1.06, 3);
    expect(
      (summer.data as { layerFeedIndex: number }).layerFeedIndex,
    ).toBeCloseTo(0.94, 2);
  });

  test('out-of-range days throw and the helper stays bounded', () => {
    expect(() => layerFeedIndex(0)).toThrow(RangeError);
    expect(() => layerFeedIndex(366)).toThrow(RangeError);
    expect(layerFeedIndex(15)).toBeGreaterThan(layerFeedIndex(197));
  });
});

describe('LH-07 and LH-08 heat and bedding effects are not opt-in', () => {
  test('32C+ intake is reduced and 32C- intake is untouched', () => {
    expect(heatIntakeFactor(36)).toBeLessThan(1);
    expect(heatIntakeFactor(28)).toBe(1);
  });

  test('stale bedding debits health and cold-weather output for layers', () => {
    const stale: HerdState = {
      ...herdOf(base()),
      care: { lastBeddingYearIndex: 0, lastBeddingDay: 1, recentTasks: [] },
    };
    const clock = { ...base().clock, day: 11 };
    expect(beddingStalenessPenaltyPerDay(stale, clock)).toBe(0.25);
    const fresh: HerdState = {
      ...stale,
      care: { lastBeddingYearIndex: 0, lastBeddingDay: 10, recentTasks: [] },
    };
    expect(beddingStalenessPenaltyPerDay(fresh, clock)).toBe(0);
    expect(
      winterBeddingShortfall({
        speciesId: 'layer',
        beddingAgeDays: 10,
        tMinC: -2,
      }).active,
    ).toBe(true);
    expect(
      winterBeddingShortfall({
        speciesId: 'layer',
        beddingAgeDays: 3,
        tMinC: -2,
      }).active,
    ).toBe(false);
  });
});

describe('LH-09 egg lots persist a state-derived grade', () => {
  test('range and low-shell flocks mint different grades', () => {
    const registered = registerPoultryCycle(base(), 'H-001');
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const range = collectEggs(
      withHerd(registered.state, { housing: 'range', productUnits: 120 }),
    );
    const rangeLot = range.inventory.find((lot) => lot.productId === 'eggs');
    expect((rangeLot as { grade?: string } | undefined)?.grade).toBe(
      'free-range A',
    );

    const lowShellState = withHerd(registered.state, { productUnits: 120 });
    const lowShell: FarmState = {
      ...lowShellState,
      livestock: lowShellState.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              ...(herd.poultryCycle === undefined
                ? {}
                : {
                    poultryCycle: {
                      ...herd.poultryCycle,
                      batches: herd.poultryCycle.batches.map((batch) => ({
                        ...batch,
                        shellQualityPct: 70,
                      })),
                    },
                  }),
            }
          : herd,
      ),
    };
    const degraded = collectEggs(lowShell, 120);
    const degradedLot = degraded.inventory.find(
      (lot) => lot.productId === 'eggs',
    );
    expect((degradedLot as { grade?: string } | undefined)?.grade).toBe('B');
  });

  test('caller grade labels at sale cannot upgrade a persisted lot', () => {
    const state = collectEggs(withHerd(base(), { housing: 'confined' }));
    const plain = sellEggs(state);
    const forged = sellEggs(state, { grade: 'A+', qualityGrade: 'premium' });
    expect(plain.code).toBe('OK');
    expect(forged.code).toBe('OK');
    expect((forged.data as { revenueCents: number }).revenueCents).toBe(
      (plain.data as { revenueCents: number }).revenueCents,
    );
  });
});

describe('LH-10/11 care tasks dedupe and water credit is one day', () => {
  test('a repeated water task in one tick is rejected non-destructively', () => {
    const first = animalCare(base(), { herdId: 'H-001', task: 'water' });
    expect(first.code).toBe('OK');
    const waterAfterOne = herdOf(first.state).waterReserveL ?? 0;
    expect(waterAfterOne).toBeGreaterThan(0);
    const second = animalCare(first.state, { herdId: 'H-001', task: 'water' });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(second.state).toBe(first.state);
    expect(herdOf(second.state).waterReserveL).toBe(waterAfterOne);
  });

  test('water credit is capped at one published day of need', () => {
    const credited = creditCareReserves(base(), 'H-001', 'water', {
      dailyWaterLPerHead: 0.25,
    });
    expect(herdOf(credited).waterReserveL).toBeCloseTo(60 * 0.25, 2);
  });

  test('feed without any ration lot is rejected before paying', () => {
    const withoutLots: FarmState = {
      ...base(),
      inventory: base().inventory.filter((lot) => lot.unit !== 'kg'),
    };
    const result = animalCare(withoutLots, { herdId: 'H-001', task: 'feed' });
    expect(result.code).toBe('PREREQUISITE');
    expect((result.data as { enablingTool: string }).enablingTool).toBe(
      'order_input',
    );
    expect(result.state).toBe(withoutLots);
  });
});

describe('LH-12 HPAI standstill is calibrated, not caller-controlled', () => {
  test('HPAI ignores a short standstill and low severity', () => {
    const result = orderStandstill(herdOf(base()), {
      pathogen: 'high_path_ai',
      standstillDays: 1,
      severity: 0.1,
    });
    expect(result.standstillDays).toBe(30);
    expect(result.herd.disease?.severity).toBe(1);
    expect(result.herd.disease?.daysRemaining).toBe(30);
  });

  test('uncalibrated notifiable pathogens still accept caller values', () => {
    const result = orderStandstill(herdOf(base()), {
      pathogen: 'enteric',
      standstillDays: 7,
      severity: 0.4,
    });
    expect(result.standstillDays).toBe(7);
    expect(result.herd.disease?.severity).toBe(0.4);
  });
});

describe('LH-04 HPAI control zones block every sale outlet', () => {
  function zoned(): FarmState {
    return withHerd(base(), {
      disease: {
        pathogen: 'high_path_ai',
        severity: 1,
        daysRemaining: 10,
        quarantined: false,
        controlZoneMiles: 6.2,
      },
    });
  }

  test('positive: a layer inside the persisted zone is refused at the gate', () => {
    const state = zoned();
    const herd = herdOf(state);
    expect(insideControlZone(herd, 3)).toBe(true);
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: 4,
      currentTick: 16,
      distanceToInfectedPremisesMiles: 3,
    });
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
    expect(gate.enablingTool).toBe('manage_livestock action:standstill_status');
  });

  test('negative: outside the zone and a flock without a zone clear the gate', () => {
    const state = zoned();
    const herd = herdOf(state);
    expect(insideControlZone(herd, 6.2)).toBe(false);
    const outside = livestockSaleGate(state, {
      herd,
      ordinal: 4,
      currentTick: 16,
      distanceToInfectedPremisesMiles: 7,
    });
    expect(outside.code).toBe(LIVESTOCK_SALE_GATE_CODES.OK);
    const clean = base();
    const noZone = livestockSaleGate(clean, {
      herd: herdOf(clean),
      ordinal: 4,
      currentTick: 16,
      distanceToInfectedPremisesMiles: 1,
    });
    expect(noZone.code).toBe(LIVESTOCK_SALE_GATE_CODES.OK);
  });
});

describe('LH-16 registering a healthy flock keeps the egg multiplier at 1', () => {
  test('a seeded flock with shell 100 pays no phantom 0.96 discount', () => {
    const registered = registerPoultryCycle(base(), 'H-001');
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    expect(
      registered.state.livestock
        .find((herd) => herd.id === 'H-001')
        ?.poultryCycle?.batches.find((batch) => batch.phase === 'laying')
        ?.shellQualityPct,
    ).toBe(100);
    expect(eggShellQualityMultiplier(registered.state)).toBe(1);
  });

  test('a genuinely degraded shell quality still discounts eggs', () => {
    expect(heatIntakeFactor(36)).toBeLessThan(1);
    const registered = registerPoultryCycle(base(), 'H-001');
    if (!registered.ok) throw new Error(registered.code);
    const degraded: FarmState = {
      ...registered.state,
      livestock: registered.state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              ...(herd.poultryCycle === undefined
                ? {}
                : {
                    poultryCycle: {
                      ...herd.poultryCycle,
                      batches: herd.poultryCycle.batches.map((batch) => ({
                        ...batch,
                        shellQualityPct: 70,
                      })),
                    },
                  }),
            }
          : herd,
      ),
    };
    expect(eggShellQualityMultiplier(degraded)).toBeCloseTo(0.7, 5);
  });
});
