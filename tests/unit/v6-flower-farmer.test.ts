/** Regression coverage for the agent-readiness v6 flower-farmer findings (FF-05..FF-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../../src/farmbench/core/calendar.ts';
import { applyFlowerHarvestCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { harvestQualityOverlay } from '../../src/farmbench/engine/crop-quality.ts';
import { advanceZoneTick } from '../../src/farmbench/engine/crop-zones.ts';
import {
  createFlowerCuttingState,
  FLOWER_GRADES,
  FLOWER_SALE_UNIT,
} from '../../src/farmbench/engine/flower-contract.ts';
import {
  buildFlowerCoolerStructure,
  COOLER_FULL_CODE,
  FLOWER_COOLER_BUILD_SPEC,
  flowerCoolerCapacityGate,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { flowerCoolerAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import { detailedNavSync } from '../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { observabilityToolEntries } from '../../src/farmbench/tools/registry/observability.ts';
import { profitLeversToolEntries } from '../../src/farmbench/tools/registry/profit-levers.ts';
import { storageToolEntries } from '../../src/farmbench/tools/registry/storage.ts';
import { structuresToolEntries } from '../../src/farmbench/tools/registry/structures.ts';
import type { OrderedToolDefinition } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#flower-farmer v6 findings]]
const catalog = await loadCatalogBundle();

function invoke(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
  args: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

function flowerCrop() {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

const cutDay = runDayFromCalendarDate(6, 10);

function flowerStand(state: FarmState): CropStand {
  return {
    cropId: 'cut_flowers',
    baseTempC: 5,
    upperTempC: 30,
    gddTarget: 650,
    plantingDay: 1,
    plantingYear: state.clock.yearIndex,
    stage: 'flowering',
    gddAccrued: 650,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    sensitivities: [1, 0, 0, 0, 0, 0],
    yieldPotentialPerAcre: 6_000,
    biologicalYieldPerAcre: 6_000,
    yieldUnit: FLOWER_SALE_UNIT,
    floweringHotDays: 2,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: flowerCrop().cutting?.expected_cuts_per_year ?? 4,
      windows: flowerCrop().cutting?.windows ?? [],
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    }),
  };
}

function withFlowerStand(
  state: FarmState,
  patch: Partial<CropStand> = {},
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  return {
    ...state,
    clock: { ...state.clock, day: cutDay },
    fields: state.fields.map((item, index) =>
      index === 0
        ? {
            ...item,
            cropStand: { ...flowerStand(state), ...patch },
            residueKgHa: 0,
          }
        : item,
    ),
  };
}

function withFlowerLot(
  state: FarmState,
  quantity: number,
  lotId = 'FL-V6',
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: lotId,
        productId: 'cut_flowers',
        quantity,
        unit: FLOWER_SALE_UNIT,
        valueCents: quantity * 100,
        grade: 'florist_a',
      },
    ],
  };
}

describe('FF-06 partial holding and multiple flower coolers', () => {
  test('hold_flowers cools a partial quantity and leaves the rest as raw stock', () => {
    const state = withFlowerLot(
      buildFlowerCoolerStructure(buildStartingState(catalog), {
        clock: buildStartingState(catalog).clock,
      }),
      5_000,
    );
    const held = invoke(storageToolEntries, 'manage_storage', state, {
      action: 'hold_flowers',
      lotId: 'FL-V6',
      quantity: 1_500,
    });
    expect(held.code).toBe('OK');
    const data = held.data as Record<string, unknown>;
    expect(data['heldQuantity']).toBe(1_500);
    expect(data['remainingLotQuantity']).toBe(3_500);
    expect(data['structureId']).toBe(FLOWER_COOLER_BUILD_SPEC.id);
    const heldLot = held.state.inventory.find(
      (lot) => lot.id === data['heldLotId'],
    );
    expect(heldLot?.quantity).toBe(1_500);
    expect(heldLot?.storageStructureId).toBe(FLOWER_COOLER_BUILD_SPEC.id);
    const rawLot = held.state.inventory.find((lot) => lot.id === 'FL-V6');
    expect(rawLot?.quantity).toBe(3_500);
    expect(rawLot?.storageStructureId).toBeUndefined();
  });

  test('a cooler-full refusal names a tool that can free capacity', () => {
    const base = buildStartingState(catalog);
    const state = withFlowerLot(
      buildFlowerCoolerStructure(base, { clock: base.clock }),
      5_000,
    );
    const gate = flowerCoolerCapacityGate(
      state,
      5_000,
      FLOWER_COOLER_BUILD_SPEC.id,
    );
    expect(gate.ok).toBe(false);
    if (gate.ok) throw new Error('expected cooler-full');
    expect(gate.code).toBe(COOLER_FULL_CODE);
    expect(gate.data.enablingTool).toBe('sell_direct');
  });

  test('build_structure allows a second flower cooler with a unique id', () => {
    const state = buildStartingState(catalog);
    const first = invoke(structuresToolEntries, 'build_structure', state, {
      structureKind: 'flower_cooler',
    });
    expect(first.code).toBe('OK');
    const second = invoke(
      structuresToolEntries,
      'build_structure',
      first.state,
      {
        structureKind: 'flower_cooler',
      },
    );
    expect(second.code).toBe('OK');
    const firstId = (first.data as Record<string, unknown>)['structureId'];
    const secondId = (second.data as Record<string, unknown>)['structureId'];
    expect(firstId).toBe(FLOWER_COOLER_BUILD_SPEC.id);
    expect(secondId).not.toBe(firstId);
    expect(
      second.state.structures.filter((item) => item.bunchCapacity !== undefined)
        .length,
    ).toBe(2);
  });
});

describe('FF-07 floweringHotDays resets', () => {
  test('a cool flowering night clears the persisted hot-day counter', () => {
    const state = buildStartingState(catalog);
    const zone = {
      id: 'Z-V6',
      acres: 20,
      standStatus: 'active' as const,
      cropStand: flowerStand(state),
    };
    const hot = advanceZoneTick(zone, {
      day: 200,
      yearIndex: 0,
      phase: 'night',
      tMinC: 20,
      tMaxC: 33,
    });
    expect(hot.cropStand?.floweringHotDays).toBe(3);
    const cool = advanceZoneTick(hot, {
      day: 201,
      yearIndex: 0,
      phase: 'night',
      tMinC: 12,
      tMaxC: 24,
    });
    expect(cool.cropStand?.floweringHotDays).toBe(0);
  });

  test('a non-final flower cut resets the hot-day counter for the next bloom', () => {
    const base = buildStartingState(catalog);
    const state = buildFlowerCoolerStructure(base, { clock: base.clock });
    const preparedBase = withFlowerStand(state, { floweringHotDays: 4 });
    const prepared: FarmState = {
      ...preparedBase,
      fields: preparedBase.fields.map((item, index) =>
        index === 0 ? { ...item, acres: 1 } : item,
      ),
    };
    const field = prepared.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const order = createWorkOrder({
      id: 'WO-V6-CUT',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      plan: planOperation(
        { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 4, speedKmh: 4, baseEfficiency: 0.8 },
      ),
      createdTick: cutDay,
      effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
    });
    const crew = [
      {
        id: 'W-V6',
        role: 'flower_cutter',
        skill: 0.7,
        hourlyWageCents: 2_000,
        shiftHours: 12,
        fatigue: 0,
        payAccruedCents: 0,
        employed: true,
      },
      ...Array.from({ length: 3 }, (_, index) => ({
        id: `W-V6-${index + 2}`,
        role: 'flower_cutter',
        skill: 0.7,
        hourlyWageCents: 2_000,
        shiftHours: 12,
        fatigue: 0,
        payAccruedCents: 0,
        employed: true,
      })),
    ];
    const queued: FarmState = {
      ...prepared,
      labour: {
        workers: crew,
        wagesPayableCents: 0,
      },
      workerSeams: crew.map((worker) => ({
        workerId: worker.id,
        specialty: 'flower_cutter',
        specialtySkill: 0.7,
      })) as never,
      extendedSystems: {
        ...prepared.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
        },
      },
      workOrders: [...prepared.workOrders, order],
    };
    const harvested = applyFlowerHarvestCompletion(
      queued,
      { ...order, operatorId: 'W-V6' },
      field,
      0,
      flowerCrop(),
      prepared.clock,
    );
    const stand = harvested.fields[0]?.cropStand;
    expect(stand?.floweringHotDays).toBe(0);
    expect(stand?.stage).toBe('planted');
  });
});

describe('FF-08 flower grade consumes persisted flowering hot days', () => {
  test('hot flowering days downgrade the flower harvest grade', () => {
    const state = withFlowerStand(buildStartingState(catalog), {
      floweringHotDays: 0,
    });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const base = harvestQualityOverlay({
      cropId: 'cut_flowers',
      stand: { cumulativeQuality: 1, plantingYear: state.clock.yearIndex },
      field,
      daysDelayed: 0,
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    });
    const hot = harvestQualityOverlay({
      cropId: 'cut_flowers',
      stand: {
        cumulativeQuality: 1,
        plantingYear: state.clock.yearIndex,
        floweringHotDays: 10,
      },
      field,
      daysDelayed: 0,
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    });
    expect(FLOWER_GRADES.indexOf(hot.grade)).toBeGreaterThan(
      FLOWER_GRADES.indexOf(base.grade),
    );
  });
});

describe('FF-09 flower alerts point at a selling tool', () => {
  test('a full cooler alert names sell_direct', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const full: FarmState = {
      ...cooled,
      inventory: [
        ...cooled.inventory,
        {
          id: 'FL-FULL',
          productId: 'cut_flowers',
          quantity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
          unit: FLOWER_SALE_UNIT,
          valueCents: 10_000,
          grade: 'florist_a',
          storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
        },
      ],
    };
    const alert = flowerCoolerAlerts(full).find((item) =>
      item.id.startsWith('flower_capacity:'),
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('sell_direct');
  });
});

describe('FF-10 flower discovery surfaces', () => {
  test('get_crop_guide publishes the flowering ladder, cut windows and cuts', () => {
    const state = buildStartingState(catalog);
    const result = invoke(observabilityToolEntries, 'get_crop_guide', state, {
      crop: 'cut_flowers',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const bulletin = data['bulletin'] as Record<string, unknown>;
    expect(bulletin['stages']).toContain('flowering');
    expect(bulletin['stages']).not.toContain('dormancy');
    const cutting = data['flowerCutting'] as Record<string, unknown>;
    expect(cutting['expectedCutsPerYear']).toBe(4);
    expect((cutting['cutWindows'] as unknown[]).length).toBe(4);
    expect(cutting['saleUnit']).toBe(FLOWER_SALE_UNIT);
  });

  test('get_profit_levers exposes the flower lever', () => {
    const state = buildStartingState(catalog);
    const result = invoke(
      profitLeversToolEntries,
      'get_profit_levers',
      state,
      {},
    );
    expect(result.code).toBe('OK');
    const levers = (result.data as Record<string, unknown>)['levers'] as {
      id: string;
    }[];
    expect(levers.some((lever) => lever.id === 'flower_bunches')).toBe(true);
  });
});

describe('FF-05/FF-11 flower NAV bucket and readout wiring', () => {
  test('flower NAV line is carved out without changing the total', () => {
    const state = buildStartingState(catalog);
    const before = computeNav(state);
    const cooler = buildFlowerCoolerStructure(state, { clock: state.clock });
    const withLot = withFlowerLot(cooler, 100);
    const after = computeNav(withLot);
    const structure = cooler.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    expect(before.flower ?? 0).toBe(0);
    expect((after.flower ?? 0) - (before.flower ?? 0)).toBe(
      (structure?.fullResaleValueCents ?? 0) + 10_000,
    );
    // The cooler's cash cost and asset basis offset, so the only total change
    // is the newly minted bunch lot; the bucket split never moves the total.
    expect(after.total - before.total).toBe(10_000);
  });

  test('get_nav_breakdown uses the detailedNavSync readout path', () => {
    const state = withFlowerLot(
      buildFlowerCoolerStructure(buildStartingState(catalog), {
        clock: buildStartingState(catalog).clock,
      }),
      100,
    );
    const result = invoke(
      observabilityToolEntries,
      'get_nav_breakdown',
      state,
      {
        section: 'all',
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const components = data['components'] as Record<string, number>;
    expect(components['flower']).toBeGreaterThan(0);
    const detailed = detailedNavSync(state, state);
    expect(data['totalCents']).toBe(detailed.total);
    expect(data['lotsTotal']).toBe(detailed.lotLines.length);
  });
});
