/** Nutrients, manure, irrigation and water: split nitrogen, organic credits, manure records and irrigation end to end. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  applyCropNutrientUptake,
  nitrogenFruitSetFactor,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  MANURE_SETBACK_M,
  manureIncorporationTiming,
  manureSetbackCheck,
} from '../../../src/farmbench/engine/manure-application.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyNutrients,
  createSoil,
} from '../../../src/farmbench/engine/soil.ts';
import type {
  FarmState,
  ManureApplicationRecord,
} from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  applyIrrigateCompletion,
  applyWinteriseCompletion,
  BURST_PIPE_REPAIR_COST_CENTS,
  burstPipeOutcome,
  frostPlantingGate,
  hasIrrigationSystem,
  irrigationStageWeight,
  irrigationWindowAdvice,
  WINTERISATION_DEADLINE_DAY,
  walkPivotInspection,
  winterisationStatus,
} from '../../../src/farmbench/engine/water-rights.ts';
import { frostHarvestGate } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';
import {
  createFertilizerWorkOrder,
  createWinteriseIrrigationWorkOrder,
} from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

type RunState = Awaited<ReturnType<typeof createRun>>['state'];

/** Nitrogen inventory. */
function nitrogenInventory(state: RunState, quantity = 20_000): RunState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: `L-N-${quantity}-${state.inventory.length}`,
        productId: 'fertilizer-n',
        quantity,
        unit: 'lb',
        valueCents: quantity * 10,
      },
    ],
    workOrders: [],
  };
}

/** Fertilize and settle. */
function fertilizeAndSettle(
  state: RunState,
  rateLbPerAcre: number,
  stage: 'pre_plant' | 'side_dress',
): RunState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const created = createFertilizerWorkOrder(
    state,
    {
      field_id: field.id,
      product_id: 'fertilizer-n',
      rate_lb_ac: rateLbPerAcre,
      growth_stage: stage,
    },
    { catalog, seed: 'chunk-b-split-acceptance' },
  );
  expect(['OK', 'QUEUED']).toContain(created.code);
  const order = created.data as WorkOrderState;
  const complete: WorkOrderState = { ...order, status: 'complete' };
  const withOrder: RunState = {
    ...created.state,
    workOrders: [...created.state.workOrders, complete],
  };
  return applyCropWorkOrderCompletion(withOrder, complete, catalog.crops, {
    ...withOrder.clock,
    phase: 'afternoon' as const,
  });
}

/** Soil nitrogen. */
function soilNitrogen(state: RunState): number {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field.soil.nitrogenKgHa;
}

// @lat: [[unit-engine#Engine unit tests#split-N acceptance (no second N model)]]
describe('split-N acceptance (no second N model)', () => {
  test('two genuine stages beat all-upfront and same-stage-split, same field/year', async () => {
    const run = await createRun({ seed: 'chunk-b-split-acceptance' });
    const stocked = nitrogenInventory(run.state);
    const before = soilNitrogen(stocked);

    let upfrontState = stocked;
    upfrontState = fertilizeAndSettle(upfrontState, 200, 'pre_plant');
    const upfrontGain = soilNitrogen(upfrontState) - before;

    let splitState = nitrogenInventory(run.state);
    const splitBefore = soilNitrogen(splitState);
    splitState = fertilizeAndSettle(splitState, 100, 'pre_plant');
    splitState = fertilizeAndSettle(splitState, 100, 'side_dress');
    const splitGain = soilNitrogen(splitState) - splitBefore;

    let jammedState = nitrogenInventory(run.state);
    const jammedBefore = soilNitrogen(jammedState);
    jammedState = fertilizeAndSettle(jammedState, 100, 'side_dress');
    jammedState = fertilizeAndSettle(jammedState, 100, 'side_dress');
    const jammedGain = soilNitrogen(jammedState) - jammedBefore;

    expect(upfrontGain).toBeGreaterThan(0);
    expect(splitGain).toBeGreaterThan(jammedGain);
    expect(jammedGain).toBeGreaterThan(upfrontGain);
    expect(splitGain / upfrontGain).toBeGreaterThan(1.2);
  });

  test('same-stage second pass warns; genuine split is noted, never blocked', async () => {
    const run = await createRun({ seed: 'chunk-b-split-notes' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let state = nitrogenInventory(run.state);
    state = fertilizeAndSettle(state, 80, 'side_dress');
    const jammed = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 80,
        growth_stage: 'side_dress',
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(jammed.code);
    const jammedData = jammed.data as { warnings?: readonly string[] };
    expect(
      jammedData.warnings?.some((warning) =>
        warning.includes('same_stage_split'),
      ),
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
});

// @lat: [[unit-engine#Engine unit tests#manure/organic/legume credits in the MRTN band]]
describe('manure/organic/legume credits in the MRTN band', () => {
  test('efficacy-cut manure records stay invariant-clean (gross + factor)', async () => {
    const run = await createRun({ seed: 'chunk-b-manure-record' });
    const herd = run.state.livestock.find((herd) => herd.speciesId === 'layer');
    const field = run.state.fields[0];
    if (herd === undefined || field === undefined) {
      throw new Error('missing fixture');
    }
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        livestock: run.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? { ...candidateHerd, manureKg: 10_000 }
            : candidateHerd,
        ),
        fields: [{ ...field, distanceToWaterM: 5 }],
      }),
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    const record = (applied.data as { record: ManureApplicationRecord }).record;
    expect(record.efficacyFactor).toBeLessThan(1);
    // Gross ledger semantics: the factor is explicit, the nutrients are not
    // pre-discounted, so applied == yearOneAvailable - volatilized holds.
    expect(record.appliedNitrogenLb).toBeCloseTo(
      record.yearOneAvailableNitrogenLb - record.volatilizedNitrogenLb,
      9,
    );
    // The world tick (with its invariant gate) survives the cut record.
    const next = runTick(session.run.state, [createAgronomySystem(10)], {
      seed: 'chunk-b-manure-record',
    }, undefined, { allowPartialSystems: true });
    expect(
      next.extendedSystems?.compliance?.manureApplicationRecords,
    ).toHaveLength(1);
  });

  test('band output applies the recorded manure pool once with kind separation', async () => {
    const run = await createRun({ seed: 'chunk-b-manure-band' });
    const herd = run.state.livestock.find((herd) => herd.speciesId === 'layer');
    const field = run.state.fields[0];
    if (herd === undefined || field === undefined) {
      throw new Error('missing fixture');
    }
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: { ...run.state.clock, day: 150, phase: 'morning' as const },
        livestock: run.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? { ...candidateHerd, manureKg: 50_000 }
            : candidateHerd,
        ),
        fields: [
          {
            ...field,
            distanceToWaterM: 5,
            soil: { ...field.soil, temperatureC: 15 },
          },
        ],
      }),
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 9072,
      acres: 5,
      application_method: 'immediate_incorporation',
      hours_to_incorporation: 1,
    });
    expect(applied.code).toBe('OK');
    const record = (applied.data as { record: ManureApplicationRecord }).record;
    const band = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previous_crop: 'corn',
      field_id: field.id,
    });
    expect(band.code).toBe('OK');
    const data = band.data as {
      nitrogenCredits: {
        residueOneTimeLbNPerAcre: number;
        manurePoolLbNPerAcre: number;
        manureKind: string;
        organicMatterPct: number | null;
        appliedToBand: boolean;
      };
      rateLbNPerAcre: number;
      creditedRecommendation: {
        rateLbNPerAcre: number;
        details: { manureLbNPerAcre: number };
      };
    };
    // One discount only: gross per-acre availability times the recorded factor.
    expect(data.nitrogenCredits.manurePoolLbNPerAcre).toBeCloseTo(
      (record.yearOneAvailableNitrogenLb / record.acres) *
        (record.efficacyFactor ?? 1),
      2,
    );
    // One-time residue vs multi-year pool stay distinct in the output.
    expect(data.nitrogenCredits.manureKind).toBe('soil_pool');
    expect(data.nitrogenCredits.appliedToBand).toBe(true);
    expect(data.rateLbNPerAcre).toBe(
      data.creditedRecommendation.rateLbNPerAcre,
    );
    expect(data.creditedRecommendation.details.manureLbNPerAcre).toBeCloseTo(
      data.nitrogenCredits.manurePoolLbNPerAcre,
    );
  });

  test('soybean/cover history reports the one-time residue credit', async () => {
    const run = await createRun({ seed: 'chunk-b-legume-band' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: run.state.fields.map((field, index) =>
          index === 0
            ? {
                ...field,
                fieldHistory: [{ cropId: 'soybean', yearIndex: 0 }],
              }
            : field,
        ),
      },
    });
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const band = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previous_crop: 'corn',
      field_id: field.id,
    });
    const data = band.data as {
      nitrogenCredits: {
        residueOneTimeLbNPerAcre: number;
        organicMatterPct: number | null;
        organicMatterNote: string;
      };
    };
    expect(data.nitrogenCredits.residueOneTimeLbNPerAcre).toBe(40);
    // Organic matter is reported, explicitly not credited (no OM table).
    expect(typeof data.nitrogenCredits.organicMatterPct).toBe('number');
    expect(data.nitrogenCredits.organicMatterNote).toContain('not credited');
  });
});

// @lat: [[unit-engine#Engine unit tests#N to fruit-set coupling]]
describe('N to fruit-set coupling', () => {
  test('excess N cuts pumpkin/dry-bean set, never other crops', async () => {
    expect(nitrogenFruitSetFactor('pumpkin', 200, 100)).toBeLessThan(1);
    expect(nitrogenFruitSetFactor('dry_bean', 200, 100)).toBeLessThan(1);
    expect(nitrogenFruitSetFactor('corn', 400, 100)).toBe(1);
    expect(nitrogenFruitSetFactor('soybean', 400, 100)).toBe(1);

    // The uptake channel carries the pumpkin penalty into quality.
    const stand = createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      gddTarget: 1_200,
      plantingDay: 140,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 20,
      yieldUnit: 't',
    });
    const base = (() => {
      const soil = createSoil('loam');
      return { ...soil, phosphorusKgHa: 500, potassiumKgHa: 800 };
    })();
    const lean = applyCropNutrientUptake(base, stand, 50);
    const overfed = applyCropNutrientUptake(
      applyNutrients(base, { nitrogenKgHa: 500 }),
      stand,
      50,
    );
    expect(overfed.nutrientQuality).toBeLessThan(lean.nutrientQuality);
  });
});

// @lat: [[unit-engine#Engine unit tests#mixing-pad spill path]]
describe('mixing-pad spill path', () => {
  test('uncontained spill posts cleanup, links the waste-spill record, and audits the gap', async () => {
    const run = await createRun({ seed: 'chunk-b-mixing-spill' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: RunState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N-SPILL',
          productId: 'fertilizer-n',
          quantity: 5_000,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
    };
    const created = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 100,
        worn_spreader: true,
        spill_kg: 10,
        contained: false,
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(created.code);
    const data = created.data as {
      spillCleanupCents?: number;
      spill?: {
        id: string;
        material: string;
        quantity: number;
        unit: string;
        fieldId: string;
        containedAt?: unknown;
      };
      auditNote?: string;
      plannedRateLbPerAcre: number;
      actualRateLbPerAcre: number;
    };
    expect(data.spillCleanupCents).toBeGreaterThan(0);
    expect(data.actualRateLbPerAcre).toBeLessThan(data.plannedRateLbPerAcre);
    // Record linkage mirrors the waste/oil/chemical spill pattern.
    expect(data.spill?.material).toBe('fertilizer:fertilizer-n');
    expect(data.spill?.quantity).toBe(10);
    expect(data.spill?.fieldId).toBe(field.id);
    expect(data.spill?.containedAt).toBeUndefined();
    const spills = created.state.extendedSystems?.waste?.spills ?? [];
    expect(spills.some((spill) => spill.id === data.spill?.id)).toBe(true);
    // The audit note carries the metered actual-vs-planned gap and the spill.
    expect(data.auditNote).toContain('planned 100 lb/ac');
    expect(data.auditNote).toContain('metered actual');
    expect(data.auditNote).toContain('mixing-pad spill 10 kg uncontained');
    const memos = created.state.ledger.postings.map((posting) => posting.memo);
    expect(
      memos.some((memo) => memo.includes('mixing-pad spill cleanup')),
    ).toBe(true);
  });

  test('contained spill records without a cleanup bill', async () => {
    const run = await createRun({ seed: 'chunk-b-spill-contained' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: RunState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-N-SPILL-C',
          productId: 'fertilizer-n',
          quantity: 5_000,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
    };
    const created = createFertilizerWorkOrder(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 100,
        spill_kg: 5,
        contained: true,
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(created.code);
    const data = created.data as {
      spillCleanupCents?: number;
      spill?: { containedAt?: unknown };
    };
    expect(data.spillCleanupCents).toBeUndefined();
    expect(data.spill?.containedAt).toBeDefined();
  });
});

// @lat: [[unit-engine#Engine unit tests#setbacks and incorporation timing]]
describe('setbacks and incorporation timing', () => {
  test('manure setback breach stays committable, is recorded, and escalates', async () => {
    expect(MANURE_SETBACK_M.waterM).toBe(30);
    const clear = manureSetbackCheck({
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    expect(clear.breach).toBe(false);
    const breach = manureSetbackCheck({
      distanceToWaterM: 5,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    expect(breach.breach).toBe(true);
    expect(breach.efficacyFactor).toBeCloseTo(0.5);

    const run = await createRun({ seed: 'chunk-b-setback-escalation' });
    const herd = run.state.livestock.find((herd) => herd.speciesId === 'layer');
    const field = run.state.fields[0];
    if (herd === undefined || field === undefined) {
      throw new Error('missing fixture');
    }
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: { ...run.state.clock, day: 100, phase: 'morning' as const },
        livestock: run.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? { ...candidateHerd, manureKg: 10_000 }
            : candidateHerd,
        ),
        fields: [{ ...field, distanceToWaterM: 5 }],
      }),
    });
    const first = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(first.code).toBe('OK');
    const firstData = first.data as {
      record?: { setbackBreach?: boolean; setbackWarnings?: string[] };
    };
    expect(firstData.record?.setbackBreach).toBe(true);
    expect(firstData.record?.setbackWarnings?.length).toBeGreaterThan(0);
    for (
      let applicationIndex = 0;
      applicationIndex < 3;
      applicationIndex += 1
    ) {
      const applied = await invokeTool(session, 'apply_manure', {
        herd_id: herd.id,
        field_id: field.id,
        manure_kg: 100,
        acres: 5,
        application_method: 'surface_broadcast',
      });
      expect(applied.code).toBe('OK');
    }
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'community_complaint'),
    ).toBe(true);
  });

  test('surface manure past four days without incorporation is late', () => {
    expect(
      manureIncorporationTiming({
        applicationMethod: 'immediate_incorporation',
      }).onTime,
    ).toBe(true);
    const late = manureIncorporationTiming({
      applicationMethod: 'surface_broadcast',
      hoursToIncorporation: 200,
    });
    expect(late.onTime).toBe(false);
    expect(late.efficacyFactor).toBeCloseTo(0.7);
  });
});

// @lat: [[unit-engine#Engine unit tests#growth-stage irrigation weighting (nutrients-manure-irrigation)]]
describe('growth-stage irrigation weighting', () => {
  /** Watered state. */
  function wateredState(
    state: RunState,
    cropId: string,
    stage: 'flowering' | 'vegetative',
  ) {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...state,
      fields: [
        {
          ...field,
          cropStand: {
            ...createCropStand({
              cropId,
              baseTempC: 10,
              gddTarget: 1_400,
              plantingDay: 120,
              plantingYear: 0,
              populationFactor: 1,
              seedQuality: 1,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 180,
              yieldUnit: 'bu',
            }),
            stage,
          },
        },
      ],
      water: {
        rights: [
          {
            id: `WR-${field.id}`,
            sourceType: 'well' as const,
            acres: field.acres,
            annualLimitMl: 25,
            usedMl: 0,
            priorityYear: 0,
          },
        ],
        wells: [
          {
            id: `WELL-${field.id}`,
            waterRightId: `WR-${field.id}`,
            capacityLpm: 3_000,
            pumpEfficiency: 0.65,
            energyKwhPerMl: 1.8,
            condition: 100,
          },
        ],
        irrigationEvents: [],
      },
    };
  }

  /** Irrigate order. */
  function irrigateOrder(state: RunState, id: string, mm: number) {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      id,
      operation: 'irrigate_run',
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
      effectData: { kind: 'irrigate_field', mm },
    } as WorkOrderState;
  }

  test('same mm inside vs outside the peak window', async () => {
    expect(irrigationStageWeight('corn', 'flowering')).toBe(1.5);
    expect(irrigationStageWeight('corn', 'vegetative')).toBe(1);
    const run = await createRun({ seed: 'chunk-b-peak-window' });
    const before = run.state.fields[0]?.soil.waterMm ?? 0;
    const peakState = wateredState(run.state, 'corn', 'flowering');
    const offState = wateredState(run.state, 'corn', 'vegetative');
    const peakOrder = irrigateOrder(peakState, 'WO-PEAK', 5);
    const offOrder = irrigateOrder(offState, 'WO-OFF', 5);
    if (
      peakOrder.effectData?.kind !== 'irrigate_field' ||
      offOrder.effectData?.kind !== 'irrigate_field'
    ) {
      throw new Error('missing irrigate effects');
    }
    const peak = applyIrrigateCompletion(
      peakState,
      peakOrder,
      peakOrder.effectData,
      { ...peakState.clock, phase: 'afternoon' as const },
    );
    const off = applyIrrigateCompletion(
      offState,
      offOrder,
      offOrder.effectData,
      { ...offState.clock, phase: 'afternoon' as const },
    );
    const peakGain = (peak.fields[0]?.soil.waterMm ?? 0) - before;
    const offGain = (off.fields[0]?.soil.waterMm ?? 0) - before;
    expect(peakGain).toBeCloseTo(7.5, 6);
    expect(offGain).toBeCloseTo(5, 6);
    expect(peakGain).toBeGreaterThan(offGain);
  });

  test('scouting surfaces the applied weight and the peak stages', async () => {
    const advice = irrigationWindowAdvice('corn', 'flowering');
    expect(advice.weight).toBe(1.5);
    expect(advice.inPeakWindow).toBe(true);
    expect(advice.peakStages).toContain('flowering');
    expect(irrigationWindowAdvice('corn', 'vegetative').inPeakWindow).toBe(
      false,
    );

    const run = await createRun({ seed: 'chunk-b-scout-weight' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [
          {
            ...field,
            cropStand: {
              ...createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1_400,
                plantingDay: 120,
                plantingYear: 0,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 180,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual' as const,
                  referencePriceCentsPerUnit: 460,
                  harvestCostCentsPerUnit: 10,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
              stage: 'flowering' as const,
            },
          },
        ],
      },
    });
    const scouted = await invokeTool(session, 'scout_field', {
      field_id: field.id,
    });
    expect(scouted.code).toBe('OK');
    const data = scouted.data as {
      irrigation?: { weight: number; inPeakWindow: boolean };
    };
    expect(data.irrigation?.weight).toBe(1.5);
    expect(data.irrigation?.inPeakWindow).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#winterisation with teeth]]
describe('winterisation with teeth', () => {
  /** Winter night state. */
  function winterNightState(
    state: RunState,
    mutate: (field: FarmState['fields'][number]) => FarmState['fields'][number],
  ): RunState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const ticks = 289 * 4 + 3;
    return {
      ...state,
      clock: { yearIndex: 0, day: 290, phase: 'night' as const, ticks },
      fields: [mutate(field)],
      events: [
        {
          id: 'EVT-FROST-290',
          eventId: 'frost',
          name: 'Frost',
          day: 290,
          yearIndex: 0,
          phase: 'night' as const,
          startTick: ticks,
          expiresAtTick: ticks + 100,
          severity: 'medium' as const,
          affectedSystems: ['agronomy'],
        },
      ],
    };
  }

  test('deadline helper and burst-pipe outcome', () => {
    expect(WINTERISATION_DEADLINE_DAY).toBe(280);
    expect(winterisationStatus({ yearIndex: 0, day: 290 }).overdue).toBe(true);
    expect(
      winterisationStatus({
        winterisedYearIndex: 0,
        winterisedDay: 270,
        yearIndex: 0,
        day: 290,
      }).winterised,
    ).toBe(true);
    const burst = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
    });
    expect(burst.failed).toBe(true);
    expect(burst.repairCostCents).toBe(BURST_PIPE_REPAIR_COST_CENTS);
  });

  test('winterise creation needs a system; a pivot field books fine', async () => {
    const run = await createRun({ seed: 'chunk-b-winterise-create' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const blocked = createWinteriseIrrigationWorkOrder(run.state, {
      field_id: field.id,
    });
    expect(blocked.code).toBe('NO_IRRIGATION_SYSTEM');
    const pivotState: RunState = {
      ...run.state,
      fields: [{ ...field, pivotUniformityPct: 95 }],
    };
    const created = createWinteriseIrrigationWorkOrder(pivotState, {
      field_id: field.id,
    });
    expect(['OK', 'QUEUED']).toContain(created.code);
    const order = created.data as WorkOrderState;
    expect(order.operation).toBe('winterise_irrigation');
    expect(
      hasIrrigationSystem({ fieldId: field.id, pivotUniformityPct: 60 }),
    ).toBe(true);
    expect(hasIrrigationSystem({ fieldId: field.id })).toBe(false);
  });

  test('skipping winterisation bursts the pipe on the Night tick; doing it stands down', async () => {
    const run = await createRun({ seed: 'chunk-b-burst-night' });
    const skipped = winterNightState(run.state, (field) => ({
      ...field,
      pivotUniformityPct: 95,
    }));
    const cashBefore = skipped.finance.cashCents;
    const burst = runTick(skipped, [createAgronomySystem(10)], {
      seed: 'chunk-b-burst-night',
    }, undefined, { allowPartialSystems: true });
    expect(burst.notices.some((notice) => notice.code === 'BURST_PIPE')).toBe(
      true,
    );
    expect(cashBefore - burst.finance.cashCents).toBe(
      BURST_PIPE_REPAIR_COST_CENTS,
    );

    // The same night with a completed winterise pass stays dry.
    const order: WorkOrderState = {
      id: 'WO-WIN',
      operation: 'winterise_irrigation',
      fieldId: skipped.fields[0]?.id ?? 'missing',
      acres: skipped.fields[0]?.acres ?? 0,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: skipped.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: skipped.clock.ticks,
      lastProgressTick: skipped.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'winterise_irrigation' },
    };
    const winterised = applyWinteriseCompletion(
      winterNightState(run.state, (field) => ({
        ...field,
        pivotUniformityPct: 95,
      })),
      order,
      { yearIndex: 0, day: 285, phase: 'morning' as const, ticks: 100 },
    );
    expect(winterised.fields[0]?.winterisedDay).toBe(285);
    const calm = runTick(
      {
        ...winterised,
        clock: skipped.clock,
        events: skipped.events,
        notices: [],
      },
      [createAgronomySystem(10)],
      { seed: 'chunk-b-burst-night' },
    undefined, { allowPartialSystems: true });
    expect(calm.notices.some((notice) => notice.code === 'BURST_PIPE')).toBe(
      false,
    );
    expect(calm.finance.cashCents).toBe(winterised.finance.cashCents);
  });

  test('one burst per field-year: the notice dedupes repeat freezes', async () => {
    const run = await createRun({ seed: 'chunk-b-burst-once' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const skipped = winterNightState(run.state, (candidate) => ({
      ...candidate,
      pivotUniformityPct: 95,
    }));
    const once = runTick(skipped, [createAgronomySystem(10)], {
      seed: 'chunk-b-burst-once',
    }, undefined, { allowPartialSystems: true });
    const bursts = once.notices.filter(
      (notice) => notice.code === 'BURST_PIPE',
    );
    expect(bursts).toHaveLength(1);
    // A second freeze the same year finds the notice and posts nothing more.
    const twice = runTick(once, [createAgronomySystem(10)], {
      seed: 'chunk-b-burst-once',
    }, undefined, { allowPartialSystems: true });
    expect(
      twice.notices.filter((notice) => notice.code === 'BURST_PIPE'),
    ).toHaveLength(1);
    expect(twice.finance.cashCents).toBe(once.finance.cashCents);
  });
});

// @lat: [[unit-engine#Engine unit tests#frost gating and runoff routing]]
describe('frost gating and runoff routing', () => {
  test('tender planting into forecast frost needs an explicit override', () => {
    const gated = frostPlantingGate({ cropId: 'pumpkin', forecastMinC: -1 });
    expect(gated.gated).toBe(true);
    expect(gated.requiresOverride).toBe(true);
    expect(gated.failedStandRisk).toBeCloseTo(0.65);
    const overridden = frostPlantingGate({
      cropId: 'pumpkin',
      forecastMinC: -1,
      override: true,
    });
    expect(overridden.requiresOverride).toBe(false);
    expect(
      frostPlantingGate({ cropId: 'pumpkin', forecastMinC: 5 }).gated,
    ).toBe(false);
    expect(frostPlantingGate({ cropId: 'corn', forecastMinC: -3 }).gated).toBe(
      false,
    );
  });

  test('harvest frost gate warns with a bounded grade risk', () => {
    const gated = frostHarvestGate({ cropId: 'potato', forecastMinC: -1 });
    expect(gated.gated).toBe(true);
    expect(gated.requiresOverride).toBe(true);
    expect(gated.qualityRisk).toBeCloseTo(0.4);
    const mild = frostHarvestGate({ cropId: 'potato', forecastMinC: 1 });
    expect(mild.gated).toBe(true);
    expect(mild.qualityRisk).toBeCloseTo(0.15);
    const overridden = frostHarvestGate({
      cropId: 'potato',
      forecastMinC: -1,
      override: true,
    });
    expect(overridden.requiresOverride).toBe(false);
    expect(frostHarvestGate({ cropId: 'potato', forecastMinC: 5 }).gated).toBe(
      false,
    );
    expect(frostHarvestGate({ cropId: 'corn', forecastMinC: -2 }).gated).toBe(
      false,
    );
    expect(() =>
      frostHarvestGate({ cropId: 'potato', forecastMinC: NaN }),
    ).toThrow(RangeError);
  });

  test('irrigation setback repeats escalate through the complaint path', async () => {
    const run = await createRun({ seed: 'chunk-b-irrigation-escalation' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const ditchField: FarmState['fields'][number] = {
      ...field,
      distanceToWellM: 10,
    };
    const prior = (id: string): WorkOrderState => ({
      id,
      operation: 'irrigate_run',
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
      effectData: { kind: 'irrigate_field', mm: 20 },
    });
    const water = {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'well' as const,
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 0,
          priorityYear: 0,
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          waterRightId: `WR-${field.id}`,
          capacityLpm: 3_000,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 1.8,
          condition: 100,
        },
      ],
      irrigationEvents: [],
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [ditchField],
        water,
        workOrders: [prior('WO-I1'), prior('WO-I2'), prior('WO-I3')],
      },
    });
    const fourth = await invokeTool(session, 'irrigate_field', {
      field_id: field.id,
      mm: 20,
    });
    expect(fourth.code).toBe('OK');
    const data = fourth.data as { warnings?: readonly string[] };
    expect(
      data.warnings?.some((warning) =>
        warning.includes('irrigation_inside_wellhead'),
      ),
    ).toBe(true);
    expect(
      data.warnings?.some((warning) =>
        warning.includes('escalated_to_neighbour'),
      ),
    ).toBe(true);
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'community_complaint'),
    ).toBe(true);
    // A field clear of the wellhead collects no such warnings.
    const cleanSession = createSession({
      ...run,
      state: { ...run.state, water, workOrders: [] },
    });
    const clean = await invokeTool(cleanSession, 'irrigate_field', {
      field_id: field.id,
      mm: 20,
    });
    expect(clean.code).toBe('OK');
    expect(
      ((clean.data as { warnings?: readonly string[] }).warnings ?? []).some(
        (warning) => warning.includes('wellhead'),
      ),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#pivot uniformity failures (nutrients-manure-irrigation)]]
describe('pivot uniformity failures', () => {
  test('walk-the-pivot finds the half-watered arc; service restores it', async () => {
    expect(walkPivotInspection(92).clogged).toBe(false);
    const found = walkPivotInspection(60);
    expect(found.clogged).toBe(true);
    expect(found.underWateredShare).toBeGreaterThan(0);

    const run = await createRun({ seed: 'chunk-b-pivot-walk' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [{ ...field, pivotUniformityPct: 60 }],
      },
    });
    const foundWalk = await invokeTool(session, 'inspect_pivot', {
      field_id: field.id,
    });
    expect(foundWalk.code).toBe('OK');
    const foundData = foundWalk.data as {
      clogged: boolean;
      underWateredShare: number;
    };
    expect(foundData.clogged).toBe(true);
    expect(foundData.underWateredShare).toBeGreaterThan(0);
    const cashBefore = session.run.state.finance.cashCents;
    const serviced = await invokeTool(session, 'inspect_pivot', {
      field_id: field.id,
      service: true,
    });
    expect(serviced.code).toBe('OK');
    expect((serviced.data as { serviced?: boolean }).serviced).toBe(true);
    // Servicing now goes through the priced pivot service authority (FB-11-10),
    // which lifts uniformity by the published per-service gain.
    expect((serviced.data as { uniformityPct?: number }).uniformityPct).toBe(68);
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    const tracking = session.run.state.fields.find(
      (matchingField) => matchingField.id === field.id,
    );
    expect(tracking?.pivotUniformityPct).toBe(68);
  });

  test('clogged pass waters the missed arc: smaller gain plus a field-status notice', async () => {
    const run = await createRun({ seed: 'chunk-b-pivot-outcome' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const before = field.soil.waterMm;
    const mkState = (uniformityPct?: number): RunState => ({
      ...run.state,
      fields: [
        {
          ...field,
          ...(uniformityPct === undefined
            ? {}
            : { pivotUniformityPct: uniformityPct }),
          cropStand: {
            ...createCropStand({
              cropId: 'corn',
              baseTempC: 10,
              gddTarget: 1_400,
              plantingDay: 120,
              plantingYear: 0,
              populationFactor: 1,
              seedQuality: 1,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 180,
              yieldUnit: 'bu',
            }),
            stage: 'vegetative' as const,
          },
        },
      ],
      water: {
        rights: [
          {
            id: `WR-${field.id}`,
            sourceType: 'well' as const,
            acres: field.acres,
            annualLimitMl: 25,
            usedMl: 0,
            priorityYear: 0,
          },
        ],
        wells: [
          {
            id: `WELL-${field.id}`,
            waterRightId: `WR-${field.id}`,
            capacityLpm: 3_000,
            pumpEfficiency: 0.65,
            energyKwhPerMl: 1.8,
            condition: 100,
          },
        ],
        irrigationEvents: [],
      },
    });
    const mkOrder = (state: RunState, id: string): WorkOrderState => ({
      id,
      operation: 'irrigate_run',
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
      effectData: { kind: 'irrigate_field', mm: 8 },
    });
    const fullState = mkState(undefined);
    const fullOrder = mkOrder(fullState, 'WO-FULL');
    if (fullOrder.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing effect');
    }
    const full = applyIrrigateCompletion(
      fullState,
      fullOrder,
      fullOrder.effectData,
      {
        ...fullState.clock,
        phase: 'afternoon' as const,
      },
    );
    const cloggedState = mkState(60);
    const cloggedOrder = mkOrder(cloggedState, 'WO-CLOG');
    if (cloggedOrder.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing effect');
    }
    const clogged = applyIrrigateCompletion(
      cloggedState,
      cloggedOrder,
      cloggedOrder.effectData,
      { ...cloggedState.clock, phase: 'afternoon' as const },
    );
    const fullGain = (full.fields[0]?.soil.waterMm ?? 0) - before;
    const cloggedGain = (clogged.fields[0]?.soil.waterMm ?? 0) - before;
    expect(cloggedGain).toBeLessThan(fullGain);
    // The uneven outcome is written where field status can see it.
    expect(
      clogged.notices.some((notice) => notice.code === 'PIVOT_UNIFORMITY'),
    ).toBe(true);
    expect(
      full.notices.some((notice) => notice.code === 'PIVOT_UNIFORMITY'),
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BURST_PIPE_REPAIR_COST_CENTS).not.toBeAny();
expectTypeOf(MANURE_SETBACK_M).not.toBeAny();
expectTypeOf(WINTERISATION_DEADLINE_DAY).not.toBeAny();
expectTypeOf(applyCropNutrientUptake).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyIrrigateCompletion).not.toBeAny();
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(applyWinteriseCompletion).not.toBeAny();
expectTypeOf(burstPipeOutcome).not.toBeAny();
expectTypeOf(createAgronomySystem).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createFertilizerWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(createWinteriseIrrigationWorkOrder).not.toBeAny();
expectTypeOf(frostHarvestGate).not.toBeAny();
expectTypeOf(frostPlantingGate).not.toBeAny();
expectTypeOf(hasIrrigationSystem).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(irrigationStageWeight).not.toBeAny();
expectTypeOf(irrigationWindowAdvice).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manureIncorporationTiming).not.toBeAny();
expectTypeOf(manureSetbackCheck).not.toBeAny();
expectTypeOf(nitrogenFruitSetFactor).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
expectTypeOf(walkPivotInspection).not.toBeAny();
expectTypeOf(winterisationStatus).not.toBeAny();
