import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../src/farmbench/core/calendar.ts';
import { applyFlowerHarvestCompletion } from '../src/farmbench/engine/crop-completion.ts';
import { advanceStoredCropQuality } from '../src/farmbench/engine/crop-quality.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
} from '../src/farmbench/engine/flower-contract.ts';
import { flowerEnterpriseObservation } from '../src/farmbench/engine/flower-enterprise.ts';
import type { FlowerQualityState } from '../src/farmbench/engine/flower-quality.ts';
import {
  buildFlowerCoolerStructure,
  COOLING_REQUIRED_CODE,
  FLOWER_COOLER_BUILD_SPEC,
  flowerCoolerOperatingCostCents,
  flowerCoolingGate,
  postFlowerCoolerOperatingCost,
} from '../src/farmbench/engine/infrastructure-assets.ts';
import { FLOWER_COOLER_OPERATING_MEMO_PREFIX } from '../src/farmbench/engine/ledger.ts';
import type { CropStand } from '../src/farmbench/engine/phenology.ts';
import { planOperation } from '../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../src/farmbench/engine/state/types.ts';
import { marketChannelsToolEntries } from '../src/farmbench/tools/registry/market-channels.ts';
import { storageToolEntries } from '../src/farmbench/tools/registry/storage.ts';
import { structuresToolEntries } from '../src/farmbench/tools/registry/structures.ts';
import type { OrderedToolDefinition } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#flower-cooler]]
const catalog = await loadCatalogBundle();

function flowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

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

const cutDay = runDayFromCalendarDate(6, 10);
const workerId = 'W-FLOWER';

function flowerState(acres: number): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const stand: CropStand = {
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
    sensitivities: [1, 1, 1, 1, 1, 1],
    yieldPotentialPerAcre: 6_000,
    biologicalYieldPerAcre: 6_000,
    yieldUnit: FLOWER_SALE_UNIT,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: flowerCrop().cutting?.expected_cuts_per_year ?? 4,
      windows: flowerCrop().cutting?.windows ?? [],
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    }),
  };
  return {
    ...state,
    clock: { ...state.clock, day: cutDay },
    fields: state.fields.map((item, index) =>
      index === 0 ? { ...item, acres, cropStand: stand, residueKgHa: 0 } : item,
    ),
    labour: {
      workers: [
        {
          id: workerId,
          role: 'flower_cutter',
          skill: 0.7,
          hourlyWageCents: 2_000,
          shiftHours: 8,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
        },
      ],
      wagesPayableCents: 0,
    },
  };
}

function harvest(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const order = createWorkOrder({
    id: 'WO-COOLER-CUT',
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
  const queued: FarmState = {
    ...state,
    workOrders: [...state.workOrders, order],
  };
  return applyFlowerHarvestCompletion(
    queued,
    { ...order, operatorId: workerId },
    field,
    0,
    flowerCrop(),
    state.clock,
  );
}

const flowerQuality: FlowerQualityState = {
  grade: 'florist_a',
  turgorPct: 90,
  stemLengthCm: 55,
  bloomCount: 5,
  damagePct: 0,
  initialVaseLifeDays: 10,
  remainingVaseLifeDays: 10,
};

describe('flower cooler build and gate', () => {
  test('build_structure admits flower_cooler and dispatches the builder', () => {
    const build = structuresToolEntries.find(
      (entry) => entry.tool.name === 'build_structure',
    );
    if (build === undefined) throw new Error('missing build_structure');
    const schema = build.tool.inputSchema as {
      properties: { structureKind: { enum: readonly string[] } };
    };
    expect(schema.properties.structureKind.enum).toContain('flower_cooler');
    const state = buildStartingState(catalog);
    const built = build.tool.invoke(state, { structureKind: 'flower_cooler' });
    expect(built.code).toBe('OK');
    const structure = built.state.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    expect(structure?.bunchCapacity).toBe(
      FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    );
    expect(
      built.state.extendedSystems?.infrastructure?.assets?.some(
        (asset) => asset.id === `${FLOWER_COOLER_BUILD_SPEC.id}_asset`,
      ),
    ).toBe(true);
    expect(built.state.finance.cashCents).toBe(
      state.finance.cashCents - FLOWER_COOLER_BUILD_SPEC.costCents,
    );
    const repeat = build.tool.invoke(built.state, {
      structureKind: 'flower_cooler',
    });
    expect(repeat.code).toBe('DUPLICATE_STRUCTURE');
    expect(repeat.state).toBe(built.state);
  });

  test('cooling gate names hold_flowers when no serviceable cooler exists', () => {
    const state = buildStartingState(catalog);
    const blocked = flowerCoolingGate(state);
    expect(blocked.ok).toBe(false);
    if (blocked.ok) throw new Error('expected a cooling block');
    expect(blocked.code).toBe(COOLING_REQUIRED_CODE);
    expect(blocked.data.enablingTool).toBe('hold_flowers');
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    expect(flowerCoolingGate(cooled).ok).toBe(true);
  });

  test('harvest without a cooler queues the order and leaves the stand intact', () => {
    const state = flowerState(1);
    const result = harvest(state);
    expect(result.inventory.some((lot) => lot.id === 'FL-WO-COOLER-CUT')).toBe(
      false,
    );
    expect(result.fields[0]?.cropStand?.cropId).toBe('cut_flowers');
    const notice = result.notices.find(
      (item) => item.code === COOLING_REQUIRED_CODE,
    );
    expect(notice?.enablingTool).toBe('hold_flowers');
    expect(
      result.workOrders.find((order) => order.id === 'WO-COOLER-CUT')
        ?.pausedReason,
    ).toBe(COOLING_REQUIRED_CODE);
  });

  test('hold and sale tools refuse flower lots without a cooler', () => {
    const state = buildStartingState(catalog);
    const lotId = 'FL-COOLER-GATE';
    const withLot: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
        },
      ],
    };
    const held = invoke(storageToolEntries, 'manage_storage', withLot, {
      action: 'hold_flowers',
      lotId,
    });
    expect(held.code).toBe(COOLING_REQUIRED_CODE);
    expect((held.data as Record<string, unknown>)['enablingTool']).toBe(
      'hold_flowers',
    );
    expect(held.state).toBe(withLot);
    const sold = invoke(marketChannelsToolEntries, 'sell_direct', withLot, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId,
    });
    expect(sold.code).toBe(COOLING_REQUIRED_CODE);
    expect((sold.data as Record<string, unknown>)['enablingTool']).toBe(
      'hold_flowers',
    );
    expect(sold.state).toBe(withLot);
  });

  test('a refused flower lot is disposed without a cooler', () => {
    const state = buildStartingState(catalog);
    const lotId = 'FL-COOLER-CULL';
    const withLot: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'cull',
        },
      ],
    };
    const disposed = invoke(marketChannelsToolEntries, 'sell_direct', withLot, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId,
    });
    expect(disposed.code).toBe('OK');
    expect((disposed.data as Record<string, unknown>)['disposal']).toBe(true);
    expect(disposed.state.inventory.some((lot) => lot.id === lotId)).toBe(
      false,
    );
  });
});

describe('flower cooler night decay and recurring cost', () => {
  test('night decay reads live cooler setpoints instead of stamped values', () => {
    const state = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const structure = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (structure === undefined) throw new Error('missing cooler structure');
    const lot: InventoryLotState = {
      id: 'FL-COOLER-DECAY',
      productId: 'cut_flowers',
      quantity: 10,
      unit: FLOWER_SALE_UNIT,
      valueCents: 1_000,
      grade: 'florist_a',
      storageStructureId: structure.id,
      storageQuality: {
        handlingClass: 'ornamental',
        holdingTempC: 30,
        holdingRhPct: 50,
        storedYearIndex: state.clock.yearIndex,
        storedDay: state.clock.day,
        flowerQuality,
      },
    };
    const clock = {
      ...state.clock,
      day: state.clock.day + 1,
      phase: 'night' as const,
    };
    const decayed = advanceStoredCropQuality([lot], clock, [structure])[0];
    expect(decayed?.storageQuality?.flowerQuality?.remainingVaseLifeDays).toBe(
      9,
    );
    const stamped = advanceStoredCropQuality([lot], clock, [])[0];
    expect(
      stamped?.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 10,
    ).toBeLessThan(
      decayed?.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 0,
    );
    const failed = advanceStoredCropQuality([lot], clock, [
      { ...structure, condition: 0 },
    ])[0];
    expect(
      failed?.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 10,
    ).toBeLessThan(
      decayed?.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 0,
    );
  });

  test('operating cost is once-keyed, setpoint-derived, and observable', () => {
    const state = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const structure = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (structure === undefined) throw new Error('missing cooler structure');
    const cost = flowerCoolerOperatingCostCents(structure);
    expect(cost.totalCents).toBe(cost.energyCents + cost.handlingCents);
    const posted = postFlowerCoolerOperatingCost(cooled, state.clock);
    const operating = posted.ledger.postings.filter((posting) =>
      posting.memo.startsWith(FLOWER_COOLER_OPERATING_MEMO_PREFIX),
    );
    expect(operating).toHaveLength(1);
    expect(operating[0]?.onceKey).toBeDefined();
    expect(operating[0]?.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ accountId: 'utilities', direction: 'debit' }),
        expect.objectContaining({ accountId: 'storage', direction: 'debit' }),
        expect.objectContaining({
          accountId: 'cash',
          direction: 'credit',
          amountCents: cost.totalCents,
        }),
      ]),
    );
    const repeated = postFlowerCoolerOperatingCost(posted, state.clock);
    expect(repeated).toBe(posted);
    expect(repeated.ledger.postings).toHaveLength(
      posted.ledger.postings.length,
    );
    expect(
      flowerEnterpriseObservation(repeated).costCents,
    ).toBeGreaterThanOrEqual(cost.totalCents);
  });
});
