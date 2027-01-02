/** C2-01 storm tile blowouts and repair. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { createNeighbourState } from '../../../src/farmbench/engine/community.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { stormTileBlowoutProbability } from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  advanceClimateState,
  createClimateSystem,
  dailyWeather,
  fieldLocationFromId,
  fieldWeather,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';
import { createFertilizerWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

/** Base order. */
function baseOrder(
  state: Awaited<ReturnType<typeof createRun>>['state'],
  input: {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly effectData: WorkOrderState['effectData'];
  },
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: input.id,
    operation: input.operation,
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
    ...(input.effectData === undefined ? {} : { effectData: input.effectData }),
  };
}

// @lat: [[unit-engine#Engine unit tests#C2-01 storm tile blowouts and repair]]
describe('C2-01 storm tile blowouts and repair', () => {
  test('a storm blows out a poor tile run, queues repair, and repair posts cash', async () => {
    const run = await createRun({ seed: 'c2-tile' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seed = 'tile-0';
    // Find the first night that both clears the storm gate and rolls under
    // the storm-gated probability, so the test pins a live blowout rather
    // than a stale hard-coded day.
    let day = 0;
    let probability = 0;
    let roll = 1;
    for (let candidate = 1; candidate <= 365; candidate += 1) {
      const local = fieldWeather(
        dailyWeather(seed, candidate),
        seed,
        field.id,
        candidate,
      );
      const p = stormTileBlowoutProbability({
        rainMm: local.precipMm,
        windMs: local.windMs,
        slopePct: 1,
        tileCondition: 0.1,
        outletBlocked: true,
      });
      const r = uniform(
        seed,
        'weather',
        candidate,
        `tile-blowout:${field.id}`,
        0,
      );
      if (p > 0 && r < p) {
        day = candidate;
        probability = p;
        roll = r;
        break;
      }
    }
    expect(day).toBeGreaterThan(0);
    expect(roll).toBeLessThan(probability);

    const state = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day,
        phase: 'night' as const,
        ticks: (day - 1) * PHASES_PER_DAY + 3,
      },
      fields: [
        {
          ...field,
          drainage: {
            acres: field.acres,
            tileInstalled: true,
            tile: {
              spacingM: 15,
              depthM: 1.1,
              drainageCoefficientMmPerDay: 12,
              installCostCentsPerAcre: 95_000,
            },
            wetSpotFraction: 0.1,
            waterwayFraction: 0.05,
            tileCondition: 0.1,
            outletBlocked: true,
          },
        },
      ],
    };
    const blown = runTick(state, [createAgronomySystem(10)], { seed }, undefined, { allowPartialSystems: true });
    expect(blown.fields[0]?.drainage?.tileBlowout).toBe(true);
    const repair = blown.workOrders.find(
      (order) => order.effectData?.kind === 'repair_tile',
    );
    expect(repair).toBeDefined();
    expect(blown.notices.some((notice) => notice.code === 'TILE_BLOWOUT')).toBe(
      true,
    );

    if (repair === undefined) throw new Error('missing repair order');
    const cashBefore = blown.finance.cashCents;
    const repaired = applyCropWorkOrderCompletion(
      blown,
      { ...repair, status: 'complete' },
      catalog.crops,
      blown.clock,
    );
    expect(repaired.fields[0]?.drainage?.tileBlowout).toBe(false);
    expect(repaired.fields[0]?.drainage?.lastTileInspectionDay).toBe(
      blown.clock.day,
    );
    expect(repaired.finance.cashCents).toBeLessThan(cashBefore);
    expect(repaired.ledger.postings.at(-1)?.memo).toContain('Repair tile');
  });
});

// @lat: [[unit-engine#Engine unit tests#C2-02 planter depth, target population and replant]]
describe('C2-02 planter depth, target population and replant', () => {
  /** Planted yield. */
  async function plantedYield(effect: {
    readonly planterDepthIn?: number;
    readonly targetPopulationPerAcre?: number;
  }) {
    const run = await createRun({ seed: 'c2-plant' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = trustedSupplierState({
      ...run.state,
      clock: { ...run.state.clock, day: 60, phase: 'morning' as const },
    });
    const order = baseOrder(state, {
      id: 'WO-PLANT',
      operation: 'plant',
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        ...effect,
      },
    });
    return applyCropWorkOrderCompletion(state, order, catalog.crops, {
      ...state.clock,
      phase: 'afternoon',
    }).fields[0]?.cropStand?.yieldPotentialPerAcre;
  }

  test('shallow/deep planter depth and off-target population reduce yield potential', async () => {
    const good = await plantedYield({ planterDepthIn: 2 });
    const deep = await plantedYield({ planterDepthIn: 4 });
    const thinTarget = await plantedYield({
      planterDepthIn: 2,
      targetPopulationPerAcre: 67_000,
    });
    expect(good).toBeGreaterThan(deep ?? 0);
    expect(good).toBeGreaterThan(thinTarget ?? 0);
  });

  test('failed stands require an explicit replant decision and then replant', async () => {
    const run = await createRun({ seed: 'c2-replant' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const failed = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_425,
        plantingDay: 50,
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
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'failed' as const,
    };
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 60, phase: 'morning' as const },
      fields: [{ ...field, cropStand: failed }],
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SEED-REPLANT',
          productId: 'seed-corn',
          unit: 'seeds',
          quantity: 33_500 * field.acres,
          valueCents: 1_000_000,
        },
      ],
    };
    const denied = createPlantingWorkOrder(
      state,
      {
        field_id: field.id,
        crop: 'corn',
        seed_units: 33_500 * field.acres,
      },
      { catalog, seed: run.seed },
    );
    expect(denied.code).toBe('REPLANT_REQUIRED');
    expect(
      (denied.data as { replant: { feasible: boolean } }).replant.feasible,
    ).toBe(true);

    const accepted = createPlantingWorkOrder(
      state,
      {
        field_id: field.id,
        crop: 'corn',
        seed_units: 33_500 * field.acres,
        replant: true,
        planterDepthIn: 2,
        targetPopulationPerAcre: 33_500,
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(accepted.code);
    const order = accepted.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('plant_crop');
    if (order?.effectData?.kind === 'plant_crop') {
      expect(order.effectData.replant).toBe(true);
      expect(order.effectData.planterDepthIn).toBe(2);
      expect(order.effectData.targetPopulationPerAcre).toBe(33_500);
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#C2-03 spray drift complaints from actual execution]]
describe('C2-03 spray drift complaints from actual execution', () => {
  /** Sprayed. */
  async function sprayed(neighbourBearing: 'east' | 'west') {
    const run = await createRun({ seed: 'c2-drift' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seed = 'drift-0';
    const day = 121;
    const ticks = (day - 1) * 4 + 1;
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day, phase: 'afternoon' as const, ticks },
      neighbours: [
        createNeighbourState({
          id: 'N1',
          name: 'Downwind Farm',
          kind: 'farm',
          distanceKm: 0.5,
          bearing: neighbourBearing,
          sensitiveCrop: true,
        }),
      ],
    };
    const order = baseOrder(state, {
      id: 'WO-X',
      operation: 'spray',
      effectData: {
        kind: 'spray_field',
        productId: 'fungicide-generic',
        rateLPerAcre: 0.5,
      },
    });
    return applyCropWorkOrderCompletion(
      state,
      { ...order, lastProgressTick: ticks },
      catalog.crops,
      state.clock,
      undefined,
      seed,
    );
  }

  test('downwind executed spray records a neighbour complaint and notice', async () => {
    const next = await sprayed('east');
    expect(next.neighbours?.[0]?.complaints).toBe(1);
    expect(next.neighbours?.[0]?.standing).toBeLessThan(50);
    expect(
      next.notices.some((notice) => notice.code === 'SPRAY_DRIFT_COMPLAINT'),
    ).toBe(true);
  });

  test('upwind executed spray does not create a complaint', async () => {
    const next = await sprayed('west');
    expect(next.neighbours?.[0]?.complaints).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#C2-05 zone prescriptions feed fertilise_field]]
describe('C2-05 zone prescriptions feed fertilise_field', () => {
  test('omitted rate uses the acre-weighted prescription and marks lines applied', async () => {
    const run = await createRun({ seed: 'c2-prescription' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 60, phase: 'morning' as const },
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-P',
          productId: 'fertilizer-p2o5',
          quantity: 2_000,
          unit: 'lb',
          valueCents: 20_000,
        },
      ],
      fields: [
        {
          ...field,
          managementZones: [
            { id: 'Z1', acres: 20, yieldPotentialPct: 90 },
            { id: 'Z2', acres: 20, yieldPotentialPct: 110 },
          ],
          prescriptions: [
            {
              id: 'RX1',
              zoneId: 'Z1',
              productId: 'fertilizer-p2o5',
              ratePerAcre: 10,
              unit: 'lb/ac',
              status: 'planned' as const,
            },
            {
              id: 'RX2',
              zoneId: 'Z2',
              productId: 'fertilizer-p2o5',
              ratePerAcre: 30,
              unit: 'lb/ac',
              status: 'planned' as const,
            },
          ],
        },
      ],
    };
    const created = createFertilizerWorkOrder(
      state,
      { field_id: field.id, product_id: 'fertilizer-p2o5' },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(created.code);
    const order = created.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('fertilize_soil');
    if (order?.effectData?.kind !== 'fertilize_soil') {
      throw new Error('missing fertilize effect');
    }
    expect(order.effectData.rateLbPerAcre).toBe(20);
    expect(order.effectData.prescriptionIds).toEqual(['RX1', 'RX2']);

    const applied = applyCropWorkOrderCompletion(
      created.state,
      { ...order, status: 'complete' },
      catalog.crops,
      { ...created.state.clock, phase: 'afternoon' },
    );
    expect(
      applied.fields[0]?.prescriptions?.every(
        (line) => line.status === 'applied',
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#C2-06 climate regimes persist and roll into history]]
describe('C2-06 climate regimes persist and roll into history', () => {
  test('year one writes a regime, is stable within the year, and archives expiry', () => {
    const clock = {
      yearIndex: 1,
      day: 1,
      phase: 'morning' as const,
      ticks: 1_460,
    };
    const first = advanceClimateState(undefined, clock, 'c2-climate');
    expect(first?.regime).toBeDefined();
    expect(first?.regime?.endsYearIndex ?? 0).toBeGreaterThanOrEqual(1);
    expect(advanceClimateState(first, clock, 'c2-climate')).toBe(first);

    const expired = {
      regime: {
        id: 'CLIMATE-OLD',
        regimeId: 'climate-neutral',
        kind: 'neutral' as const,
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 0,
        endsDay: 365,
        severity: 1,
      },
    };
    const rolled = advanceClimateState(expired, clock, 'c2-climate');
    expect(rolled?.regime?.id).not.toBe('CLIMATE-OLD');
    expect(rolled?.history?.map((regime) => regime.id)).toContain(
      'CLIMATE-OLD',
    );
  });

  test('the climate system writes climate state from year one onward', async () => {
    const run = await createRun({ seed: 'c2-climate-tick' });
    const state = {
      ...run.state,
      clock: {
        yearIndex: 1,
        day: 1,
        phase: 'morning' as const,
        ticks: 1_460,
      },
    };
    const next = runTick(
      state,
      [createClimateSystem(), createAgronomySystem(10)],
      {
        seed: run.seed,
      },
    undefined, { allowPartialSystems: true });
    expect(next.climate?.regime).toBeDefined();
  });
});

void fieldLocationFromId;

/** State with a trusted supplier fixture so seed orders fill in full. */
function trustedSupplierState(
  state: Awaited<ReturnType<typeof createRun>>['state'],
) {
  return {
    ...state,
    reputation: {
      ...(state.reputation ?? { counterparties: {} }),
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        'input_supplier:coop_standard': {
          score: 100,
          defaults: 0,
          violations: 0,
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
          lastReason: 'trusted supplier fixture',
        },

      },
    },
  };
}

// @lat: [[unit-engine#Engine unit tests#C2-04 variety ordering and strip-trial linkage]]
describe('C2-04 variety ordering and strip-trial linkage', () => {
  /** Invoke. */
  function invoke(
    name: string,
    state: Awaited<ReturnType<typeof createRun>>['state'],
    args: unknown,
    run: Awaited<ReturnType<typeof createRun>>,
  ) {
    const tool = findTool(name);
    if (tool === undefined) throw new Error(`missing tool ${name}`);
    return tool.invoke(state, args, { catalog: run.catalog, seed: run.seed });
  }

  test('ordering a seed variety creates a variety-encoded lot and trial default', async () => {
    const run = await createRun({ seed: 'c2-variety-order' });
    const state = trustedSupplierState({
      ...run.state,
      clock: { ...run.state.clock, day: 60, phase: 'morning' as const },
    });
    const ordered = invoke(
      'order_input',
      state,
      {
        product: 'seed-corn',
        quantity: 1_000,
        variety: 'corn-95rm',
      },
      run,
    );
    expect(ordered.code).toBe('OK');
    expect((ordered.data as { productId: string }).productId).toBe(
      'seed-corn::corn-95rm',
    );
    expect(ordered.state.scheduled[0]?.productId).toBe('seed-corn::corn-95rm');

    const field = ordered.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const trial = invoke(
      'run_strip_trial',
      ordered.state,
      {
        fieldId: field.id,
        cropId: 'corn',
        durationYears: 2,
        replicates: 3,
      },
      run,
    );
    expect(trial.code).toBe('OK');
    expect(trial.state.stripTrials?.[0]?.varietyId).toBe('corn-95rm');
    expect((trial.data as { trial: { varietyB: string } }).trial.varietyB).toBe(
      'corn-95rm',
    );
  });

  test('catalog variety ids can also be ordered and linked to a trial', async () => {
    const run = await createRun({ seed: 'c2-catalog-variety' });
    const state = trustedSupplierState({
      ...run.state,
      clock: { ...run.state.clock, day: 60, phase: 'morning' as const },
    });
    const ordered = invoke(
      'order_input',
      state,
      {
        product: 'seed-corn',
        quantity: 1_000,
        variety: 'corn_full_110rm',
      },
      run,
    );
    expect(ordered.code).toBe('OK');
    expect(ordered.state.scheduled[0]?.productId).toBe(
      'seed-corn::corn_full_110rm',
    );
    const field = ordered.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const trial = invoke(
      'run_strip_trial',
      ordered.state,
      { fieldId: field.id, cropId: 'corn' },
      run,
    );
    expect(trial.code).toBe('OK');
    expect(trial.state.stripTrials?.[0]?.varietyId).toBe('corn_full_110rm');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceClimateState).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyFieldOperationCompletion).not.toBeAny();
expectTypeOf(createAgronomySystem).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createFertilizerWorkOrder).not.toBeAny();
expectTypeOf(createNeighbourState).not.toBeAny();
expectTypeOf(createPlantingWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(fieldLocationFromId).not.toBeAny();
expectTypeOf(fieldWeather).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
expectTypeOf(stormTileBlowoutProbability).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
