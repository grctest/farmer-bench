/** Barley entity-readiness report regressions (F-01..F-07, 2026-12-29 audit). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import { applyFertilizerWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  germinationAfterHeatDamage,
  grainGradeAfterDryingBatch,
  maltingBarleyQuality,
  maltingClaimForLot,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  cropHeatDamageShare,
  effectiveDryingAirTempC,
  effectiveGradeForLot,
  maxDryingAirTempCForCrop,
  setDryingAirTempC,
} from '../../../src/farmbench/engine/drying.ts';
import { harvestGerminationPctForBarley } from '../../../src/farmbench/engine/harvest.ts';
import { maltingBarleyPriceAdjustment } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { spotQuoteForLot } from '../../../src/farmbench/engine/markets.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function barleyStand() {
  return createCropStand({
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
  });
}

function barleyFieldState(options: { stand: boolean }): {
  state: FarmState;
  field: FarmState['fields'][number];
} {
  const fixture = requireCatalog();
  const base = buildStartingState(fixture);
  const field = base.fields[0];
  if (field === undefined) throw new Error('fixture has no field');
  const { cropStand: _removed, ...bare } = field;
  const nextField = options.stand
    ? { ...bare, cropStand: barleyStand() }
    : bare;
  return {
    state: {
      ...base,
      fields: [nextField, ...base.fields.slice(1)],
      inventory: [
        ...base.inventory,
        {
          id: 'L-NITROGEN',
          productId: 'fertilizer-n',
          quantity: 500_000,
          unit: 'lb',
          valueCents: 5_000_000,
        },
      ],
    },
    field: nextField,
  };
}

function nitrogenOrder(
  field: FarmState['fields'][number],
  id: string,
  rateLbPerAcre: number,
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
      growthStageAtApplication: 'pre_plant',
    },
  };
}

function applyPrePlantN(
  state: FarmState,
  field: FarmState['fields'][number],
  rate: number,
  id: string,
): FarmState {
  const order = nitrogenOrder(field, id, rate);
  return applyFertilizerWorkOrder(
    state,
    order,
    order.effectData as Extract<
      NonNullable<WorkOrderState['effectData']>,
      { readonly kind: 'fertilize_soil' }
    >,
    initialClock(),
  );
}

function barleyLotState(options: {
  readonly grade: string;
  readonly moisturePct: number;
  readonly valueCents?: number;
  readonly dryingTempC?: number;
}): { state: FarmState; lotId: string } {
  const fixture = requireCatalog();
  const base = buildStartingState(fixture);
  const lotId = 'L-BARLEY-DRY';
  const lot = {
    id: lotId,
    productId: 'barley',
    quantity: 1000,
    unit: 'bu',
    valueCents: options.valueCents ?? 450_000,
    grade: options.grade,
    moisturePct: options.moisturePct,
    proteinPct: 11,
    germinationPct: 96,
    harvestReport: {
      yieldPotentialPerAcre: 0,
      biologicalYieldPerAcre: 0,
      harvestedYieldPerAcre: 0,
      cumulativeDailyQuality: 0.9,
      qualityHistory: [],
      proteinPct: 11,
      germinationPct: 96,
    },
  };
  const baseState: FarmState = {
    ...base,
    inventory: [...base.inventory, lot as FarmState['inventory'][number]],
  };
  const state =
    options.dryingTempC === undefined
      ? baseState
      : setDryingAirTempC(baseState, 'barley', options.dryingTempC, {
          allowOverCeiling: true,
        }).state;
  return { state, lotId };
}

function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const fixture = requireCatalog();
  const tool = findTool('manage_storage');
  if (tool === undefined) throw new Error('manage_storage is not registered');
  return tool.invoke(state, args, { catalog: fixture });
}

// @lat: [[crop-operations#Nutrient uptake and settlement]]
describe('F-04 pre-plant nitrogen feeds the malting protein program', () => {
  test('pre-plant N on an empty field records proteinInputs', () => {
    const { state, field } = barleyFieldState({ stand: false });
    const applied = applyPrePlantN(state, field, 80, 'WO-PRE-N');
    const inputs = applied.fields[0]?.proteinInputs;
    expect(inputs?.nitrogenRateLbAc).toBe(80);
    expect(inputs?.proteinPct).toBeGreaterThanOrEqual(9);
    expect(inputs?.proteinPct).toBeLessThanOrEqual(12.5);
  });

  test('a pre-plant-only program still grades malting through the shared claim', () => {
    const { state, field } = barleyFieldState({ stand: false });
    const applied = applyPrePlantN(state, field, 80, 'WO-PRE-N2');
    const claim = maltingClaimForLot({
      proteinPct: applied.fields[0]?.proteinInputs?.proteinPct,
      moisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    });
    expect(claim.accepted).toBe(true);
    expect(claim.grade).toBe('malting');
  });
});

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]]
describe('F-02 harvest germination is harvest-time grain truth', () => {
  test('an on-time dry harvest keeps malting germination', () => {
    const germ = harvestGerminationPctForBarley({
      seedGerminationPct: 96,
      daysDelayed: 0,
      rainMm: 0,
      sproutDamagePct: 0,
    });
    expect(germ).toBeGreaterThanOrEqual(95);
  });

  test('a 14-day-late wet harvest falls below the 95% malting gate', () => {
    const germ = harvestGerminationPctForBarley({
      seedGerminationPct: 96,
      daysDelayed: 14,
      rainMm: 12,
    });
    expect(germ).toBeLessThan(95);
    expect(
      maltingBarleyQuality({
        proteinPct: 11,
        moisturePct: 12,
        germinationPct: germ,
      }).grade,
    ).toBe('feed');
  });
});

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
describe('F-03 the 43 C malting drying ceiling is enforced', () => {
  test('the crop ceilings resolve to 43 C for barley', () => {
    expect(maxDryingAirTempCForCrop('barley')).toBe(43);
    expect(effectiveDryingAirTempC(undefined, 'barley')).toBe(43);
    expect(
      cropHeatDamageShare(
        { dryingTempC: 40, moisturePct: 18, exposureHours: 6 },
        'barley',
      ),
    ).toBe(0);
    expect(
      cropHeatDamageShare(
        { dryingTempC: 50, moisturePct: 18, exposureHours: 6 },
        'barley',
      ),
    ).toBeGreaterThan(0);
  });

  test('a 50 C setpoint is refused by default and reachable only over-ceiling', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const capped = setDryingAirTempC(state, 'barley', 50);
    expect(capped.airTemperatureC).toBe(43);
    expect(capped.capped).toBe(true);
    expect(capped.overCeiling).toBe(false);
    const hot = setDryingAirTempC(state, 'barley', 50, {
      allowOverCeiling: true,
    });
    expect(hot.airTemperatureC).toBe(50);
    expect(hot.overCeiling).toBe(true);
    expect(hot.predictedHeatDamageShare).toBeGreaterThan(0);
  });

  test('over-ceiling drying damage drops germination below the malting gate', () => {
    const share = cropHeatDamageShare(
      { dryingTempC: 50, moisturePct: 18, exposureHours: 6 },
      'barley',
    );
    expect(germinationAfterHeatDamage(96, share)).toBeLessThan(95);
  });

  test('dry_batch at 50 C marks heat damage and drops lot germination', () => {
    const { state, lotId } = barleyLotState({
      grade: 'malting',
      moisturePct: 17,
      dryingTempC: 50,
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId,
      targetMoisturePct: 12.5,
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find((item) => item.id === lotId);
    expect(lot?.grade).toBe('heat_damaged');
    expect(lot?.germinationPct).toBeLessThan(95);
  });
});

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
describe('F-01/F-05 malting re-grade and one shared claim', () => {
  test('a feed barley lot dried to 12.5% regains malting grade', () => {
    expect(
      grainGradeAfterDryingBatch({
        productId: 'barley',
        grade: 'feed',
        moisturePct: 12.5,
        safeMoistureMaxPct: 13,
        proteinPct: 11,
        germinationPct: 96,
        cumulativeQuality: 0.9,
      }),
    ).toBe('malting');
  });

  test('an out-of-spec lot stays feed after drying', () => {
    expect(
      grainGradeAfterDryingBatch({
        productId: 'barley',
        grade: 'feed',
        moisturePct: 17,
        safeMoistureMaxPct: 13,
        proteinPct: 11,
        germinationPct: 96,
      }),
    ).toBe('feed');
    expect(
      grainGradeAfterDryingBatch({
        productId: 'barley',
        grade: 'feed',
        moisturePct: 12.5,
        safeMoistureMaxPct: 13,
        proteinPct: 13,
        germinationPct: 96,
      }),
    ).toBe('feed');
  });

  test('effectiveGradeForLot re-derives malting only for an in-spec dried lot', () => {
    const base = {
      productId: 'barley',
      moisturePct: 12.5,
      proteinPct: 11,
      germinationPct: 96,
      harvestReport: { cumulativeDailyQuality: 0.9 },
    };
    expect(effectiveGradeForLot({ ...base, grade: 'feed' })).toBe('malting');
    expect(
      effectiveGradeForLot({ ...base, grade: 'feed', moisturePct: 14 }),
    ).toBe('feed');
    expect(
      effectiveGradeForLot({
        ...base,
        grade: 'feed',
        storageQuality: { gradeAtStorageEntry: 'malting' },
      }),
    ).toBe('feed');
  });

  test('spot and elevator price the same dried in-spec lot at the malting grade', () => {
    const adjustment = maltingBarleyPriceAdjustment({
      grade: 'malting',
      proteinPct: 11,
      moisturePct: 12.5,
      germinationPct: 96,
    });
    expect(adjustment.specsMet).toBe(true);
    expect(adjustment.premiumCentsPerBu).toBeGreaterThan(0);
    const failed = maltingBarleyPriceAdjustment({
      grade: 'feed',
      proteinPct: 13,
      moisturePct: 12.5,
      germinationPct: 96,
    });
    expect(failed.specsMet).toBe(false);
    expect(failed.feedDiscountCentsPerBu).toBeGreaterThan(0);
  });

  test('dry_batch to 12.5% re-grades a feed lot to malting for spot pricing', () => {
    const { state, lotId } = barleyLotState({
      grade: 'feed',
      moisturePct: 17,
    });
    const result = manageStorage(state, {
      action: 'dry_batch',
      lotId,
      targetMoisturePct: 12.5,
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find((item) => item.id === lotId);
    expect(lot?.moisturePct).toBe(12.5);
    expect(lot?.grade).toBe('malting');
    const quote = spotQuoteForLot(result.state, lotId);
    expect(quote.grade).toBe('malting');
  });
});

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
describe('F-06 malting value factor peaks at the 11% protein centre', () => {
  test('protein 11 scores above the band edges', () => {
    const atCentre = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 96,
    });
    const atLow = maltingBarleyQuality({
      proteinPct: 9,
      moisturePct: 12,
      germinationPct: 96,
    });
    const atHigh = maltingBarleyQuality({
      proteinPct: 12.5,
      moisturePct: 12,
      germinationPct: 96,
    });
    expect(atCentre.valueFactor).toBeGreaterThan(atLow.valueFactor);
    expect(atCentre.valueFactor).toBeGreaterThan(atHigh.valueFactor);
  });
});

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
describe('F-07 field status publishes the barley final planting day', () => {
  test('get_field_status reports finalPlantingDay 125 for a barley stand', () => {
    const fixture = requireCatalog();
    const { state, field } = barleyFieldState({ stand: true });
    const tool = findTool('get_field_status');
    if (tool === undefined)
      throw new Error('get_field_status is not registered');
    const result = tool.invoke(
      state,
      { field_ids: [field.id] },
      {
        catalog: fixture,
      },
    );
    expect(result.code).toBe('OK');
    const rows = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields;
    expect(
      (rows[0]?.['crop'] as { finalPlantingDay?: number } | undefined)
        ?.finalPlantingDay,
    ).toBe(125);
  });
});
