/** Acceptance regressions for the barley entity-readiness fixes (B-01..B-13). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import { barleyProteinPctFromNitrogen } from '../../../src/farmbench/engine/crop-nutrients.ts';
import { applyFertilizerWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  advanceStoredCropQuality,
  grainGradeAfterStorageDays,
  MALTING_DON_REJECT_RISK_PCT,
  MALTING_PROTEIN_BAND_PCT,
  maltingBarleyQuality,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { assertLotSaleable } from '../../../src/farmbench/engine/elevator.ts';
import { harvestToInventory } from '../../../src/farmbench/engine/harvest.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { maltingContractClaimStatus } from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractSettlementMode,
  hasReplantTriggerForCrop,
  replantTriggered,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function withBarleyField(fixture: NonNullable<typeof catalog>): {
  state: FarmState;
  field: FarmState['fields'][number];
} {
  const state = buildStartingState(fixture);
  const field = state.fields[0];
  if (field === undefined) throw new Error('fixture has no field');
  const nScale = 60 / Math.max(1e-9, field.soil.nitrogenKgHa);
  const barleyField = {
    ...field,
    soil: {
      ...field.soil,
      nitrogenKgHa: 60,
      nitrateNitrogenKgHa: field.soil.nitrateNitrogenKgHa * nScale,
      ammoniumNitrogenKgHa: field.soil.ammoniumNitrogenKgHa * nScale,
    },
    cropStand: createCropStand({
      cropId: 'barley',
      baseTempC: 4,
      upperTempC: 28,
      gddTarget: 1100,
      plantingDay: 90,
      plantingYear: 0,
      vernalizationIncluded: false,
      vernalizationHours: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 95,
      yieldUnit: 'bu',
    }),
  };
  return {
    state: {
      ...state,
      fields: [barleyField, ...state.fields.slice(1)],
      inventory: [
        ...state.inventory,
        {
          id: 'L-BARLEY-N',
          productId: 'fertilizer-n',
          quantity: 100_000,
          unit: 'lb',
          valueCents: 1_000_000,
        },
      ],
    },
    field: barleyField,
  };
}

function nitrogenOrder(
  field: FarmState['fields'][number],
  id: string,
  rateLbPerAcre: number,
  stage?: 'pre_plant' | 'side_dress' | 'top_dress',
): WorkOrderState {
  return {
    id,
    operation: 'fertilize',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre,
      ...(stage === undefined ? {} : { growthStageAtApplication: stage }),
    },
  };
}

function applyN(
  state: FarmState,
  field: FarmState['fields'][number],
  id: string,
  rate: number,
  stage?: 'pre_plant' | 'side_dress' | 'top_dress',
): FarmState {
  return applyFertilizerWorkOrder(
    state,
    nitrogenOrder(field, id, rate, stage),
    nitrogenOrder(field, id, rate, stage).effectData as Extract<
      NonNullable<WorkOrderState['effectData']>,
      { readonly kind: 'fertilize_soil' }
    >,
    initialClock(),
  );
}

// @lat: [[crop-operations#Nutrient uptake and settlement]]
describe('B-01 split nitrogen accumulates into the persisted protein input', () => {
  test('two 40 lb pre-plant passes equal one 80 lb pass at equivalent timing', () => {
    const fixture = requireCatalog();
    const { state, field } = withBarleyField(fixture);
    const split = applyN(
      applyN(state, field, 'N-1', 40, 'pre_plant'),
      field,
      'N-2',
      40,
      'pre_plant',
    );
    const single = applyN(state, field, 'N-3', 80, 'pre_plant');
    const splitInputs = split.fields[0]?.proteinInputs;
    const singleInputs = single.fields[0]?.proteinInputs;
    expect(splitInputs?.nitrogenRateLbAc).toBe(80);
    expect(splitInputs?.passes?.length).toBe(2);
    expect(splitInputs?.proteinPct).toBe(singleInputs?.proteinPct);
    expect(
      maltingBarleyQuality({
        proteinPct: splitInputs?.proteinPct ?? 0,
        moisturePct: 12,
        germinationPct: 96,
      }).grade,
    ).toBe(
      maltingBarleyQuality({
        proteinPct: singleInputs?.proteinPct ?? 0,
        moisturePct: 12,
        germinationPct: 96,
      }).grade,
    );
  });

  test('a cumulative 160 lb program overshoots the band whether split or single', () => {
    const fixture = requireCatalog();
    const { state, field } = withBarleyField(fixture);
    let split = state;
    for (let i = 1; i <= 4; i += 1) {
      split = applyN(split, field, `N-S${i}`, 40, 'pre_plant');
    }
    const single = applyN(state, field, 'N-BIG', 160, 'pre_plant');
    for (const inputs of [
      split.fields[0]?.proteinInputs,
      single.fields[0]?.proteinInputs,
    ]) {
      expect(inputs?.nitrogenRateLbAc).toBe(160);
      expect(inputs?.proteinPct).toBeGreaterThan(MALTING_PROTEIN_BAND_PCT.max);
      expect(
        maltingBarleyQuality({
          proteinPct: inputs?.proteinPct ?? 0,
          moisturePct: 12,
          germinationPct: 96,
        }).grade,
      ).toBe('feed');
    }
  });
});

// @lat: [[crops#Crop quality and rotation memory]]
describe('B-02 Fusarium/DON risk rejects malting grade and premium', () => {
  test('high DON risk rejects an otherwise in-spec malting lot', () => {
    const rejected = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12.5,
      germinationPct: 96,
      donRiskPct: 80,
      fusariumRejected: true,
    });
    expect(rejected.accepted).toBe(false);
    expect(rejected.grade).toBe('feed');
    const claim = maltingContractClaimStatus({
      proteinPct: 11,
      moisturePct: 12.5,
      germinationPct: 96,
      donRiskPct: MALTING_DON_REJECT_RISK_PCT + 1,
    });
    expect(claim.specsMet).toBe(false);
  });

  test('a clean in-spec lot still grades malting exactly once', () => {
    const clean = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12.5,
      germinationPct: 96,
      donRiskPct: 10,
      fusariumRejected: false,
    });
    expect(clean.grade).toBe('malting');
    expect(clean.valueFactor).toBeGreaterThan(1);
    expect(
      maltingContractClaimStatus({
        proteinPct: 11,
        moisturePct: 12.5,
        germinationPct: 96,
        donRiskPct: 10,
      }).specsMet,
    ).toBe(true);
  });

  test('harvestToInventory persists DON risk on the lot', () => {
    const lot = harvestToInventory({
      id: 'L-DON',
      cropId: 'barley',
      harvestedQuantity: 100,
      unit: 'bu',
      valueCentsPerUnit: 450,
      donRiskPct: 78,
      fusariumRejected: true,
    });
    expect(lot.donRiskPct).toBe(78);
    expect(lot.fusariumRejected).toBe(true);
  });
});

// @lat: [[events-markets#Markets and prices]]
describe('B-03 severe-moisture and mycotoxin gates apply across outlets', () => {
  test('a 16% barley lot is refused by the shared severe-moisture gate', () => {
    const fixture = requireCatalog();
    const gate = assertLotSaleable(
      { productId: 'barley', unit: 'bu', moisturePct: 16 },
      fixture.grainHandling as never,
    );
    expect(gate).not.toBeNull();
    expect(gate?.severeMoistureGatePct).toBe(15);
    expect(gate?.enablingTool).toBe('manage_storage');
  });

  test('the downgrade is consequential: a sample lot cannot earn the malting price', () => {
    const priced = (grade: string) =>
      settledLotPriceCents({
        quantity: 100,
        valueCents: 45_000,
        grade,
        marketPriceCentsPerUnit: 450,
      }).priceCentsPerUnit;
    expect(priced('sample')).toBeLessThan(priced('malting'));
  });

  test('a dry low-mycotoxin lot is not rejected by the severe gate', () => {
    const fixture = requireCatalog();
    expect(
      assertLotSaleable(
        { productId: 'barley', unit: 'bu', moisturePct: 12.5 },
        fixture.grainHandling as never,
      ),
    ).toBeNull();
  });
});

describe('B-04 no-contract barley takes the published 0.8 fallback', () => {
  test('uncontracted barley is a spot fallback; a signed buyer is a contract', () => {
    expect(contractSettlementMode('barley', false)).toBe('spot_fallback');
    expect(contractSettlementMode('barley', true)).toBe('contract');
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);
  });
});

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
describe('B-05 get_field_status projects grain protein for barley', () => {
  function fieldRow(proteinPct: number) {
    const fixture = requireCatalog();
    const { state, field } = withBarleyField(fixture);
    const withProtein = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              proteinInputs: {
                nitrogenRateLbAc: 80,
                proteinPct,
                passes: [],
              },
            }
          : candidate,
      ),
    };
    const result = tool('get_field_status').invoke(
      withProtein,
      { field_ids: [field.id] },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const rows = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields;
    return rows[0];
  }

  test('an 80 lb N program shows an in-band projection with enabling tools', () => {
    const row = fieldRow(
      barleyProteinPctFromNitrogen({
        nitrogenRateLbAc: 80,
        soilNSupplyLbAc: 20,
      }),
    );
    expect(row?.['projectedGrainProteinPct']).toBeGreaterThanOrEqual(
      MALTING_PROTEIN_BAND_PCT.min,
    );
    expect(row?.['projectedGrainProteinPct']).toBeLessThanOrEqual(
      MALTING_PROTEIN_BAND_PCT.max,
    );
    expect(row?.['projectedGrainProteinHint']).toMatchObject({
      enablingTools: ['get_malting_n_guidance', 'fertilise_field'],
    });
  });

  test('an over-fertilized field projects above the band without throwing', () => {
    const row = fieldRow(14);
    expect(row?.['projectedGrainProteinPct']).toBeGreaterThan(
      MALTING_PROTEIN_BAND_PCT.max,
    );
  });
});

describe('B-06 / B-10 / B-11 / B-12 crop guide is barley-specific', () => {
  test('guide publishes identity, FS25 provenance, moisture gates and stage aliases', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool('get_crop_guide').invoke(
      state,
      { crop: 'barley' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly catalog?: {
        readonly name: string;
        readonly fs25ReferenceNote: string;
        readonly flags?: readonly string[];
      };
      readonly barleyNote?: string;
      readonly stageAliasesForSpringGrains?: unknown;
      readonly moistureGates?: { readonly severeGatePct: number };
      readonly soilTempGatesC?: unknown;
      readonly moistureSettlementNote?: string;
    };
    expect(data['catalog']).toMatchObject({
      name: 'Barley (spring type)',
      fs25ReferenceNote:
        'provenance-only FS25 rate; not used for planted population',
    });
    expect(data['catalog']?.flags).toEqual(
      expect.arrayContaining([
        'stubble_crop',
        'straw_yielding',
        'storage_sensitive',
      ]),
    );
    expect(data['barleyNote']).toContain('tillering');
    expect(data['stageAliasesForSpringGrains']).toEqual({
      vegetative: 'tillering',
      flowering: 'heading',
    });
    expect(data['moistureGates']?.severeGatePct).toBe(15);
    expect(data['soilTempGatesC']).toMatchObject({
      canonical: 4,
      calibratedSpringGrain: 3,
    });
    expect(data['moistureSettlementNote']).toContain('preview-only');
  });

  test('an unknown crop still returns OK with no fabricated window', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool('get_crop_guide').invoke(
      state,
      { crop: 'not_a_crop' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { window: unknown }).window).toBeNull();
  });
});

describe('B-07 barley gains a population replant trigger', () => {
  test('a crust-thinned barley stand inside the deadline recommends replant', () => {
    expect(hasReplantTriggerForCrop('barley')).toBe(true);
    expect(replantTriggered('barley', 1_000_000, 100)).toBe(true);
  });

  test('a healthy stand or a late stand never recommends replant', () => {
    expect(replantTriggered('barley', 1_200_000, 100)).toBe(false);
    expect(replantTriggered('barley', 1_000_000, 130)).toBe(false);
  });
});

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
describe('B-08 one shared malting protein band across surfaces', () => {
  test('12.0% grades malting while 13.0% grades feed everywhere', () => {
    expect(MALTING_PROTEIN_BAND_PCT).toEqual({ min: 9, max: 12.5 });
    expect(
      maltingBarleyQuality({
        proteinPct: 12,
        moisturePct: 12,
        germinationPct: 96,
      }).grade,
    ).toBe('malting');
    expect(
      maltingBarleyQuality({
        proteinPct: 13,
        moisturePct: 12,
        germinationPct: 96,
      }).grade,
    ).toBe('feed');
    expect(
      maltingContractClaimStatus({
        proteinPct: 12,
        moisturePct: 12,
        germinationPct: 96,
      }).specsMet,
    ).toBe(true);
    expect(
      maltingContractClaimStatus({
        proteinPct: 13,
        moisturePct: 12,
        germinationPct: 96,
      }).specsMet,
    ).toBe(false);
  });

  test('the N guidance tool publishes the same band', () => {
    const fixture = requireCatalog();
    const result = tool('get_malting_n_guidance').invoke(
      buildStartingState(fixture),
      {},
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    expect(
      (result.data as { targetProteinPct: number[] }).targetProteinPct,
    ).toEqual([MALTING_PROTEIN_BAND_PCT.min, MALTING_PROTEIN_BAND_PCT.max]);
  });
});

describe('B-13 stored malting/feed lots regrade without double shrink', () => {
  test('malting ages to feed then sample; feed ages to sample', () => {
    expect(grainGradeAfterStorageDays('malting', 30)).toBe('malting');
    expect(grainGradeAfterStorageDays('malting', 200)).toBe('feed');
    expect(grainGradeAfterStorageDays('malting', 400)).toBe('sample');
    expect(grainGradeAfterStorageDays('feed', 400)).toBe('sample');
    expect(grainGradeAfterStorageDays('US No. 1', 30)).toBe('US No. 1');
  });

  test('the night sweep regrades a stored grain lot without shrinking it again', () => {
    const fixture = requireCatalog();
    const { state } = withBarleyField(fixture);
    const lot = {
      id: 'L-STORED-MALT',
      productId: 'barley',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 450_000,
      grade: 'malting',
      moisturePct: 14,
      storageQuality: {
        cropId: 'barley',
        storability: 0.8,
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    };
    const next = advanceStoredCropQuality(
      [lot as (typeof state.inventory)[number]],
      { yearIndex: 0, day: 200, phase: 'night', ticks: 200 },
    )[0];
    expect(next?.grade).toBe('feed');
    expect(next?.quantity).toBe(1_000);
    expect(next?.valueCents).toBe(450_000);
  });
});
