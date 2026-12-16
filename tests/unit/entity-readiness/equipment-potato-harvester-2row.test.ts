/** Potato harvester (2-row trailed) readiness regressions for PH2-001..PH2-014. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { potatoFieldCureForecast } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  breakdownHazard,
  coldStartFailureRisk,
} from '../../../src/farmbench/engine/machinery.ts';
import { fuelCapacityFor } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  type MachineCapabilityCatalog,
  machineCapabilityVerdict,
} from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-potato-harvester-2row]]
const catalog = await loadCatalogBundle();
const SEED = 'PH2-2';

function potatoStand() {
  return {
    ...createStand(),
    cropId: 'potato',
    stage: 'mature',
    biologicalYieldPerAcre: 400,
    yieldUnit: 'cwt',
  };
}

function createStand() {
  return {
    id: 'STAND-1',
    cropId: 'potato',
    stage: 'mature',
    plantingDay: 100,
    plantingYear: 0,
    gddTarget: 900,
    gddAccrued: 900,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 500,
    yieldUnit: 'cwt',
    biologicalYieldPerAcre: 400,
    cumulativeQuality: 0.95,
    dailyQuality: 1,
    qualityHistory: [
      { day: 240, yearIndex: 0, growthGdd: 20 },
      { day: 250, yearIndex: 0, growthGdd: 20 },
    ],
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1200,
      harvestCostCentsPerUnit: 120,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  };
}

function machine(equipmentId: string, machineId: string): MachineState {
  return {
    machineId,
    equipmentId,
    condition: 100,
    engineHours: 0,
    resaleValueCents: 6_800_000,
    fullConditionValueCents: 6_800_000,
    outOfService: false,
  } as MachineState;
}

function baseState(stoneLoad = 0): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    fields: [
      {
        ...field,
        id: 'F-001',
        stoneLoad,
        trafficable: true,
        cropStand: potatoStand() as never,
      },
    ],
    machinery: {
      ...base.machinery,
      machines: [
        machine('potato_harvester_2row', 'M-PH2'),
        machine('beet_defoliator_lifter', 'M-BEET'),
        machine('combine_class7', 'M-COMBINE'),
      ],
    },
  };
}

function catalogView(): MachineCapabilityCatalog {
  return {
    machines: catalog.equipment.machines.map((entry) => ({
      id: entry.id,
      capabilities: entry.capabilities,
      kind: entry.kind,
      mount: entry.mount,
      ...(entry.crop_scope === undefined
        ? {}
        : { crop_scope: entry.crop_scope }),
    })),
    crops: {
      crops: catalog.crops.crops.map((entry) => ({
        id: entry.id,
        base_price: entry.base_price,
      })),
    },
  } as unknown as MachineCapabilityCatalog;
}

function harvestOrder(cropId: string, machineId: string): WorkOrderState {
  const state = baseState();
  return {
    id: 'WO-PH2',
    operation: 'harvest',
    fieldId: 'F-001',
    acres: state.fields[0]?.acres ?? 40,
    machineId,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'active',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 2,
    startedTick: state.clock.ticks,
    lastProgressTick: null,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  } as unknown as WorkOrderState;
}

function settle(state: FarmState, settings: Record<string, unknown> = {}) {
  const order = {
    ...harvestOrder('potato', 'M-PH2'),
    status: 'complete',
    ...(Object.keys(settings).length > 0
      ? {
          effectData: {
            kind: 'harvest_crop',
            cropId: 'potato',
            ...settings,
          },
        }
      : {}),
  } as unknown as WorkOrderState;
  return applyCropWorkOrderCompletion(
    state,
    order,
    catalog.crops,
    { ...state.clock, phase: 'afternoon' },
    catalog.grainHandling,
    SEED,
  );
}

function harvesterOf(state: FarmState) {
  const found = state.machinery.machines.find((m) => m.machineId === 'M-PH2');
  if (found === undefined) throw new Error('missing harvester');
  return found;
}

describe('PH2-001: bound machine crop scope gates harvest binding', () => {
  test('a bought potato lifter binds a mature potato field', () => {
    const state = baseState(3);
    const verdict = machineCapabilityVerdict(
      state,
      harvestOrder('potato', 'M-PH2'),
      harvesterOf(state),
      catalogView(),
    );
    expect(verdict.ok).toBe(true);
  });

  test('a combine cannot bind a potato order even when a lifter is owned', () => {
    const state = baseState(3);
    const combine = state.machinery.machines.find(
      (m) => m.machineId === 'M-COMBINE',
    );
    if (combine === undefined) throw new Error('missing combine');
    const verdict = machineCapabilityVerdict(
      state,
      harvestOrder('potato', 'M-COMBINE'),
      combine,
      catalogView(),
    );
    expect(verdict.ok).toBe(false);
    expect(['IMPLEMENT_INCOMPATIBLE', 'CROP_SCOPE_MISMATCH']).toContain(
      verdict.code,
    );
    expect(verdict.data.cropId).toBe('potato');
  });

  test('a potato lifter cannot bind a sugar-beet order even when a beet lifter is owned', () => {
    const state = baseState(3);
    const verdict = machineCapabilityVerdict(
      state,
      harvestOrder('sugar_beet', 'M-PH2'),
      harvesterOf(state),
      catalogView(),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('order creation refuses a wrong-crop machine before a work order exists', () => {
    const before = baseState(3);
    const result = createHarvestWorkOrder(
      before,
      { fieldId: 'F-001', machineId: 'M-COMBINE', frostOverride: true },
      { catalog, seed: SEED } as never,
    );
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(result.state.workOrders.length).toBe(before.workOrders.length);
    expect(result.state.finance.cashCents).toBe(before.finance.cashCents);
  });
});

describe('PH2-005: stone ingestion moves condition, resale and hazard', () => {
  test('a seeded stone strike drops condition and grounds the harvester', () => {
    const before = baseState(3);
    const machineBefore = harvesterOf(before);
    const after = settle(before);
    const machineAfter = harvesterOf(after);
    expect(machineAfter.condition).toBeLessThan(machineBefore.condition);
    expect(machineAfter.resaleValueCents).toBeLessThan(
      machineBefore.resaleValueCents,
    );
    expect(machineAfter.outOfService).toBe(true);
    expect(machineAfter.readyTick).toBeGreaterThan(before.clock.ticks);
    expect(breakdownHazard(machineAfter, 10)).toBeGreaterThan(
      breakdownHazard(machineBefore, 10),
    );
  });

  test('a cleared field has no downtime, damage or condition change', () => {
    const before = baseState(0);
    const after = settle(before);
    const machineBefore = harvesterOf(before);
    const machineAfter = harvesterOf(after);
    expect(machineAfter.condition).toBe(machineBefore.condition);
    expect(machineAfter.outOfService).not.toBe(true);
    expect(after.ledger.postings.length).toBe(before.ledger.postings.length);
  });
});

describe('PH2-007: grain-combine settings never apply to a root lifter', () => {
  test('combine settings on a potato lot are ignored', () => {
    const after = settle(baseState(0), {
      cylinderConcaveMm: 30,
      fanRpm: 1500,
      groundSpeedKph: 12,
    });
    const lot = after.inventory.find((item) => item.id === 'L-WO-PH2');
    if (lot === undefined) throw new Error('missing potato lot');
    expect(lot.harvestReport?.rotorLossPct ?? 0).toBe(0);
    expect(
      after.notices.some((notice) => notice.code === 'COMBINE_SETTINGS_LOSS'),
    ).toBe(false);
  });

  test('a real combine with out-of-window settings takes rotor loss', () => {
    const before = baseState(0);
    const order = {
      ...harvestOrder('potato', 'M-COMBINE'),
      status: 'complete',
      effectData: {
        kind: 'harvest_crop',
        cropId: 'potato',
        cylinderConcaveMm: 30,
        fanRpm: 1500,
        groundSpeedKph: 12,
      },
    } as unknown as WorkOrderState;
    const after = applyCropWorkOrderCompletion(
      before,
      order,
      catalog.crops,
      { ...before.clock, phase: 'afternoon' },
      catalog.grainHandling,
      SEED,
    );
    expect(after.notices.some((n) => n.code === 'COMBINE_SETTINGS_LOSS')).toBe(
      true,
    );
  });
});

describe('PH2-010: pre-lift cure and grade risk are observable', () => {
  test('a warm, delayed, stony field forecasts a sample grade', () => {
    const forecast = potatoFieldCureForecast({
      soilTempC: 30,
      daysDelayed: 20,
      blightPressure: 0.4,
      cumulativeQuality: 0.9,
      stoneLoad: 3,
    });
    expect(forecast.gradeRisk).toBe(true);
    expect(forecast.predictedGrade).toBe('sample');
    expect(forecast.curingDays).toBe(5);
  });

  test('a cool, timely, stone-free field forecasts US No. 1 without risk', () => {
    const forecast = potatoFieldCureForecast({
      soilTempC: 12,
      daysDelayed: 0,
      blightPressure: 0,
      cumulativeQuality: 0.95,
      stoneLoad: 0,
    });
    expect(forecast.gradeRisk).toBe(false);
    expect(forecast.predictedGrade).toBe('US No. 1');
    expect(forecast.reason).toBeUndefined();
  });

  test('field observation publishes the forecast and enabling tools', () => {
    const base = baseState(3);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          soil: { ...field.soil, temperatureC: 30 },
          cropQuality: { ...field.cropQuality, blightPressure: 0.4 },
        },
      ],
    } as FarmState;
    const observation = buildObservation(state) as unknown as {
      readonly fields: readonly {
        readonly id?: string;
        readonly cureForecast?: {
          readonly gradeRisk?: boolean;
          readonly predictedGrade?: string;
          readonly enablingTools?: readonly string[];
        };
      }[];
    };
    const row = observation.fields.find((entry) => entry.id === 'F-001');
    expect(row?.cureForecast?.gradeRisk).toBe(true);
    expect(row?.cureForecast?.enablingTools).toContain('harvest_field');
  });
});

describe('PH2-004/012/013/014: applied acquisition and cold-start fixes', () => {
  test('cold-start risk is zero for winter diesel and 25 points for summer diesel in a freeze', () => {
    expect(coldStartFailureRisk(true, true)).toBe(0);
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    expect(coldStartFailureRisk(false, false)).toBe(0);
  });

  test('the catalog gives the trailed lifter no on-board tank', () => {
    const entry = catalog.equipment.machines.find(
      (item) => item.id === 'potato_harvester_2row',
    );
    expect(entry?.fuel_capacity_l).toBeNull();
    expect(
      fuelCapacityFor('potato_harvester_2row', catalog.equipment),
    ).toBeNull();
    expect(fuelCapacityFor('combine_class7', catalog.equipment)).toBe(500);
  });

  test('the catalog advertises a 2 ac/h, 1.8 m pass for the lifter', () => {
    const entry = catalog.equipment.machines.find(
      (item) => item.id === 'potato_harvester_2row',
    );
    expect(entry?.acres_per_hour).toBe(2);
    expect(entry?.working_width_m).toBe(1.8);
  });
});
