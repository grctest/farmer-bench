/** Winterise completion, frost harvest gates, irrigation allocation violations and task-kind odds. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  sprayGuardCoverFactor,
  unattendedLossCoverFactor,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { applyIrrigateCompletion } from '../../../src/farmbench/engine/water-rights.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';

const catalog = await loadCatalogBundle();

/** Mature stand. */
function matureStand(cropId: string, yieldUnit = 'bu') {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit,
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1000,
    cumulativeQuality: 0.8,
    dailyQuality: 0.8,
    biologicalYieldPerAcre: 160,
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: 180,
      phosphorusKgHa: 40,
      potassiumKgHa: 60,
    },
  };
}

// @lat: [[unit-engine#Engine unit tests#winterise completion dispatch]]
describe('winterise completion dispatch', () => {
  test('book → complete stamps winterised flags without throwing', async () => {
    const run = await createRun({ seed: 'remainder-winterise' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = {
      id: 'WO-WINTER-1',
      operation: 'winterise_irrigation',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: run.state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: run.state.clock.ticks,
      lastProgressTick: run.state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'winterise_irrigation' },
    } as unknown as WorkOrderState;
    const next = applyCropWorkOrderCompletion(
      run.state,
      order,
      catalog.crops,
      { ...run.state.clock, phase: 'afternoon' as const },
      catalog.grainHandling,
      run.seed,
    );
    const updated = next.fields.find(
      (matchingField) => matchingField.id === field.id,
    );
    expect(updated?.winterisedYearIndex).toBe(run.state.clock.yearIndex);
    expect(updated?.winterisedDay).toBe(run.state.clock.day);
  });

  test('verify_field completion is a no-op (no throw)', async () => {
    const run = await createRun({ seed: 'remainder-verify' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = {
      id: 'WO-VERIFY-1',
      operation: 'verify_field',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: run.state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: run.state.clock.ticks,
      lastProgressTick: run.state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'verify_field', checkKind: 'dig_check' },
    } as unknown as WorkOrderState;
    const next = applyCropWorkOrderCompletion(
      run.state,
      order,
      catalog.crops,
      { ...run.state.clock, phase: 'afternoon' as const },
      catalog.grainHandling,
      run.seed,
    );
    expect(next.fields.length).toBe(run.state.fields.length);
  });
});

// @lat: [[unit-engine#Engine unit tests#frost harvest gate wiring]]
describe('frost harvest gate wiring', () => {
  test('tender crop + frost forecast blocked without override, flagged with it', async () => {
    const run = await createRun({ seed: 'remainder-frost-harvest' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      fields: run.state.fields.map((candidateField) =>
        candidateField.id === field.id
          ? {
              ...candidateField,
              trafficable: true,
              cropStand: matureStand('potato', 'cwt'),
            }
          : candidateField,
      ),
    };
    // potato is frost-tender; force a freezing forecast explicitly.
    const blocked = createHarvestWorkOrder(
      state,
      { fieldId: field.id, forecastMinC: -2 },
      { catalog, seed: run.seed },
    );
    expect(blocked.code).toBe('FROST_RISK');
    const flagged = createHarvestWorkOrder(
      state,
      { fieldId: field.id, forecastMinC: -2, frostOverride: true },
      { catalog, seed: run.seed },
    );
    expect(flagged.code === 'OK' || flagged.code === 'QUEUED').toBe(true);
    const data = flagged.data as {
      qualityRisk?: number;
      warnings?: readonly string[];
      frostOverride?: boolean;
    };
    expect(
      flagged.state.fields.find(
        (matchingField) => matchingField.id === field.id,
      )?.frostRiskFlag,
    ).toBe(true);
    expect(data.frostOverride).toBe(true);
    expect(data.qualityRisk ?? 0).toBeGreaterThan(0);
    expect(
      data.warnings?.some((warning) => warning.includes('frost_override')),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#irrigation allocation violation]]
describe('irrigation allocation violation', () => {
  test('requesting more than the remaining allocation records a violation', async () => {
    const run = await createRun({ seed: 'remainder-irrigation' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const water = {
      lastIrrigationYearIndex: 0,
      lastIrrigationDay: 1,
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'well' as const,
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 24.9,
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
    const state = { ...run.state, water };
    const order = {
      id: 'WO-IRR-OVER',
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
      effectData: { kind: 'irrigate_field', mm: 50 },
    } as unknown as WorkOrderState;
    if (order.effectData?.kind !== 'irrigate_field')
      throw new Error('bad effect');
    const next = applyIrrigateCompletion(state, order, order.effectData, {
      ...state.clock,
      phase: 'afternoon' as const,
    });
    const kinds = (next.extendedSystems?.compliance?.violations ?? []).map(
      (violation) => violation.kind,
    );
    expect(kinds).toContain('irrigation_allocation');
  });
});

// @lat: [[unit-engine#Engine unit tests#task-kind odds coupling]]
describe('task-kind odds coupling', () => {
  test('night/lambing cover halves unattended-loss odds', () => {
    const bare = { taskAssignments: [] };
    expect(unattendedLossCoverFactor(bare, 0, 100)).toBe(1);
    const night = {
      taskAssignments: [
        { id: 'T1', kind: 'night_check', yearIndex: 0, day: 100 },
      ],
    };
    expect(unattendedLossCoverFactor(night as never, 0, 100)).toBeCloseTo(0.5);
    const both = {
      taskAssignments: [
        { id: 'T1', kind: 'night_check', yearIndex: 0, day: 100 },
        { id: 'T2', kind: 'lambing_watch', yearIndex: 0, day: 100 },
      ],
    };
    expect(unattendedLossCoverFactor(both as never, 0, 100)).toBeCloseTo(0.25);
    // Wrong day gives no cover.
    expect(unattendedLossCoverFactor(night as never, 0, 101)).toBe(1);
  });

  test('spray-guard cover halves drift-complaint odds', () => {
    const bare = { taskAssignments: [] };
    expect(sprayGuardCoverFactor(bare, 0, 100)).toBe(1);
    const guard = {
      taskAssignments: [
        { id: 'T1', kind: 'spray_guard', yearIndex: 0, day: 100 },
      ],
    };
    expect(sprayGuardCoverFactor(guard as never, 0, 100)).toBeCloseTo(0.5);
  });
});

// @lat: [[unit-engine#Engine unit tests#settlement ticket lines in settle response]]
describe('settlement ticket lines in settle response', () => {
  test('settle_elevator response carries the visible ticket lines', async () => {
    const { invokeTool, createSession } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const session = createSession(
      await createRun({ seed: 'remainder-settle' }),
    );
    const lot = {
      id: 'L-SETTLE-1',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 500 } },
        inventory: [...session.run.state.inventory, lot],
      },
    };
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: 'L-SETTLE-1',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      settlementTicket?: {
        lines?: readonly { label: string; amountCents: number }[];
        netCents?: number;
      };
      ticketLines?: readonly { label: string; amountCents: number }[];
    };
    expect(data.settlementTicket).toBeDefined();
    expect(data.ticketLines).toBeDefined();
    expect(data.ticketLines?.length).toBeGreaterThan(0);
    expect(
      data.ticketLines?.some((ticketLine) => ticketLine.label === 'gross'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#contractor till/plant/drill bookings]]
describe('contractor till/plant/drill bookings', () => {
  test('till booking succeeds with deposit accounting', async () => {
    const { invokeTool, createSession } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const session = createSession(
      await createRun({ seed: 'remainder-contractor' }),
    );
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const res = await invokeTool(session, 'hire_contractor', {
      service: 'till',
      fieldId: field.id,
      startDay: 5,
      bookOnly: true,
    });
    expect(res.code).toBe('OK');
    const data = res.data as { booked?: boolean; lockedCostCents?: number };
    expect(data.booked).toBe(true);
    expect(data.lockedCostCents ?? 0).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyIrrigateCompletion).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createHarvestWorkOrder).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(sprayGuardCoverFactor).not.toBeAny();
expectTypeOf(unattendedLossCoverFactor).not.toBeAny();
