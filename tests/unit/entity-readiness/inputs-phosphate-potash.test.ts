/** Entity-readiness regressions for the phosphate/potash inputs (PK-01..PK-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { nutrientCalibrationHooks } from '../../../src/farmbench/engine/crop-nutrients.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { deliverDueInputOrders } from '../../../src/farmbench/engine/input-market.ts';
import {
  burnFactorsForSoil,
  PK_BURN_MIN_SOIL_KGHA,
  PK_BURN_RATIO_TRIGGER,
} from '../../../src/farmbench/engine/nutrient-burn.ts';
import { cropPotentialNutrientUptakeKgHa } from '../../../src/farmbench/engine/nutrient-demand.ts';
import {
  FERTILIZER_SEASONAL_MAX_PASSES,
  FERTILIZER_SHELF_LIFE_DAYS,
  fertilizerExpiryDayForDelivery,
  fertilizerMaxRateLbPerAcre,
  fertilizerSeasonalMaxLbPerAcre,
  isPkPastApplicationWindow,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  runoffDepthForEvent,
  runoffForField,
} from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { createFertilizerWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function withStock(
  state: FarmState,
  productId: string,
  quantity: number,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.productId !== productId),
      {
        id: `L-PK-${productId}`,
        productId,
        quantity,
        unit: 'lb',
        valueCents: quantity * 58,
      },
    ],
  };
}

const CORN_STAND = {
  cropId: 'corn',
  baseTempC: 10,
  gddTarget: 1_400,
  plantingDay: 120,
  plantingYear: 0,
  stage: 'vegetative' as const,
  gddAccrued: 600,
  dailyQuality: 1,
  cumulativeQuality: 1,
  qualityAccumulator: null,
  qualityHistory: [],
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6] as const,
  yieldPotentialPerAcre: 180,
  yieldUnit: 'bu',
} as const;

function withStand(
  state: FarmState,
  stand: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, cropStand: stand as never } : field,
    ),
  };
}

describe('phosphate/potash entity readiness (PK-01..PK-14)', () => {
  test('PK-01: delivered fertilizer lots carry the published shelf-life expiry', async () => {
    expect(FERTILIZER_SHELF_LIFE_DAYS).toBeGreaterThan(0);
    expect(fertilizerExpiryDayForDelivery('fertilizer-p2o5', 10)).toBe(
      10 + FERTILIZER_SHELF_LIFE_DAYS,
    );
    expect(
      fertilizerExpiryDayForDelivery('fertilizer-k2o', 200),
    ).toBeUndefined();

    const run = await createRun({ seed: 'pk01-delivery' });
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-p2o5',
      quantity: 5_000,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(ordered.code);
    expect((await invokeTool(session, 'advance_one_day')).code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.productId === 'fertilizer-p2o5',
    );
    expect(lot?.productExpiryDay).toBe(2 + FERTILIZER_SHELF_LIFE_DAYS);

    // A lot past its stamped expiry is refused; the fresh delivery is not.
    const expiredState: FarmState = {
      ...session.run.state,
      clock: clockAtTick((FERTILIZER_SHELF_LIFE_DAYS + 10) * 4),
    };
    const blocked = createFertilizerWorkOrder(
      expiredState,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 100 },
      { catalog, seed: 'pk01-expired' },
    );
    expect(blocked.code).toBe('EXPIRED_PRODUCT');
    const fresh = createFertilizerWorkOrder(
      session.run.state,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 100 },
      { catalog, seed: 'pk01-fresh' },
    );
    expect(['OK', 'QUEUED']).toContain(fresh.code);
  });

  test('PK-02: empty P/K inventory names order_input as the next enabling tool', async () => {
    const run = await createRun({ seed: 'pk02-stock' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const empty = await invokeTool(session, 'get_nutrient_status', {
      fieldId: field.id,
    });
    const emptyData = empty.data as {
      enablingTool: string;
      fertilizerStock: Record<
        string,
        { onHandLb: number; enablingTool: string }
      >;
    };
    expect(emptyData.enablingTool).toBe('order_input');
    expect(emptyData.fertilizerStock['fertilizer-p2o5']?.enablingTool).toBe(
      'order_input',
    );
    const refusal = await invokeTool(session, 'fertilise_field', {
      field_id: field.id,
      product_id: 'fertilizer-p2o5',
      rate_lb_ac: 100,
    });
    expect(refusal.code).toBe('INSUFFICIENT_INVENTORY');
    expect((refusal.data as { enablingTool?: string }).enablingTool).toBe(
      'order_input',
    );

    const stockedState = withStock(session.run.state, 'fertilizer-p2o5', 5_000);
    const stocked = await invokeTool(
      createSession({ ...run, state: stockedState }),
      'get_nutrient_status',
      { fieldId: field.id },
    );
    expect((stocked.data as { enablingTool: string }).enablingTool).toBe(
      'fertilise_field',
    );
  });

  test('PK-03: get_field_status runoff matches the engine settlement input', async () => {
    const run = await createRun({ seed: 'pk03-runoff' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: FIELD,
    });
    const row = (
      status.data as {
        fields: {
          fieldId: string;
          runoffPKgHa: number;
          runoffKKgHa: number;
          localWeather: { precipMm: number };
        }[];
      }
    ).fields.find((entry) => entry.fieldId === FIELD);
    if (row === undefined) throw new Error('missing field status row');
    const field = session.run.state.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    if (field === undefined) throw new Error('missing field');
    const expected = runoffForField({
      field,
      precipMm: runoffDepthForEvent({ precipMm: row.localWeather.precipMm }),
    });
    expect(row.runoffPKgHa).toBe(
      Math.round(expected.phosphorusKgHa * 100) / 100,
    );
    expect(row.runoffKKgHa).toBe(
      Math.round(expected.potassiumKgHa * 100) / 100,
    );
  });

  test('PK-04: get_nutrient_status publishes the oxide/elemental conversion and deferral', async () => {
    const run = await createRun({ seed: 'pk04-conversion' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_nutrient_status', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      conversion: Record<string, unknown>;
      applicationGuidance: {
        phosphorus: { recommendation: string };
        potassium: { recommendation: string };
        soilTestPpm: number | null;
        soilTestKppm: number | null;
      };
      soil: { phosphorusKgHa: number; potassiumKgHa: number };
    };
    expect(data.conversion['soilBasis']).toBe('elemental kg/ha');
    expect(data.conversion['catalogBasis']).toContain('P2O5');
    expect(typeof data.conversion['elementalPKgHaPerP2O5LbPerAcre']).toBe(
      'number',
    );
    expect(typeof data.conversion['elementalKKgHaPerK2OLbPerAcre']).toBe(
      'number',
    );
    // No completed soil test: guidance stays deferred, never an invented rate.
    expect(data.applicationGuidance.phosphorus.recommendation).toBe('deferred');
    expect(data.applicationGuidance.potassium.recommendation).toBe('deferred');
    expect(data.applicationGuidance.soilTestPpm).toBeNull();
    expect(data.applicationGuidance.soilTestKppm).toBeNull();
  });

  test('PK-05: P/K burn band is reachable and over-application is warned at booking', () => {
    // Reachable: two maximum-rate P2O5 passes push the pool into the band.
    const cornDemand = {
      totalNitrogen:
        cropPotentialNutrientUptakeKgHa('corn', 'nitrogen', 1) ?? 0,
      totalPhosphorus:
        cropPotentialNutrientUptakeKgHa('corn', 'phosphorus', 1) ?? 0,
      totalPotassium:
        cropPotentialNutrientUptakeKgHa('corn', 'potassium', 1) ?? 0,
    };
    const healthy = burnFactorsForSoil({
      soilNitrogenKgHa: 0,
      soilPhosphorusKgHa: 100,
      soilPotassiumKgHa: 300,
      ...cornDemand,
    });
    expect(healthy.phosphorusBurn).toBe(1);
    expect(healthy.potassiumBurn).toBe(1);
    // One max-rate P2O5 pass adds ~147 kg P/ha; two push soil past the trigger.
    const overApplied = burnFactorsForSoil({
      soilNitrogenKgHa: 0,
      soilPhosphorusKgHa: PK_BURN_MIN_SOIL_KGHA + 200,
      soilPotassiumKgHa: 1_000,
      ...cornDemand,
    });
    expect(overApplied.phosphorusBurn).toBeLessThan(1);
    expect(overApplied.potassiumBurn).toBeLessThan(1);
    expect(PK_BURN_RATIO_TRIGGER).toBe(4);

    // Booking a pass that would enter the band returns a visible warning.
    const base = withStand(
      withStock(buildStartingState(catalog), 'fertilizer-p2o5', 20_000),
      CORN_STAND,
    );
    const highP: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              soil: { ...field.soil, phosphorusKgHa: 400 },
            }
          : field,
      ),
    };
    const warned = createFertilizerWorkOrder(
      highP,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 100 },
      { catalog, seed: 'pk05-warn' },
    );
    expect(['OK', 'QUEUED']).toContain(warned.code);
    expect(
      (warned.data as { warnings?: readonly string[] }).warnings ?? [],
    ).toContainEqual(expect.stringContaining('phosphorus_over_application'));
    const normal = createFertilizerWorkOrder(
      base,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 100 },
      { catalog, seed: 'pk05-normal' },
    );
    expect(['OK', 'QUEUED']).toContain(normal.code);
    expect(
      (normal.data as { warnings?: readonly string[] }).warnings ?? [],
    ).not.toContainEqual(
      expect.stringContaining('phosphorus_over_application'),
    );
  });

  test('PK-06: the per-pass ceiling is published and enforced', async () => {
    expect(fertilizerMaxRateLbPerAcre('fertilizer-p2o5', 'corn')).toBe(300);
    expect(fertilizerMaxRateLbPerAcre('fertilizer-k2o', 'corn')).toBe(300);
    const run = await createRun({ seed: 'pk06-maxrate' });
    const session = createSession(run);
    const read = await invokeTool(session, 'get_nutrient_status', {
      fieldId: FIELD,
    });
    expect(
      (
        read.data as {
          fertilizerStock: Record<string, { maxRateLbPerAcre?: number }>;
        }
      ).fertilizerStock['fertilizer-p2o5']?.maxRateLbPerAcre,
    ).toBe(300);

    const state = withStock(session.run.state, 'fertilizer-p2o5', 20_000);
    const over = createFertilizerWorkOrder(
      state,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 301 },
      { catalog, seed: 'pk06-over' },
    );
    expect(over.code).toBe('RATE_ABOVE_MAX');
    expect(
      (over.data as { maximumRateLbPerAcre?: number }).maximumRateLbPerAcre,
    ).toBe(300);
    const atCeiling = createFertilizerWorkOrder(
      state,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 299 },
      { catalog, seed: 'pk06-ok' },
    );
    expect(['OK', 'QUEUED']).toContain(atCeiling.code);
  });

  test('PK-07: duplicate and cumulative P/K passes are refused, staged passes pass', async () => {
    expect(FERTILIZER_SEASONAL_MAX_PASSES).toBe(2);
    expect(fertilizerSeasonalMaxLbPerAcre('fertilizer-p2o5', 'corn')).toBe(600);
    const base = withStock(
      buildStartingState(catalog),
      'fertilizer-p2o5',
      40_000,
    );
    const first = createFertilizerWorkOrder(
      base,
      {
        fieldId: FIELD,
        productId: 'fertilizer-p2o5',
        rateLbPerAc: 100,
        growthStageAtApplication: 'pre_plant',
      },
      { catalog, seed: 'pk07-dup' },
    );
    expect(['OK', 'QUEUED']).toContain(first.code);
    const duplicate = createFertilizerWorkOrder(
      first.state,
      {
        fieldId: FIELD,
        productId: 'fertilizer-p2o5',
        rateLbPerAc: 100,
        growthStageAtApplication: 'pre_plant',
      },
      { catalog, seed: 'pk07-dup' },
    );
    expect(duplicate.code).toBe('DUPLICATE_APPLICATION');
    // A distinct staged pass is not a duplicate.
    const staged = createFertilizerWorkOrder(
      first.state,
      {
        fieldId: FIELD,
        productId: 'fertilizer-p2o5',
        rateLbPerAc: 100,
        growthStageAtApplication: 'side_dress',
      },
      { catalog, seed: 'pk07-staged' },
    );
    expect(['OK', 'QUEUED']).toContain(staged.code);
    // Two max passes fit the seasonal ceiling; a third is refused.
    let state = base;
    for (const stage of ['pre_plant', 'side_dress'] as const) {
      const pass = createFertilizerWorkOrder(
        state,
        {
          fieldId: FIELD,
          productId: 'fertilizer-p2o5',
          rateLbPerAc: 300,
          growthStageAtApplication: stage,
        },
        { catalog, seed: 'pk07-seasonal' },
      );
      expect(['OK', 'QUEUED']).toContain(pass.code);
      state = pass.state;
    }
    const third = createFertilizerWorkOrder(
      state,
      {
        fieldId: FIELD,
        productId: 'fertilizer-p2o5',
        rateLbPerAc: 300,
        growthStageAtApplication: 'top_dress',
      },
      { catalog, seed: 'pk07-seasonal' },
    );
    expect(third.code).toBe('SEASONAL_RATE_ABOVE_MAX');
  });

  test('PK-08: P/K passes after flowering are refused with the window code', () => {
    expect(isPkPastApplicationWindow('fertilizer-p2o5', 'flowering')).toBe(
      true,
    );
    expect(isPkPastApplicationWindow('fertilizer-p2o5', 'vegetative')).toBe(
      false,
    );
    expect(isPkPastApplicationWindow('fertilizer-n', 'flowering')).toBe(false);
    const base = withStock(
      buildStartingState(catalog),
      'fertilizer-p2o5',
      10_000,
    );
    const late = createFertilizerWorkOrder(
      withStand(base, { ...CORN_STAND, stage: 'flowering' }),
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 100 },
      { catalog, seed: 'pk08-late' },
    );
    expect(late.code).toBe('PK_APPLICATION_WINDOW');
    expect((late.data as { enablingTool?: string }).enablingTool).toBe(
      'get_nutrient_status',
    );
    const onTime = createFertilizerWorkOrder(
      base,
      { fieldId: FIELD, productId: 'fertilizer-p2o5', rateLbPerAc: 100 },
      { catalog, seed: 'pk08-ok' },
    );
    expect(['OK', 'QUEUED']).toContain(onTime.code);
  });

  test('PK-09: buildObservation logistics counts an in-transit input order', async () => {
    const run = await createRun({ seed: 'pk09-pending' });
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-p2o5',
      quantity: 1000,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(ordered.code);
    const obs = buildObservation(session.run.state);
    expect(obs.v6?.logistics?.pendingInputs).toBe(1);
    expect(obs.pendingInputs.length).toBe(1);
    expect((await invokeTool(session, 'advance_one_day')).code).toBe('OK');
    const delivered = buildObservation(session.run.state);
    expect(delivered.v6?.logistics?.pendingInputs).toBe(0);
  });

  test('PK-10: the P/K alert fires on a real runoff event, not the opening pool', () => {
    const freshBase: FarmState = {
      ...buildStartingState(catalog),
      fields: buildStartingState(catalog).fields.map((field) => ({
        ...field,
        erosionLossKgHa: 0,
      })),
    };
    const quiet = environmentalReadinessAlerts(freshBase, undefined);
    expect(quiet.some((alert) => alert.id === `nutrient:status:${FIELD}`)).toBe(
      false,
    );

    const richP: FarmState = withStand(
      {
        ...freshBase,
        fields: freshBase.fields.map((field) =>
          field.id === FIELD
            ? { ...field, soil: { ...field.soil, phosphorusKgHa: 80 } }
            : field,
        ),
      },
      CORN_STAND,
    );
    const wetWeather = { ...dailyWeather('pk10-wet', 1), precipMm: 60 };
    const alerts = environmentalReadinessAlerts(richP, wetWeather);
    const nutrient = alerts.find(
      (alert) => alert.id === `nutrient:status:${FIELD}`,
    );
    if (nutrient === undefined) throw new Error('missing nutrient alert');
    expect((nutrient.data as { cause?: string }).cause).toBe('runoff');
  });

  test('PK-11: get_nutrient_status accepts the advertised crop override', async () => {
    const run = await createRun({ seed: 'pk11-crop' });
    const session = createSession(run);
    for (const key of ['cropId', 'crop_id', 'crop'] as const) {
      const result = await invokeTool(session, 'get_nutrient_status', {
        fieldId: FIELD,
        [key]: 'corn',
      });
      expect(result.code, key).toBe('OK');
      expect((result.data as { cropId?: string }).cropId).toBe('corn');
      expect(
        (result.data as { nitrogenRecommendationLbAc?: number })
          .nitrogenRecommendationLbAc,
      ).toBe(148);
    }
    const unknown = await invokeTool(session, 'get_nutrient_status', {
      fieldId: 'F-999',
      crop_id: 'corn',
    });
    expect(['UNKNOWN_ID', 'NOT_FOUND']).toContain(unknown.code);
  });

  test('PK-14: fixed-seed purchase+application cost and physical response are evidenced', async () => {
    const seed = 'p2o5-k2o-audit-20261229';
    const base = await createRun({ seed });
    // The seeded opening puts a supplier strike on days 1-4.
    const dayOne = createSession(base);
    const struck = await invokeTool(dayOne, 'order_input', {
      product: 'fertilizer-p2o5',
      quantity: 4_000,
    });
    expect(struck.code).toBe('STOCK_OUT');

    const run = { ...base, state: { ...base.state, clock: clockAtTick(16) } };
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const openingP = field.soil.phosphorusKgHa;
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-p2o5',
      quantity: 4_000,
    });
    expect(ordered.code).toBe('OK');
    const orderData = ordered.data as { unitPriceCents: number };
    // Deliver on the due morning (day 6) without ticking a whole day.
    const delivered = deliverDueInputOrders({
      ...session.run.state,
      clock: clockAtTick(20),
    });
    session.run = { ...session.run, state: delivered };
    const booked = await invokeTool(session, 'fertilise_field', {
      field_id: field.id,
      product_id: 'fertilizer-p2o5',
      rate_lb_ac: 100,
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = session.run.state.workOrders.at(-1);
    if (order === undefined) throw new Error('missing work order');
    const settled = applyCropWorkOrderCompletion(
      session.run.state,
      { ...order, status: 'complete', progressPct: 100 },
      catalog.crops,
      session.run.state.clock,
    );
    const afterP = settled.fields.find((f) => f.id === field.id)?.soil
      .phosphorusKgHa;
    // 100 lb/ac P2O5 = 0.4891 * 100 = 48.91 kg/ha elemental P.
    expect((afterP ?? 0) - openingP).toBeCloseTo(48.91, 1);
    expect(orderData.unitPriceCents).toBeGreaterThan(0);
    expect(nutrientCalibrationHooks().phosphorusResponse.evidenceStatus).toBe(
      'provisional',
    );
  });

  test('PK-12: order_input echoes ignored price keys with the catalog price', async () => {
    const run = await createRun({ seed: 'pk12-ignored' });
    const session = createSession(run);
    const withPrice = await invokeTool(session, 'order_input', {
      product: 'fertilizer-p2o5',
      quantity: 1000,
      priceCents: 1,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(withPrice.code);
    const data = withPrice.data as {
      unitPriceCents: number;
      ignoredArgs?: readonly string[];
    };
    expect(data.unitPriceCents).toBe(60);
    expect(data.ignoredArgs).toContain('priceCents');
    const clean = await invokeTool(
      createSession({ ...run, state: buildStartingState(catalog) }),
      'order_input',
      { product: 'fertilizer-p2o5', quantity: 1000 },
    );
    expect(['OK', 'PARTIAL_FILL']).toContain(clean.code);
    expect(
      (clean.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toBeUndefined();
  });
});
