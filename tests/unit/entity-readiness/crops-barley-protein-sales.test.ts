/** Barley test-weight/protein sales chain regressions (sales-readiness v2 report 16). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import { maltingBarleyHarvestSettlement } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { barleyProteinPctFromNitrogen } from '../../../src/farmbench/engine/crop-nutrients.ts';
import { applyFertilizerWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  grainTestWeightBand,
  harvestGradeForCrop,
  MALTING_PROTEIN_BAND_PCT,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { settleZonedHarvest } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { harvestExplainView } from '../../../src/farmbench/engine/observe-views.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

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

function zonedBarleyState(): {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
} {
  const fixture = requireCatalog();
  const base = buildStartingState(fixture);
  const field = base.fields[0];
  if (field === undefined) throw new Error('fixture has no field');
  const stand = {
    ...barleyStand(),
    stage: 'mature' as const,
    gddAccrued: 1100,
    cumulativeQuality: 0.9,
  };
  const { cropStand: _cropStand, ...fieldWithoutStand } = field;
  const zonedField = {
    ...fieldWithoutStand,
    zones: [
      {
        id: 'Z-01',
        acres: field.acres / 2,
        standStatus: 'active' as const,
        cropStand: stand,
      },
      {
        id: 'Z-02',
        acres: field.acres / 2,
        standStatus: 'active' as const,
        cropStand: stand,
      },
    ],
    zoneSoils: { 'Z-01': field.soil, 'Z-02': field.soil },
    zoneHistories: {},
    fieldHistory: [],
  };
  return {
    state: {
      ...base,
      fields: [zonedField, ...base.fields.slice(1)],
      inventory: [
        ...base.inventory,
        {
          id: 'L-TEST-N',
          productId: 'fertilizer-n',
          quantity: 100_000,
          unit: 'lb',
          valueCents: 1_000_000,
        },
      ],
    },
    field: zonedField,
  };
}

function fertilizeOrder(
  field: FarmState['fields'][number],
  rateLbPerAcre: number,
): WorkOrderState {
  return {
    id: 'WO-TEST-N-PROGRAM',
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
    },
  } as WorkOrderState;
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
describe('F5 light test weight is reachable from live harvest state', () => {
  test('a poor-quality barley stand crosses the published floor', () => {
    const band = grainTestWeightBand('barley', 0.15);
    expect(band.testWeightLbPerBu).toBeLessThan(band.minTestWeightLbPerBu);
    expect(
      harvestGradeForCrop({
        cropId: 'barley',
        moisturePct: 12,
        testWeightLbPerBu: band.testWeightLbPerBu,
        gradeCeilingPct: 13,
        minTestWeightLbPerBu: band.minTestWeightLbPerBu,
      }),
    ).toBe('light test weight');
  });

  test('a strong barley stand still reaches US No. 1', () => {
    const band = grainTestWeightBand('barley', 0.95);
    expect(
      harvestGradeForCrop({
        cropId: 'barley',
        moisturePct: 12,
        testWeightLbPerBu: band.testWeightLbPerBu,
        gradeCeilingPct: 13,
        minTestWeightLbPerBu: band.minTestWeightLbPerBu,
      }),
    ).toBe('US No. 1');
  });
});

// @lat: [[crop-operations#Nutrient uptake and settlement]]
describe('F7 soil N alone can grade a barley lot malting', () => {
  test('no recorded pass still settles malting when soil N is in band', () => {
    const settled = maltingBarleyHarvestSettlement({
      cropId: 'barley',
      soilNSupplyLbAc: 84.8,
      harvestMoisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    });
    expect(settled.proteinPct).toBeCloseTo(
      barleyProteinPctFromNitrogen({
        nitrogenRateLbAc: 0,
        soilNSupplyLbAc: 84.8,
      }),
      5,
    );
    expect(settled.grade).toBe('malting');
    expect(settled.factor).toBeGreaterThan(1);
  });

  test('soil N below the band still settles feed', () => {
    const settled = maltingBarleyHarvestSettlement({
      cropId: 'barley',
      soilNSupplyLbAc: 20,
      harvestMoisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    });
    expect(settled.grade).toBe('feed');
  });
});

// @lat: [[crop-operations#Nutrient uptake and settlement]]
describe('F1 zoned harvest consumes the recorded N program', () => {
  test('a zoned barley field records the program and settles its protein', () => {
    const fixture = requireCatalog();
    const { state, field } = zonedBarleyState();
    const order = fertilizeOrder(field, 80);
    const applied = applyFertilizerWorkOrder(
      state,
      order,
      order.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { readonly kind: 'fertilize_soil' }
      >,
      initialClock(),
    );
    const fieldAfter = applied.fields[0];
    if (fieldAfter === undefined) throw new Error('missing field');
    expect(fieldAfter.proteinInputs?.nitrogenRateLbAc).toBe(80);
    expect(fieldAfter.proteinInputs?.proteinPct).toBeGreaterThanOrEqual(
      MALTING_PROTEIN_BAND_PCT.min,
    );
    expect(fieldAfter.proteinInputs?.proteinPct).toBeLessThanOrEqual(
      MALTING_PROTEIN_BAND_PCT.max,
    );
    expect(fieldAfter.zoneSoils?.['Z-01']?.nitrogenKgHa).toBeGreaterThan(
      field.soil.nitrogenKgHa,
    );
    expect(fieldAfter.zoneSoils?.['Z-02']?.nitrogenKgHa).toBeGreaterThan(
      field.soil.nitrogenKgHa,
    );

    const zone = fieldAfter.zones?.[0];
    if (zone?.cropStand === undefined) throw new Error('missing zone stand');
    const crop = fixture.crops.crops.find(
      (candidate) => candidate.id === 'barley',
    );
    const settlement = settleZonedHarvest({
      state: applied,
      order: {
        id: 'WO-ZONE-HARVEST',
        operation: 'harvest',
        fieldId: field.id,
        acres: zone.acres,
        zones: [{ id: zone.id, acres: zone.acres }],
        machineId: null,
        effectData: { kind: 'harvest_crop', cropId: 'barley' },
        status: 'complete',
      } as unknown as WorkOrderState,
      field: fieldAfter,
      zone: zone as never,
      stand: zone.cropStand as never,
      crop,
      acres: zone.acres,
      referencePriceCentsPerUnit: crop?.base_price?.amount_cents ?? 0,
      clock: { yearIndex: 0, day: 280, phase: 'afternoon', ticks: 0 },
      seed: 'zoned-protein-parity',
    });
    expect(settlement.proteinPct).toBeCloseTo(
      fieldAfter.proteinInputs?.proteinPct ?? 0,
      5,
    );
  });
});

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
describe('F4/F8/F9 spot malting premium, gradient and price field', () => {
  test('sell_spot pays the premium with a within-band gradient and one paid price', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const st = () =>
      session.run.state as FarmState & {
        inventory: readonly Record<string, unknown>[];
      };
    const makeLot = (id: string, proteinPct: number, grade: string) => ({
      id,
      productId: 'barley',
      quantity: 1000,
      unit: 'bu',
      moisturePct: 12,
      testWeight: 50,
      grade,
      valueCents: 1000 * 450,
      proteinPct,
      germinationPct: 96,
      storageStructureId: 'elevator',
      harvestReport: {
        yieldPotentialPerAcre: 100,
        biologicalYieldPerAcre: 90,
        harvestedYieldPerAcre: 85,
        cumulativeDailyQuality: 0.9,
        qualityHistory: [],
        proteinPct,
        germinationPct: 96,
      },
    });
    const optimal = makeLot('L-TEST-MALT-OPTIMAL', 11, 'malting');
    const edge = makeLot('L-TEST-MALT-EDGE', 9.1, 'malting');
    const feed = makeLot('L-TEST-FEED', 12.8, 'feed');
    (session.run as unknown as { state: unknown }).state = {
      ...st(),
      inventory: [...st().inventory, optimal, edge, feed],
    };
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');

    const sell = async (lotId: string) => {
      const result = await invokeTool(session, 'sell_spot', {
        lotId,
        crop: 'barley',
        quantity: 1000,
      });
      expect(result.code).toBe('OK');
      return result.data as {
        priceCentsPerUnit: number;
        effectivePriceCentsPerUnit: number;
        marketQuoteCentsPerUnit: number;
        maltingApplied: boolean;
        maltingPremiumCentsPerBu: number;
        maltingFeedDiscountCentsPerBu: number;
      };
    };
    const optimalSale = await sell(optimal.id);
    const edgeSale = await sell(edge.id);
    const feedSale = await sell(feed.id);

    expect(optimalSale.priceCentsPerUnit).toBe(
      optimalSale.effectivePriceCentsPerUnit,
    );
    expect(optimalSale.marketQuoteCentsPerUnit).toBeGreaterThan(0);
    expect(optimalSale.maltingApplied).toBe(true);
    expect(optimalSale.maltingPremiumCentsPerBu).toBe(150);
    expect(optimalSale.priceCentsPerUnit).toBeGreaterThan(
      optimalSale.marketQuoteCentsPerUnit,
    );
    // Within-band protein keeps a cash gradient: off-optimum pays less.
    expect(edgeSale.maltingPremiumCentsPerBu).toBeLessThan(
      optimalSale.maltingPremiumCentsPerBu,
    );
    expect(edgeSale.priceCentsPerUnit).toBeLessThan(
      optimalSale.priceCentsPerUnit,
    );
    expect(feedSale.maltingApplied).toBe(false);
    expect(feedSale.maltingFeedDiscountCentsPerBu).toBe(40);
    expect(feedSale.priceCentsPerUnit).toBeLessThan(
      optimalSale.priceCentsPerUnit,
    );
  });
});

// @lat: [[tools#Agent tools#Observations]]
describe('F2 certified dealer seed quality and F6 observation ranking', () => {
  test('certified dealer seed reaches the malting gate and rejects caller claims', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const forged = await invokeTool(session, 'order_input', {
      product: 'seed-barley',
      quantity: 3600,
      germinationPct: 100,
    });
    expect(forged.code).toBe('VALIDATION_ERROR');
    const order = await invokeTool(session, 'order_input', {
      product: 'seed-barley',
      quantity: 3600,
    });
    expect(order.code).not.toBe('VALIDATION_ERROR');
    const seedLot = (order.data as { seedLot?: { germinationPct?: number } })
      .seedLot;
    expect(seedLot?.germinationPct).toBeGreaterThanOrEqual(95);
  });

  test('a harvested barley lot is not hidden behind starter consumables', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const st = () => session.run.state as FarmState;
    const lot = {
      id: 'L-F-001-Z1-BARLEY',
      productId: 'barley',
      quantity: 1200,
      unit: 'bu',
      moisturePct: 12,
      testWeight: 50.6,
      grade: 'malting',
      valueCents: 1200 * 450,
      proteinPct: 11.2,
      germinationPct: 96,
      storageStructureId: 'elevator',
      harvestReport: {
        yieldPotentialPerAcre: 90,
        biologicalYieldPerAcre: 80,
        harvestedYieldPerAcre: 76,
        cumulativeDailyQuality: 0.88,
        qualityHistory: [],
        proteinPct: 11.2,
        germinationPct: 96,
      },
    };
    (session.run as unknown as { state: unknown }).state = {
      ...st(),
      inventory: [...st().inventory, lot],
    };
    const obs = await invokeTool(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
    const sales = (
      obs.data as {
        sales?: { saleableLots?: { lotId: string }[]; buyerTerms?: unknown };
      }
    ).sales;
    expect(sales?.saleableLots?.map((row) => row.lotId)).toContain(lot.id);
    expect(sales?.buyerTerms).not.toBeUndefined();
  });
});

// @lat: [[tools#Agent tools#Observations]]
describe('F11/F12 pre-harvest protein and N tool hints', () => {
  test('a zoned barley field exposes projected protein and N enabling tools', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const { state } = zonedBarleyState();
    (session.run as unknown as { state: unknown }).state = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === 'F-001'
          ? {
              ...field,
              proteinInputs: {
                nitrogenRateLbAc: 80,
                soilNSupplyLbAc: 84.8,
                proteinPct: 11.81,
                passes: [],
              },
            }
          : field,
      ),
    };
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    const row = ((status.data as { fields: readonly Record<string, unknown>[] })
      .fields ?? [])[0];
    expect(row?.['projectedGrainProteinPct']).toBe(11.81);
    expect(
      (
        row?.['projectedGrainProteinHint'] as {
          nitrogenEnablingTools?: string[];
        }
      )?.nitrogenEnablingTools,
    ).toEqual(
      expect.arrayContaining([
        'buy_machine',
        'unlay_machine',
        'configure_machine',
        'fertilise_field',
      ]),
    );

    const firstField = state.fields[0];
    if (firstField === undefined) throw new Error('missing field');
    const explain = harvestExplainView(firstField, session.run.state, '1');
    expect(explain?.qualitySplit.proteinPct).not.toBeNull();
    expect(explain?.qualitySplit.maltingProteinBandPct).toEqual([
      MALTING_PROTEIN_BAND_PCT.min,
      MALTING_PROTEIN_BAND_PCT.max,
    ]);
  });
});
