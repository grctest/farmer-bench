/** Split-N growth-stage efficacy. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { TICKS_PER_CROP_YEAR } from '../../../src/farmbench/core/calendar.ts';
import { poundsPerAcreToKilogramsPerHectare } from '../../../src/farmbench/core/units.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { nitrogenRetentionForApplication } from '../../../src/farmbench/engine/fertilizer.ts';
import {
  isFertilizerProductExpired,
  isSplitNStage,
  isTopDressPastCutoff,
  mixingPadSpillOutcome,
  splitNitrogenEfficacy,
  spreaderUniformityOutcome,
  ureaIncorporationEfficacy,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createFertilizerWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import { fallNitrogenOrderCheck } from '../../../src/farmbench/tools/work-order-planning.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#split-N growth-stage efficacy]]
describe('split-N growth-stage efficacy', () => {
  test('single upfront pass leaches before peak demand', () => {
    const single = splitNitrogenEfficacy(['pre_plant']);
    expect(single.efficacyFactor).toBeCloseTo(0.67);
    expect(single.genuineSplit).toBe(false);
    expect(single.warnings).toHaveLength(1);
  });

  test('same-stage split discounts the second layer', () => {
    const jammed = splitNitrogenEfficacy(['side_dress', 'side_dress']);
    expect(jammed.efficacyFactor).toBeCloseTo(0.75);
    expect(jammed.genuineSplit).toBe(false);
  });

  test('two genuine stages secure the full rate (~1.5x upfront)', () => {
    const split = splitNitrogenEfficacy(['pre_plant', 'side_dress']);
    expect(split.efficacyFactor).toBe(1);
    expect(split.genuineSplit).toBe(true);
    expect(split.warnings).toHaveLength(0);
    expect(split.efficacyFactor / 0.67).toBeCloseTo(1.5, 1);
  });

  test('rejects empty staging and validates stage tags', () => {
    expect(() => splitNitrogenEfficacy([])).toThrow(RangeError);
    expect(isSplitNStage('top_dress')).toBe(true);
    expect(isSplitNStage('fall')).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#fertilizer retention composition]]
describe('fertilizer retention composition', () => {
  test('fall retention is assessed when timing hints are omitted', () => {
    const assessment = fallNitrogenOrderCheck({
      productId: 'fertilizer-n',
      rateLbPerAcre: 100,
      applicationDay: 280,
      soilTempC: 15,
    });
    expect(assessment).toMatchObject({ allowed: true, form: 'urea' });
    expect(assessment?.retentionFactor).toBeCloseTo(0.875);
  });

  test('fall, split, and incorporation factors all reduce retained nitrogen', () => {
    expect(
      nitrogenRetentionForApplication({
        persistedRetentionFactor: 0.75,
        splitNitrogenEfficacyFactor: 0.67,
        ureaIncorporationEfficacyFactor: 0.55,
      }),
    ).toBeCloseTo(0.75 * 0.67 * 0.55);
    expect(() =>
      nitrogenRetentionForApplication({ persistedRetentionFactor: 1.01 }),
    ).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#top-dress cut-off gate]]
describe('top-dress cut-off gate', () => {
  test('top-dress past flowering is past the cut-off', () => {
    expect(isTopDressPastCutoff('corn', 'top_dress', 'flowering')).toBe(true);
    expect(isTopDressPastCutoff('corn', 'top_dress', 'mature')).toBe(true);
    expect(isTopDressPastCutoff('corn', 'side_dress', 'flowering')).toBe(false);
    expect(isTopDressPastCutoff('corn', 'top_dress', 'vegetative')).toBe(false);
    expect(isTopDressPastCutoff(undefined, 'top_dress', 'flowering')).toBe(
      false,
    );
  });

  test('fertilize creation blocks top-dress past the cut-off', async () => {
    const run = await createRun({ seed: 'chunk-b-top-dress-cutoff' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N',
          productId: 'fertilizer-n',
          quantity: 5_000,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
      fields: [
        {
          ...field,
          cropStand: {
            cropId: 'corn',
            baseTempC: 10,
            gddTarget: 1_400,
            plantingDay: 120,
            plantingYear: 0,
            stage: 'flowering' as const,
            gddAccrued: 900,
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
          },
        },
      ],
    };
    const blocked = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 60,
        growth_stage: 'top_dress',
      },
      { catalog, seed: run.seed },
    );
    expect(blocked.code).toBe('TOP_DRESS_CUTOFF');
  });
});

// @lat: [[unit-engine#Engine unit tests#urea incorporation timing]]
describe('urea incorporation timing', () => {
  test('unincorporated urea ahead of rain loses N', () => {
    const lost = ureaIncorporationEfficacy({
      form: 'urea',
      incorporationPlanned: false,
      rainMmBeforeIncorporation: 20,
    });
    expect(lost.efficacyFactor).toBeCloseTo(0.55);
    expect(lost.warnings).toHaveLength(1);
    expect(
      ureaIncorporationEfficacy({
        form: 'urea',
        incorporationPlanned: true,
        rainMmBeforeIncorporation: 20,
      }).efficacyFactor,
    ).toBe(1);
    expect(
      ureaIncorporationEfficacy({
        form: 'uan',
        incorporationPlanned: false,
        rainMmBeforeIncorporation: 20,
      }).efficacyFactor,
    ).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#spreader uniformity and product handling]]
describe('spreader uniformity and product handling', () => {
  test('worn spreader delivers below plan and records actual', () => {
    const worn = spreaderUniformityOutcome({
      plannedRateLbPerAcre: 150,
      wornSpreader: true,
    });
    expect(worn.actualRateLbPerAcre).toBeLessThan(150);
    expect(worn.warnings).toHaveLength(1);
    const calibrated = spreaderUniformityOutcome({
      plannedRateLbPerAcre: 150,
      uniformityPct: 95,
    });
    expect(calibrated.actualRateLbPerAcre).toBeCloseTo(150, 0);
    expect(calibrated.warnings).toHaveLength(0);
  });

  test('expired product is blocked unless overridden', () => {
    expect(
      isFertilizerProductExpired({ expiredStock: true, currentDay: 100 })
        .blocked,
    ).toBe(true);
    // Caller overrides are ignored: only persisted lot state can clear expiry.
    expect(
      isFertilizerProductExpired({
        expiredStock: true,
        currentDay: 100,
        expiredOverride: true,
      }).blocked,
    ).toBe(true);
    expect(
      isFertilizerProductExpired({ expiryDay: 90, currentDay: 100 }).expired,
    ).toBe(true);
  });

  test('fertilize creation blocks expired stock with an explicit code', async () => {
    const run = await createRun({ seed: 'chunk-b-expired-product' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N-EXPIRED',
          productId: 'fertilizer-n',
          quantity: 5_000,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
    };
    // Expiry is a persisted lot marker: the caller flag is ignored and echoed.
    const blocked = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 100,
      },
      { catalog, seed: run.seed },
    );
    expect(blocked.code).toBe('EXPIRED_PRODUCT');
    const fresh = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N-FRESH',
          productId: 'fertilizer-n',
          quantity: 5_000,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
    };
    const allowed = createFertilizerWorkOrder(
      fresh,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 100,
        expired_stock: true,
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(allowed.code);
  });

  test('mixing-pad spill posts cleanup instead of washing away', () => {
    const spill = mixingPadSpillOutcome({ spillKg: 10, contained: false });
    expect(spill.cleanupCostCents).toBeGreaterThan(0);
    expect(spill.warnings).toHaveLength(1);
    const wellhead = mixingPadSpillOutcome({
      spillKg: 10,
      contained: false,
      nearWellhead: true,
    });
    expect(wellhead.cleanupCostCents).toBe(spill.cleanupCostCents * 2);
    expect(
      mixingPadSpillOutcome({ spillKg: 10, contained: true }).cleanupCostCents,
    ).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#split-vs-upfront settling]]
describe('split-vs-upfront settling', () => {
  /** Nitrogen order. */
  function nitrogenOrder(
    state: Awaited<ReturnType<typeof createRun>>['state'],
    id: string,
    rateLbPerAcre: number,
    stage: 'pre_plant' | 'side_dress' | undefined,
  ): WorkOrderState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      id,
      operation: 'fertilize',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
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

  /** Settle total. */
  async function settleTotal(
    stages: ('pre_plant' | 'side_dress' | undefined)[],
    rateLbPerAcre = 100,
  ): Promise<number> {
    const run = await createRun({ seed: 'chunk-b-split-settle' });
    const before = run.state.fields[0]?.soil.nitrogenKgHa ?? 0;
    let state: typeof run.state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N',
          productId: 'fertilizer-n',
          quantity: 20_000,
          unit: 'lb',
          valueCents: 200_000,
        },
      ],
      workOrders: [],
    };
    for (const [index, stage] of stages.entries()) {
      const order = nitrogenOrder(state, `WO-S${index}`, rateLbPerAcre, stage);
      state = {
        ...state,
        workOrders: [...state.workOrders, order],
      };
      state = applyCropWorkOrderCompletion(state, order, catalog.crops, {
        ...state.clock,
        phase: 'afternoon' as const,
      });
    }
    return (state.fields[0]?.soil.nitrogenKgHa ?? 0) - before;
  }

  test('genuine split beats all-upfront at equal total N', async () => {
    const upfrontSingle = await settleTotal(['pre_plant'], 200);
    const split = await settleTotal(['pre_plant', 'side_dress']);
    const jammed = await settleTotal(['side_dress', 'side_dress']);
    expect(upfrontSingle).toBeGreaterThan(0);
    // Same 200 lb total: upfront singles leach (0.67), the genuine split
    // secures its second layer fully, the jammed double discounts it.
    expect(split).toBeGreaterThan(jammed);
    expect(jammed).toBeGreaterThan(upfrontSingle);
    expect(split / upfrontSingle).toBeGreaterThan(1.2);
  });

  test('same-stage double is discounted below genuine split', async () => {
    const sameStage = await settleTotal(['side_dress', 'side_dress']);
    const genuine = await settleTotal(['pre_plant', 'side_dress']);
    expect(sameStage).toBeLessThan(genuine);
  });

  test('an untagged single pass cannot bypass the upfront loss', async () => {
    const untagged = await settleTotal([undefined], 200);
    const explicitPrePlant = await settleTotal(['pre_plant'], 200);
    expect(untagged).toBeCloseTo(explicitPrePlant);
  });

  test('a completed N pass from the prior crop year is not a split', async () => {
    const run = await createRun({ seed: 'chunk-b-prior-year-split' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const prior = {
      ...nitrogenOrder(run.state, 'WO-OLD', 100, 'pre_plant'),
      createdTick: 0,
      lastProgressTick: 0,
    };
    const state = {
      ...run.state,
      clock: clockAtTick(TICKS_PER_CROP_YEAR + 600),
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N',
          productId: 'fertilizer-n',
          quantity: 20_000,
          unit: 'lb',
          valueCents: 200_000,
        },
      ],
      workOrders: [prior],
    };
    const current = nitrogenOrder(state, 'WO-CURRENT', 100, 'side_dress');
    const withCurrent = {
      ...state,
      workOrders: [...state.workOrders, current],
    };
    const settled = applyCropWorkOrderCompletion(
      withCurrent,
      current,
      catalog.crops,
      { ...state.clock, phase: 'afternoon' as const },
    );
    const nitrogenDelta =
      (settled.fields[0]?.soil.nitrogenKgHa ?? 0) - field.soil.nitrogenKgHa;
    expect(nitrogenDelta).toBeCloseTo(poundsPerAcreToKilogramsPerHectare(67));
  });

  test('same-stage creation warns instead of blocking', async () => {
    const run = await createRun({ seed: 'chunk-b-same-stage-warn' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const prior = nitrogenOrder(run.state, 'WO-PRIOR', 80, 'side_dress');
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N',
          productId: 'fertilizer-n',
          quantity: 20_000,
          unit: 'lb',
          valueCents: 200_000,
        },
      ],
      workOrders: [prior],
    };
    const created = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 80,
        growth_stage: 'side_dress',
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(created.code);
    const data = created.data as { warnings?: readonly string[] };
    expect(
      data.warnings?.some((warning) => warning.includes('same_stage_split')),
    ).toBe(true);
    const genuine = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 80,
        growth_stage: 'pre_plant',
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(genuine.code);
    expect((genuine.data as { splitNote?: string }).splitNote).toContain(
      'genuine_split',
    );
  });

  test('corn after soybean uses the persisted rotation for its credited rate', async () => {
    const run = await createRun({ seed: 'chunk-b-corn-on-corn' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      clock: clockAtTick(600),
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N',
          productId: 'fertilizer-n',
          quantity: 20_000,
          unit: 'lb',
          valueCents: 200_000,
        },
      ],
      fields: [
        {
          ...field,
          cropStand: {
            cropId: 'corn',
            baseTempC: 10,
            gddTarget: 1_400,
            plantingDay: 120,
            plantingYear: 0,
            stage: 'vegetative' as const,
            gddAccrued: 400,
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
          },
          fieldHistory: [
            { cropId: 'soybean', yearIndex: 0 },
            { cropId: 'corn', yearIndex: 0 },
          ],
        },
      ],
    };
    const created = createFertilizerWorkOrder(
      state,
      { field_id: field.id, product_id: 'fertilizer-n', rate_lb_ac: 100 },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(created.code);
    const data = created.data as {
      creditedNRecommendation?: {
        details?: { previousCropId: string };
      };
      warnings?: readonly string[];
    };
    expect(data.creditedNRecommendation?.details?.previousCropId).toBe(
      'soybean',
    );
    expect(
      data.warnings?.some((warning) => warning.includes('corn_underfed')),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(createFertilizerWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(isFertilizerProductExpired).not.toBeAny();
expectTypeOf(isSplitNStage).not.toBeAny();
expectTypeOf(isTopDressPastCutoff).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(mixingPadSpillOutcome).not.toBeAny();
expectTypeOf(splitNitrogenEfficacy).not.toBeAny();
expectTypeOf(spreaderUniformityOutcome).not.toBeAny();
expectTypeOf(ureaIncorporationEfficacy).not.toBeAny();
