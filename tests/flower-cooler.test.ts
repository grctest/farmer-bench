import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../src/farmbench/core/calendar.ts';
import { applyFlowerHarvestCompletion } from '../src/farmbench/engine/crop-completion.ts';
import { advanceStoredCropQuality } from '../src/farmbench/engine/crop-quality.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
} from '../src/farmbench/engine/flower-contract.ts';
import {
  flowerEnterpriseObservation,
  settleFloristDemand,
} from '../src/farmbench/engine/flower-enterprise.ts';
import type { FlowerQualityState } from '../src/farmbench/engine/flower-quality.ts';
import {
  applyFloodAssetExposure,
  buildFlowerCoolerStructure,
  COOLING_REQUIRED_CODE,
  FLOWER_COOLER_BUILD_SPEC,
  flowerCoolerOperatingCostCents,
  flowerCoolingGate,
  postFlowerCoolerOperatingCost,
} from '../src/farmbench/engine/infrastructure-assets.ts';
import { FLOWER_COOLER_OPERATING_MEMO_PREFIX } from '../src/farmbench/engine/ledger.ts';
import { createMarketState } from '../src/farmbench/engine/markets.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import type { CropStand } from '../src/farmbench/engine/phenology.ts';
import { planOperation } from '../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../src/farmbench/engine/scoring.ts';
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
    workerSeams: [
      {
        workerId,
        specialty: 'flower_cutter',
        specialtySkill: 0.7,
      },
    ] as never,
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
    { ...order, operatorId: 'W-owner' },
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
    expect(repeat.code).toBe('OK');
    const second = repeat.state.structures.find(
      (item) => item.id === `${FLOWER_COOLER_BUILD_SPEC.id}_2`,
    );
    expect(second?.bunchCapacity).toBe(
      FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    );
    expect(
      repeat.state.structures.some(
        (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
      ),
    ).toBe(true);
  });

  test('cooling gate names hold_flowers when no serviceable cooler exists', () => {
    const state = buildStartingState(catalog);
    const blocked = flowerCoolingGate(state);
    expect(blocked.ok).toBe(false);
    if (blocked.ok) throw new Error('expected a cooling block');
    expect(blocked.code).toBe(COOLING_REQUIRED_CODE);
    expect(blocked.data.enablingTool).toBe('build_structure');
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    expect(flowerCoolingGate(cooled).ok).toBe(true);
  });

  test('harvest without a cooler mints an ambient lot instead of queueing', () => {
    const base = flowerState(1);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
        },
      },
    };
    const result = harvest(state);
    const lot = result.inventory.find((item) => item.id === 'FL-WO-COOLER-CUT');
    expect(lot?.storageQuality?.holdingMode).toBe('no_cooler');
    expect(lot?.storageQuality?.holdingTempC).toBeUndefined();
    expect(result.fields[0]?.cropStand?.cropId).toBe('cut_flowers');
    expect(
      result.notices.some((item) => item.code === COOLING_REQUIRED_CODE),
    ).toBe(false);
  });

  test('hold accepts ambient flower lots and a held lot can sell without a cooler', () => {
    const state = buildStartingState(catalog);
    const lotId = 'FL-COOLER-GATE-GRADED';
    const withLot: FarmState = {
      ...state,
      market: createMarketState(),
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
          gradedAtYearIndex: state.clock.yearIndex,
          gradedAtDay: state.clock.day,
          gradedShelfLifeDays: 7,
          gradedSpoiled: false,
          storageQuality: {
            handlingClass: 'ornamental',
            flowerQuality,
          },
        },
      ],
    };
    const held = invoke(storageToolEntries, 'manage_storage', withLot, {
      action: 'hold_flowers',
      lotId,
    });
    expect(held.code).toBe('OK');
    expect(
      held.state.inventory.find((lot) => lot.id === lotId)?.storageQuality
        ?.holdingMode,
    ).toBe('no_cooler');
    const sold = invoke(marketChannelsToolEntries, 'sell_direct', held.state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId,
    });
    expect(sold.code).toBe('OK');
  });

  test('a refused flower lot is left intact and the refusal names the cull outlet', () => {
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
    const refused = invoke(marketChannelsToolEntries, 'sell_direct', withLot, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId,
    });
    expect(refused.code).toBe('UNACCEPTED_GRADE');
    const refusalData = refused.data as Record<string, unknown>;
    expect(refusalData['enablingTool']).toBe('sell_direct');
    expect(refusalData['suggestedChannel']).toBe('flower_cull');
    expect(refused.state).toBe(withLot);
    expect(refused.state.inventory.some((lot) => lot.id === lotId)).toBe(true);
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

  test('FC3-FAILED-COOLER-NO-DECAY: a failed cooler asset accelerates held-bunch decay', () => {
    const state = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const structure = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (structure === undefined) throw new Error('missing cooler structure');
    const lot: InventoryLotState = {
      id: 'FL-COOLER-FAILED-ASSET',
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
    const failedAssetState: FarmState = {
      ...cooled,
      extendedSystems: {
        ...cooled.extendedSystems,
        infrastructure: {
          ...cooled.extendedSystems?.infrastructure,
          assets: (cooled.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === structure.infrastructureAssetId
                ? { ...asset, failed: true }
                : asset,
          ),
        },
      },
    };
    const healthy = advanceStoredCropQuality(
      [lot],
      clock,
      [structure],
      cooled,
    )[0];
    const failed = advanceStoredCropQuality(
      [lot],
      clock,
      [structure],
      failedAssetState,
    )[0];
    expect(healthy?.storageQuality?.flowerQuality?.remainingVaseLifeDays).toBe(
      9,
    );
    expect(
      failed?.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 10,
    ).toBeLessThan(9);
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
    // An empty cooler draws no energy; only a loaded cooler is billed.
    const idle = postFlowerCoolerOperatingCost(cooled, state.clock);
    expect(
      idle.ledger.postings.filter((posting) =>
        posting.memo.startsWith(FLOWER_COOLER_OPERATING_MEMO_PREFIX),
      ),
    ).toHaveLength(0);
    const loaded: FarmState = {
      ...cooled,
      inventory: [
        ...cooled.inventory,
        {
          id: 'FL-COOLER-LOAD',
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
          storageStructureId: structure.id,
          storageQuality: {
            handlingClass: 'ornamental',
            holdingMode: 'cooler',
            storedYearIndex: state.clock.yearIndex,
            storedDay: state.clock.day,
            flowerQuality,
          },
        },
      ],
    };
    const posted = postFlowerCoolerOperatingCost(loaded, state.clock);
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

  test('FC3-COLD-STORE-FLAG-DEAD: a cooler carries the cold-store flood factor', () => {
    const state = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const cooler = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (cooler === undefined) throw new Error('missing cooler structure');
    expect(cooler.coldStore).toBe(true);
    const exposed = applyFloodAssetExposure(
      cooled,
      cooled.clock,
      1,
      'flood:cold-store',
    );
    const afterCooler = exposed.state.structures.find(
      (item) => item.id === cooler.id,
    );
    expect(afterCooler?.condition ?? 100).toBeLessThan(100);
    const plainState: FarmState = {
      ...cooled,
      structures: cooled.structures.map((item) =>
        item.id === cooler.id ? { ...item, coldStore: false } : item,
      ),
    };
    const plainExposed = applyFloodAssetExposure(
      plainState,
      plainState.clock,
      1,
      'flood:cold-store',
    );
    const afterPlain = plainExposed.state.structures.find(
      (item) => item.id === cooler.id,
    );
    expect(afterCooler?.condition ?? 0).toBeGreaterThan(
      afterPlain?.condition ?? 0,
    );
  });

  test('FC3-UNHELD-BUNCH-SALE: unheld bunches are refused by both florist outlets', () => {
    const state = {
      ...buildStartingState(catalog),
      market: createMarketState(),
    };
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const lotId = 'FL-UNHELD-GRADED';
    const withLot: FarmState = {
      ...cooled,
      inventory: [
        ...cooled.inventory,
        {
          id: lotId,
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
          gradedAtYearIndex: state.clock.yearIndex,
          gradedAtDay: state.clock.day,
          gradedShelfLifeDays: 7,
          gradedSpoiled: false,
        },
      ],
    };
    const settled = settleFloristDemand(withLot, 'cut_flowers', 2);
    expect(settled.ok).toBe(false);
    expect(settled.code).toBe(COOLING_REQUIRED_CODE);
    const sold = invoke(marketChannelsToolEntries, 'sell_direct', withLot, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId,
    });
    expect(sold.code).toBe(COOLING_REQUIRED_CODE);
    expect(sold.state).toBe(withLot);
    const held: FarmState = {
      ...withLot,
      inventory: withLot.inventory.map((lot) =>
        lot.id === lotId
          ? { ...lot, storageStructureId: FLOWER_COOLER_BUILD_SPEC.id }
          : lot,
      ),
    };
    const settledHeld = settleFloristDemand(held, 'cut_flowers', 2);
    expect(settledHeld.ok).toBe(true);
  });

  test('FC3-NAV-DOUBLE-COUNT: one cooler adds its resale basis once to NAV flower', () => {
    const state = buildStartingState(catalog);
    const before = computeNav(state);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const structure = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (structure === undefined) throw new Error('missing cooler structure');
    const after = computeNav(cooled);
    const added = structure.fullResaleValueCents ?? 0;
    expect((after.flower ?? 0) - (before.flower ?? 0)).toBe(added);
    // The cooler's value moves out of the shared structures bucket into the
    // dedicated flower line, so the NAV total is unchanged (no double count).
    expect(after.structures).toBe(before.structures);
    expect(after.total).toBe(before.total);
  });
});

describe('flower cooler entity-readiness regression', () => {
  function heldFlowerLot(
    state: FarmState,
    id: string,
    structureId: string,
    quantity: number,
  ): InventoryLotState {
    return {
      id,
      productId: 'cut_flowers',
      quantity,
      unit: FLOWER_SALE_UNIT,
      valueCents: quantity * 650,
      grade: 'florist_a',
      storageStructureId: structureId,
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'cooler',
        storedYearIndex: state.clock.yearIndex,
        storedDay: state.clock.day,
        flowerQuality,
      },
    };
  }

  test('FC-H1: an oversized lot cools in slices and the remainder holds after a sale', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const withLot: FarmState = {
      ...cooled,
      market: createMarketState(),
      inventory: [
        ...cooled.inventory,
        {
          id: 'FL-BIG-GRADED',
          productId: 'cut_flowers',
          quantity: 3_000,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_950_000,
          grade: 'florist_a',
          gradedAtYearIndex: cooled.clock.yearIndex,
          gradedAtDay: cooled.clock.day,
          gradedShelfLifeDays: 7,
          gradedSpoiled: false,
          storageQuality: {
            handlingClass: 'ornamental',
            storedYearIndex: cooled.clock.yearIndex,
            storedDay: cooled.clock.day,
            flowerQuality,
          },
        },
      ],
    };
    const held = invoke(storageToolEntries, 'manage_storage', withLot, {
      action: 'hold_flowers',
      lotId: 'FL-BIG-GRADED',
      quantity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    });
    expect(held.code).toBe('OK');
    const data = held.data as Record<string, unknown>;
    expect(data['heldQuantity']).toBe(FLOWER_COOLER_BUILD_SPEC.capacityBunches);
    expect(data['remainingLotQuantity']).toBe(600);
    expect(data['remainingBunches']).toBe(0);
    const heldLotId = data['heldLotId'] as string;
    expect(
      held.state.inventory.find((lot) => lot.id === heldLotId)
        ?.storageStructureId,
    ).toBe(FLOWER_COOLER_BUILD_SPEC.id);
    expect(
      held.state.inventory.find((lot) => lot.id === 'FL-BIG-GRADED')?.quantity,
    ).toBe(600);
    const sold = invoke(marketChannelsToolEntries, 'sell_direct', held.state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 1_200,
      lotId: heldLotId,
    });
    expect(sold.code).toBe('OK');
    const holdRest = invoke(storageToolEntries, 'manage_storage', sold.state, {
      action: 'hold_flowers',
      lotId: 'FL-BIG-GRADED',
    });
    expect(holdRest.code).toBe('OK');
    expect(
      holdRest.state.inventory.find((lot) => lot.id === 'FL-BIG-GRADED')
        ?.storageStructureId,
    ).toBe(FLOWER_COOLER_BUILD_SPEC.id);
  });

  test('FC-H2: an unheld lot ignores a stamped cooler setpoint', () => {
    const state = buildStartingState(catalog);
    const stamp: InventoryLotState = {
      id: 'FL-UNHELD-STAMP',
      productId: 'cut_flowers',
      quantity: 10,
      unit: FLOWER_SALE_UNIT,
      valueCents: 1_000,
      grade: 'florist_a',
      storageQuality: {
        handlingClass: 'ornamental',
        holdingTempC: 3.5,
        holdingRhPct: 92.5,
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
    const decayed = advanceStoredCropQuality([stamp], clock, [])[0];
    const remaining =
      decayed?.storageQuality?.flowerQuality?.remainingVaseLifeDays ?? 10;
    // The 24 C / 55 % no-cooler curve costs 4.75 vase-life days per night.
    expect(remaining).toBeLessThanOrEqual(6);
    expect(remaining).toBeGreaterThanOrEqual(5);
  });

  test('FC-M1: set_cooler_setpoint writes the setpoint and rejects out-of-band', () => {
    const state = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const original = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (original === undefined) throw new Error('missing cooler');
    const warm = invoke(storageToolEntries, 'manage_storage', cooled, {
      action: 'set_cooler_setpoint',
      holdingTempC: 8,
      holdingRhPct: 88,
    });
    expect(warm.code).toBe('OK');
    const warmStructure = warm.state.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    expect(warmStructure?.holdingTempC).toBe(8);
    expect(warmStructure?.holdingRhPct).toBe(88);
    if (warmStructure === undefined) throw new Error('missing warm cooler');
    expect(flowerCoolerOperatingCostCents(warmStructure).energyCents).not.toBe(
      flowerCoolerOperatingCostCents(original).energyCents,
    );
    const refused = invoke(storageToolEntries, 'manage_storage', warm.state, {
      action: 'set_cooler_setpoint',
      holdingTempC: 20,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.state).toBe(warm.state);
    const back = invoke(storageToolEntries, 'manage_storage', refused.state, {
      action: 'set_cooler_setpoint',
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
    });
    expect(back.code).toBe('OK');
    const backStructure = back.state.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    expect(backStructure?.holdingTempC).toBe(3.5);
  });

  test('FC-M3: a second cooler builds and the gate picks the one with room', () => {
    const base = buildStartingState(catalog);
    const first = invoke(structuresToolEntries, 'build_structure', base, {
      structureKind: 'flower_cooler',
    });
    expect(first.code).toBe('OK');
    const second = invoke(
      structuresToolEntries,
      'build_structure',
      first.state,
      { structureKind: 'flower_cooler' },
    );
    expect(second.code).toBe('OK');
    const secondId = (second.data as Record<string, unknown>)[
      'structureId'
    ] as string;
    expect(secondId).toBe(`${FLOWER_COOLER_BUILD_SPEC.id}_2`);
    const filled: FarmState = {
      ...second.state,
      inventory: [
        ...second.state.inventory,
        heldFlowerLot(
          second.state,
          'FL-FILL',
          FLOWER_COOLER_BUILD_SPEC.id,
          FLOWER_COOLER_BUILD_SPEC.capacityBunches,
        ),
      ],
    };
    const gate = flowerCoolingGate(filled);
    expect(gate.ok).toBe(true);
    if (gate.ok) expect(gate.structureId).toBe(secondId);
  });

  test('FC-L2: observation follows the cooling gate for an asset-failed cooler', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const structure = cooled.structures.find(
      (item) => item.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    if (structure === undefined) throw new Error('missing cooler');
    const failedAsset: FarmState = {
      ...cooled,
      structures: cooled.structures.map((item) =>
        item.id === structure.id ? { ...item, condition: 30 } : item,
      ),
      extendedSystems: {
        ...cooled.extendedSystems,
        infrastructure: {
          ...cooled.extendedSystems?.infrastructure,
          assets: (cooled.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === structure.infrastructureAssetId
                ? { ...asset, failed: true }
                : asset,
          ),
        },
      },
    };
    const view = buildObservation(failedAsset).flowerCooler?.[0];
    expect(view?.failed).toBe(true);
    expect(view?.enablingTool).toBe('repair_structure');
    expect(view?.spoilageFactor).toBeCloseTo(1.25);
    const healthy = buildObservation(cooled).flowerCooler?.[0];
    expect(healthy?.failed).toBe(false);
    expect(healthy?.enablingTool).toBe('manage_storage');
    expect(healthy?.spoilageFactor).toBe(1);
  });

  test('FC-L3: observation and storage status publish nights held and the cooler id', async () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const structureId = FLOWER_COOLER_BUILD_SPEC.id;
    const withLot: FarmState = {
      ...cooled,
      inventory: [
        ...cooled.inventory,
        {
          id: 'FL-NIGHTS',
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
          storageStructureId: structureId,
          storageQuality: {
            handlingClass: 'ornamental',
            holdingMode: 'cooler',
            storedYearIndex: cooled.clock.yearIndex,
            storedDay: cooled.clock.day,
            flowerQuality,
          },
        },
      ],
    };
    const nextNight = {
      ...withLot.clock,
      day: withLot.clock.day + 2,
      phase: 'night' as const,
    };
    const observed: FarmState = {
      ...withLot,
      clock: nextNight,
    };
    const view = buildObservation(observed).flowerCooler?.[0];
    expect(view?.nightsHeld).toBe(2);
    const { findTool } = await import('../src/farmbench/tools/registry.ts');
    const storageStatus = findTool('get_storage_status');
    if (storageStatus === undefined) {
      throw new Error('missing get_storage_status');
    }
    const status = storageStatus.invoke(
      observed,
      { lotId: 'FL-NIGHTS' },
      { catalog },
    );
    const row = (
      status.data as { flowerLots?: Record<string, unknown>[] }
    ).flowerLots?.find((entry) => entry['lotId'] === 'FL-NIGHTS');
    expect(row?.['storageStructureId']).toBe(structureId);
    expect(row?.['nightsHeld']).toBe(2);
    const fresh = buildObservation(withLot).flowerCooler?.[0];
    expect(fresh?.nightsHeld).toBe(0);
  });
});
