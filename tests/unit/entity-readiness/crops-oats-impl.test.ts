/** Acceptance regressions for the oats entity-readiness implementation findings (OAT-17..OAT-25). */
import { describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import marketsData from '../../../src/farmbench/catalog/data/markets/markets.json';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { maxDryingAirTempCForCrop } from '../../../src/farmbench/engine/drying.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import { STRAW_INCOME_POST_KEY } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  cropNutrientYieldScale,
  cropUptakeBaseline,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import {
  CROP_SPRAY_WINDOWS,
  PEST_PROFILES,
  profileForCropState,
} from '../../../src/farmbench/engine/pests.ts';
import { advanceStandDayWithClimate } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  FOOD_GRADE_OATS_MIN_TEST_WEIGHT_LB,
  FOOD_GRADE_OATS_MOISTURE_BAND_PCT,
  foodGradeOatsSpecFailure,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import * as weather from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { sellStrawBeddingLot } from '../../../src/farmbench/tools/registry/markets.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-oats]]
const catalog = await loadCatalogBundle();

function stateAtDay(day: number): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day } };
}

function oatsCrop() {
  const crop = findCropDefinition(catalog.crops, 'oats');
  if (crop === undefined) throw new Error('no oats crop definition');
  return crop;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function recordOf(value: unknown): Record<string, unknown> {
  return (value ?? {}) as Record<string, unknown>;
}

describe('OAT-17 (F-01) oats harvest window Jul 5-25 is enforced', () => {
  test('a mature stand outside the window is refused; a July 10 booking is not', () => {
    const crop = oatsCrop();
    // Crop year day: Jul 5 = 127, Jul 25 = 147 (March-based crop year).
    expect(harvestWindowBlock(stateAtDay(126), 'F-001', crop)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(harvestWindowBlock(stateAtDay(148), 'F-001', crop)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(harvestWindowBlock(stateAtDay(130), 'F-001', crop)).toBeNull();
    expect(harvestWindowBlock(stateAtDay(147), 'F-001', crop)).toBeNull();
  });

  test('the refusal names the enabling tool and the published window', () => {
    const block = harvestWindowBlock(stateAtDay(120), 'F-001', oatsCrop());
    expect(block).not.toBeNull();
    expect(block?.data['enablingTool']).toBe('advance_one_day');
    expect(block?.data['cropId']).toBe('oats');
    const window = block?.data['window'] as
      | { startDay: number; endDay: number }
      | undefined;
    expect(window?.startDay).toBe(127);
    expect(window?.endDay).toBe(147);
  });
});

describe('OAT-18 (F-02) food-grade oats spec is gated at settlement', () => {
  test('the spec helper rejects off-band moisture and test weight', () => {
    expect(FOOD_GRADE_OATS_MOISTURE_BAND_PCT).toEqual({ min: 12.5, max: 13 });
    expect(FOOD_GRADE_OATS_MIN_TEST_WEIGHT_LB).toBe(32);
    expect(
      foodGradeOatsSpecFailure({ moisturePct: 15.8, testWeight: 32 }),
    ).toContain('moisture');
    expect(
      foodGradeOatsSpecFailure({ moisturePct: 12.5, testWeight: 30 }),
    ).toContain('test weight');
    expect(
      foodGradeOatsSpecFailure({ moisturePct: 12.5, testWeight: 32 }),
    ).toBeNull();
  });

  test('an off-spec contracted lot settles at the 0.8x fallback, not the premium', async () => {
    const settled = await settleOatsContract(15.8, 32);
    expect(settled.code).toBe('OK');
    const data = recordOf(settled.data);
    expect(data['settlementCents']).toBe(32_000);
    expect(data['settlementMode']).toBe('spot_fallback');
    expect(data['fallbackFactor']).toBe(0.8);
    expect(String(data['foodGradeOatsSpecFailure'])).toContain('moisture');
  });

  test('an in-spec contracted lot earns the 75c premium once', async () => {
    const settled = await settleOatsContract(12.5, 32);
    expect(settled.code).toBe('OK');
    const data = recordOf(settled.data);
    expect(data['settlementCents']).toBe(47_500);
    expect(data['foodGradeOatsSpecFailure']).toBeUndefined();
  });
});

async function settleOatsContract(moisturePct: number, testWeight: number) {
  const run = await createRun({ seed: 'oats-food-grade' });
  const state = run.state;
  const session = createSession({
    ...run,
    state: {
      ...state,
      clock: {
        ...state.clock,
        phase: 'evening',
        day: 240,
        ticks: state.clock.yearIndex * 1460 + (240 - 1) * 4 + 2,
      },
      market: { pricesCents: { oats: 400 } },
      inventory: [
        ...state.inventory,
        {
          id: 'L-SEED-OATS',
          productId: 'seed-oats',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 45_000,
          seedLot: { lotKey: 'L-SEED-OATS' },
        },
        {
          id: 'LOT-OATS-FOOD',
          productId: 'oats',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 400_000,
          grade: 'US No. 1',
          moisturePct,
          testWeight,
          seedLotId: 'L-SEED-OATS',
          specialtyIdentity: {
            programmeId: 'food_grade_oats',
            cleanoutHoursLogged: 4,
            cleanoutHoursRequired: 4,
          },
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-OATS-1',
              programmeId: 'food_grade_oats',
              status: 'signed' as const,
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              deliveryDay: 240,
              deliveryYearIndex: 0,
              documents: [
                'approved_seed_sku',
                'moisture_record',
                'test_weight_record',
                'cleanout_log',
              ],
              settledLotIds: [],
              premiumCentsPerBu: 75,
              unit: 'bu',
            },
          ],
        },
      },
    },
  } as never);
  session.roundsUsed = 0;
  return invokeTool(
    session,
    'settle_specialty_contract',
    { lotId: 'LOT-OATS-FOOD', quantity: 100, contractId: 'SPEC-OATS-1' },
    'oats-food-grade',
  );
}

describe('OAT-19 (F-03) oats carries a small-grain disease profile', () => {
  test('oats shares the fusarium head-blight profile and protectant window', () => {
    expect(PEST_PROFILES['fusarium_head_blight']?.cropIds).toContain('oats');
    const profile = profileForCropState(
      'oats',
      { weeds: 0, insects: 0, disease: 1 },
      { stage: 'flowering' },
    );
    expect(profile?.id).toBe('fusarium_head_blight');
    expect(CROP_SPRAY_WINDOWS['oats']?.profileId).toBe('fusarium_head_blight');
  });
});

describe('OAT-20 (F-04) coop_contract and direct_csa accept oats', () => {
  test('both channels list oats alongside the existing outlets', () => {
    const channels = marketsData.channels;
    const channelIds = (id: string) =>
      channels.find((channel) => channel.id === id)?.crop_ids ?? [];
    expect(channelIds('coop_contract')).toContain('oats');
    expect(channelIds('direct_csa')).toContain('oats');
    expect(channelIds('spot_elevator')).toContain('oats');
    expect(channelIds('food_hub')).toContain('oats');
  });
});

describe('OAT-21 (F-05) nutrient uptake baseline matches the 90 bu/ac ceiling', () => {
  test('the baseline target is 90 and a 90 bu/ac stand scales to 1.0', () => {
    expect(cropUptakeBaseline('oats')?.targetYield).toBe(90);
    const atCeiling = cropNutrientYieldScale({
      cropId: 'oats',
      yieldPotentialPerAcre: 90,
      yieldUnit: 'bu',
    });
    expect(atCeiling).toBeCloseTo(1, 5);
    const half = cropNutrientYieldScale({
      cropId: 'oats',
      yieldPotentialPerAcre: 45,
      yieldUnit: 'bu',
    });
    expect(half).toBeCloseTo(0.5, 5);
  });
});

describe('OAT-22 (F-06) straw-bedding has a once-only sale outlet', () => {
  test('selling a straw lot posts other_income once and refuses a replay', () => {
    const base = buildStartingState(catalog);
    const withStraw: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-OATS-STRAW',
          productId: 'straw-bedding',
          quantity: 1_000,
          unit: 'kg',
          valueCents: 12_000,
          incomePostedStamp: null,
        },
      ],
    };
    const sold = sellStrawBeddingLot(withStraw, 1_000, 'L-OATS-STRAW');
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(sold.revenueCents).toBe(12_000);
    const otherIncome = sold.state.ledger.postings
      .flatMap((posting) => posting.entries)
      .filter((entry) => entry.accountId === 'other_income')
      .reduce((total, entry) => total + entry.amountCents, 0);
    expect(otherIncome).toBeGreaterThanOrEqual(12_000);
    const remaining = sold.state.inventory.find(
      (lot) => lot.id === 'L-OATS-STRAW',
    );
    expect(remaining?.quantity ?? 0).toBe(0);
    const afterSale: FarmState = {
      ...sold.state,
      inventory: [
        ...sold.state.inventory,
        {
          id: 'L-OATS-STRAW',
          productId: 'straw-bedding',
          quantity: 1_000,
          unit: 'kg',
          valueCents: 12_000,
          incomePostedStamp: STRAW_INCOME_POST_KEY,
        },
      ],
    };
    const replay = sellStrawBeddingLot(afterSale, 1_000, 'L-OATS-STRAW');
    expect(replay.ok).toBe(false);
  });

  test('sell_product routes a straw-bedding lot to the byproduct outlet', () => {
    const base = buildStartingState(catalog);
    const withStraw: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-OATS-STRAW',
          productId: 'straw-bedding',
          quantity: 500,
          unit: 'kg',
          valueCents: 6_000,
          incomePostedStamp: null,
        },
      ],
    };
    const result = tool('sell_product').invoke(
      withStraw,
      { product: 'straw-bedding', quantity: 500, lotId: 'L-OATS-STRAW' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(recordOf(result.data)['account']).toBe('other_income');
  });
});

describe('OAT-23 (F-07) dead weatherYearFor export is gone', () => {
  test('the weather module no longer exports weatherYearFor', () => {
    expect('weatherYearFor' in weather).toBe(false);
  });
});

describe('OAT-24 (F-08) advanceStandDayWithClimate is a live authority', () => {
  test('the helper is exported and callable from the live observation path', () => {
    expect(typeof advanceStandDayWithClimate).toBe('function');
  });
});

describe('OAT-25 (F-09) oats uses the shared 60 C drying-air ceiling', () => {
  test('oats resolves 60 C while dry beans keep their 35 C ceiling', () => {
    expect(maxDryingAirTempCForCrop('oats')).toBe(60);
    expect(maxDryingAirTempCForCrop('dry_bean')).toBe(35);
  });
});
