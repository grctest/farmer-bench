/** Focused wave-2 regressions for scheduler readouts, resume parity, sales temperature and rotation advisory. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../../src/farmbench/engine/crop-completion.ts';
import { refinedRotationQualityFactor } from '../../src/farmbench/engine/crop-quality.ts';
import {
  MYCOTOXIN_RISK_COEFFICIENT,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../src/farmbench/engine/drying.ts';
import {
  plantingRotationQuality,
  zonedRotationPenaltyFactor,
} from '../../src/farmbench/engine/field-history.ts';
import { PROVISIONAL_GRAIN_TEMPERATURE_C } from '../../src/farmbench/engine/market-system.ts';
import { elevatorDockagePreview } from '../../src/farmbench/engine/observe-views-slices.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  parlorHoursForState,
  phaseCapacity,
  reservePhaseShareHours,
} from '../../src/farmbench/engine/scheduler/capacity.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();
const SEED = 'wave2-scheduler-rotation';

function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): {
  readonly code: string;
  readonly state: FarmState;
  readonly data: unknown;
} {
  return tool(name).invoke(state, args, { catalog, seed: SEED }) as {
    readonly code: string;
    readonly state: FarmState;
    readonly data: unknown;
  };
}

function parlorMachine(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: 'M-PARLOR',
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    purchaseCostCents: 9_000_000,
    parlorStalls: 24,
    ...overrides,
  };
}

function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 1_000,
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

// @lat: [[unit#Unit test suite#wave2-scheduler-rotation]]
describe('phase-apportioned milking readout', () => {
  test('capacity readout apportions parlor hours to the phase window', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: [...base.machinery.machines, parlorMachine()],
      },
      livestock: [...base.livestock, dairyHerd()],
    };
    const dailyParlorHours = parlorHoursForState(state);
    expect(dailyParlorHours).toBeGreaterThan(0);
    const resources = capacityResourcesForState(
      state,
      DEFAULT_CAPACITY_RESOURCES,
      catalog.equipment,
    );
    const capacity = phaseCapacity(state.clock, resources);
    const expectedMilking = reservePhaseShareHours(
      dailyParlorHours,
      capacity.windowHours,
    );
    const result = invoke('get_action_capacity', state, {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      windowHours: number;
      crewHours: number;
      milkingHoursReserved: number;
    };
    expect(data.milkingHoursReserved).toBeCloseTo(expectedMilking, 6);
    expect(data.milkingHoursReserved).toBeLessThan(dailyParlorHours);
    expect(data.crewHours).toBeCloseTo(
      Math.max(
        0,
        Math.round((capacity.crewHours - expectedMilking) * 1000) / 1000,
      ),
      6,
    );
  });
});

describe('tool-driven resume honors the plow hold', () => {
  test('a paused follower planting is held while the plow obligation is open', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clock = { ...base.clock, yearIndex: 1, day: 100 };
    const order: WorkOrderState = {
      id: 'WO-PLOW-HOLD',
      operation: 'plant',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'paused_weather',
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: null,
      lastProgressTick: null,
      pausedReason: 'weather',
      pausedDay: clock.day,
      pausedYearIndex: clock.yearIndex,
    };
    const state: FarmState = {
      ...base,
      clock,
      fields: [
        {
          ...field,
          plowRequiredNext: true,
          fieldHistory: [{ cropId: 'potato', yearIndex: 0, yieldPerAcre: 200 }],
        },
      ],
      workOrders: [order],
    };
    const result = invoke('get_work_order_resume', state, {
      workOrderId: order.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      allowed: boolean;
      decisionCode?: string;
      reason?: string;
      action?: string;
    };
    expect(data.allowed).toBe(false);
    expect(data.decisionCode).toBe('FIELD_NOT_TRAFFICABLE');
    expect(data.reason).toContain('inversion pass');
  });
});

describe('one grain-temperature authority for the sales readout', () => {
  test('dockage preview scores a lot with no probe at the shared provisional temperature', () => {
    const base = buildStartingState(catalog);
    const opening = base.inventory[0];
    if (opening === undefined) throw new Error('missing inventory lot');
    const {
      grainTemperatureC: _grainTemperatureC,
      donRiskPct: _donRiskPct,
      harvestReport: _harvestReport,
      storageStructureId: _storageStructureId,
      ...lotBase
    } = opening;
    const lot = {
      ...lotBase,
      moisturePct: 26,
      wetHoldingHours: 24,
    };
    const state: FarmState = { ...base, inventory: [lot] };
    const preview = elevatorDockagePreview(state, lot);
    const expectedRisk =
      (26 - 14) *
      (PROVISIONAL_GRAIN_TEMPERATURE_C - 10) *
      24 *
      MYCOTOXIN_RISK_COEFFICIENT;
    expect(expectedRisk).toBeGreaterThanOrEqual(
      SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
    );
    expect(preview.inspectionRecommended).toBe(true);
  });
});

describe('rotation advisory reaches stand quality once', () => {
  function seededState(cropId: string): {
    state: FarmState;
    seedUnits: number;
  } {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const crop = catalog.crops.crops.find(
      (candidate) => candidate.id === cropId,
    );
    if (crop === undefined) throw new Error(`missing crop ${cropId}`);
    const rate = effectivePlantingSeedRate(crop);
    const seedUnits = Math.ceil(rate.quantity * field.acres);
    return {
      state: {
        ...base,
        fields: base.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                soil: { ...candidate.soil, temperatureC: 15 },
              }
            : candidate,
        ),
        inventory: [
          ...base.inventory,
          {
            id: 'L-WAVE2-SEED',
            productId: `seed-${cropId}`,
            quantity: seedUnits * 2,
            unit: rate.unit,
            valueCents: 100_000,
          },
        ],
      },
      seedUnits,
    };
  }

  function plantedQuality(
    state: FarmState,
    seedUnits: number,
    cropId: string,
  ): number {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createPlantingWorkOrder(
      state,
      { fieldId: field.id, cropId, seedUnits, frostOverride: true },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const effect = result.state.workOrders.at(-1)?.effectData as
      | { seedQuality?: number }
      | undefined;
    if (effect?.seedQuality === undefined) throw new Error('missing quality');
    return effect.seedQuality;
  }

  test('a tight rotation prices quality once in the daily channel, not at planting', () => {
    const { state, seedUnits } = seededState('corn');
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const {
      zones: _zones,
      zoneHistories: _zoneHistories,
      ...bareField
    } = field;
    const tightField = {
      ...bareField,
      fieldHistory: [{ cropId: 'corn', yearIndex: state.clock.yearIndex }],
    };
    const tightState: FarmState = {
      ...state,
      fields: [tightField],
    };
    const cleanQuality = plantedQuality(
      { ...state, fields: [bareField] },
      seedUnits,
      'corn',
    );
    const tightQuality = plantedQuality(tightState, seedUnits, 'corn');
    // The planting seedQuality is no longer haircut by the acceptance factor;
    // refinedRotationQualityFactor owns the priced quality channel.
    expect(tightQuality).toBeCloseTo(cleanQuality, 5);
    expect(
      refinedRotationQualityFactor(tightField.fieldHistory, 'corn'),
    ).toBeLessThan(1);
    expect(
      plantingRotationQuality(tightField, 'corn', state.clock.yearIndex),
    ).toBeLessThan(1);
  });

  test('a zoned field prices rotation in the zone daily channel, not at planting', () => {
    const { state, seedUnits } = seededState('corn');
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new Error('missing zone');
    const zonedField = {
      ...field,
      zoneHistories: {
        [zoneId]: [{ cropId: 'corn', yearIndex: state.clock.yearIndex }],
      },
    };
    const zonedState: FarmState = { ...state, fields: [zonedField] };
    const cleanQuality = plantedQuality(state, seedUnits, 'corn');
    const zonedQuality = plantedQuality(zonedState, seedUnits, 'corn');
    expect(zonedQuality).toBeCloseTo(cleanQuality, 5);
    const expected = zonedRotationPenaltyFactor(
      zonedField,
      'corn',
      state.clock.yearIndex,
    );
    expect(expected).toBeLessThan(1);
    expect(
      refinedRotationQualityFactor(zonedField.zoneHistories?.[zoneId], 'corn'),
    ).toBeLessThan(1);
  });
});
