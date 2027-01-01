/** Regression coverage for the minimum-input flower farmer v6 findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runDayFromCalendarDate } from '../../src/farmbench/core/calendar.ts';
import {
  applyCropWorkOrderCompletion,
  applyFlowerHarvestCompletion,
} from '../../src/farmbench/engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../src/farmbench/engine/crop-operations.ts';
import { advanceStoredCropQuality } from '../../src/farmbench/engine/crop-quality.ts';
import { harvestZone } from '../../src/farmbench/engine/crop-zones.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
} from '../../src/farmbench/engine/flower-contract.ts';
import { flowerDecayProfile } from '../../src/farmbench/engine/flower-quality.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
  flowerHoldingTier,
  flowerLotCoolingGate,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { createMarketState } from '../../src/farmbench/engine/markets.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import {
  buildPostharvestLine,
  flowerGradingMarginPerBunch,
  processHarvestLot,
} from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../src/farmbench/engine/state/types.ts';
import { cropAnimalExpansionToolEntries } from '../../src/farmbench/tools/registry/crop-animal-expansion.ts';
import { fieldWorkToolEntries } from '../../src/farmbench/tools/registry/field-work.ts';
import { marketChannelsToolEntries } from '../../src/farmbench/tools/registry/market-channels.ts';
import { specialtyMarketToolEntries } from '../../src/farmbench/tools/registry/markets-specialty.ts';
import { observabilityToolEntries } from '../../src/farmbench/tools/registry/observability.ts';
import { schedulerToolEntries } from '../../src/farmbench/tools/registry/scheduler.ts';
import { storageToolEntries } from '../../src/farmbench/tools/registry/storage.ts';
import type { OrderedToolDefinition } from '../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);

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
    floweringHotDays: 0,
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 650,
      harvestCostCentsPerUnit: 50,
      expectedCutsPerYear: 4,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: flowerCrop().cutting?.expected_cuts_per_year ?? 4,
      windows: flowerCrop().cutting?.windows ?? [],
      yearIndex: state.clock.yearIndex,
      day: cutDay,
    }),
  };
}

function withFlowerStand(state: FarmState, acres = 1): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day: cutDay,
      ticks: (state.clock.yearIndex * 365 + cutDay - 1) * 4,
    },
    fields: state.fields.map((item, index) => {
      if (index !== 0) return item;
      const { zones: _zones, ...fieldRest } = item;
      void _zones;
      return {
        ...fieldRest,
        acres,
        cropStand: flowerStand(state),
        residueKgHa: 0,
      };
    }),
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'cut_gloves', quantity: 4 }],
      },
    },
  };
}

function harvestOwner(
  state: FarmState,
  orderId = 'WO-MIN-CUT',
): { readonly state: FarmState; readonly orderId: string } {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const order = createWorkOrder({
    id: orderId,
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    plan: planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 4, speedKmh: 4, baseEfficiency: 0.8 },
    ),
    createdTick: state.clock.ticks,
    operatorId: 'W-owner',
    effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
  });
  const queued: FarmState = {
    ...state,
    workOrders: [
      ...state.workOrders,
      { ...order, configuredAttachmentId: 'hand', operatorId: 'W-owner' },
    ],
  };
  return {
    state: applyFlowerHarvestCompletion(
      queued,
      { ...order, operatorId: 'W-owner' },
      field,
      0,
      flowerCrop(),
      state.clock,
    ),
    orderId,
  };
}

const flowerQuality = {
  grade: 'florist_a' as const,
  turgorPct: 90,
  stemLengthCm: 55,
  bloomCount: 5,
  damagePct: 0,
  initialVaseLifeDays: 10,
  remainingVaseLifeDays: 10,
};

function withFlowerLot(
  state: FarmState,
  quantity = 10,
  lotId = 'FL-MIN',
  patch: Partial<InventoryLotState> = {},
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
        valueCents: quantity * 650,
        grade: 'florist_a',
        storageQuality: {
          handlingClass: 'ornamental',
          flowerQuality,
        },
        ...patch,
      },
    ],
  };
}

describe('MF-01/02/05/09/11 no-cooler flower holding and readout', () => {
  test('no-cooler harvest mints an ambient lot and stores no cooler setpoints', () => {
    const state = withFlowerStand(buildStartingState(catalog));
    const harvested = harvestOwner(state).state;
    const lot = harvested.inventory.find((item) => item.id === 'FL-WO-MIN-CUT');
    expect(lot).toBeDefined();
    expect(lot?.storageQuality?.holdingMode).toBe('no_cooler');
    expect(lot?.storageQuality?.holdingTempC).toBeUndefined();
    expect(lot?.storageQuality?.holdingRhPct).toBeUndefined();
    expect(lot?.storageStructureId).toBeUndefined();
    expect(flowerHoldingTier(state).mode).toBe('no_cooler');
    expect(flowerLotCoolingGate(harvested, lot ?? {}).ok).toBe(true);
  });

  test('whole-field and zoned no-cooler lots stamp the same ambient mode', () => {
    const state = withFlowerStand(buildStartingState(catalog));
    const whole = harvestOwner(state).state.inventory.find(
      (item) => item.id === 'FL-WO-MIN-CUT',
    );
    const zoneHarvest = harvestZone(
      [
        {
          id: 'Z-1',
          acres: 1,
          standStatus: 'active',
          cropStand: flowerStand(state),
        },
      ],
      {
        fieldId: 'F-001',
        zoneId: 'Z-1',
        day: cutDay,
        yearIndex: state.clock.yearIndex,
        referencePriceCentsPerUnit: 650,
        flowerGrade: 'florist_a',
        flowerQuality,
        holdingMode: 'no_cooler',
      },
    );
    expect(whole?.storageQuality?.holdingMode).toBe('no_cooler');
    expect(zoneHarvest.lot.storageQuality?.holdingMode).toBe('no_cooler');
    expect(zoneHarvest.lot.storageQuality?.holdingTempC).toBeUndefined();
    expect(whole?.storageQuality?.holdingTempC).toBeUndefined();
  });

  test('hold_flowers accepts ambient holding and persists holdingMode', () => {
    const state = withFlowerLot(buildStartingState(catalog));
    const held = invoke(storageToolEntries, 'manage_storage', state, {
      action: 'hold_flowers',
      lotId: 'FL-MIN',
    });
    expect(held.code).toBe('OK');
    const heldLot = held.state.inventory.find((lot) => lot.id === 'FL-MIN');
    expect(heldLot?.storageQuality?.holdingMode).toBe('no_cooler');
    expect(heldLot?.storageStructureId).toBeUndefined();
    expect((held.data as Record<string, unknown>)['holdingSource']).toBe(
      'ambient',
    );
    expect((held.data as Record<string, unknown>)['holdingMode']).toBe(
      'no_cooler',
    );
  });

  test('no-cooler lot sells through sell_direct while an unheld cooler-era lot is refused', () => {
    const base = {
      ...buildStartingState(catalog),
      market: createMarketState(),
    };
    const ambient = withFlowerLot(
      buildStartingState(catalog),
      10,
      'FL-AMBIENT',
      {
        storageQuality: {
          handlingClass: 'ornamental',
          holdingMode: 'no_cooler',
          flowerQuality,
        },
      },
    );
    const sold = invoke(
      marketChannelsToolEntries,
      'sell_direct',
      {
        ...ambient,
        market: createMarketState(),
      },
      {
        channel: 'florist_direct',
        crop: 'cut_flowers',
        quantity: 2,
        lotId: 'FL-AMBIENT',
      },
    );
    expect(sold.code).toBe('OK');

    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const unheld = withFlowerLot(cooled, 10, 'FL-UNHELD');
    const refused = invoke(marketChannelsToolEntries, 'sell_direct', unheld, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: 2,
      lotId: 'FL-UNHELD',
    });
    expect(refused.code).toBe('COOLING_REQUIRED');

    const failedCooler = {
      ...unheld,
      structures: unheld.structures.map((structure) =>
        structure.id === FLOWER_COOLER_BUILD_SPEC.id
          ? { ...structure, condition: 0 }
          : structure,
      ),
      inventory: unheld.inventory.map((lot) =>
        lot.id === 'FL-UNHELD'
          ? {
              ...lot,
              storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
              storageQuality: {
                ...lot.storageQuality,
                holdingMode: 'cooler' as const,
              },
            }
          : lot,
      ),
    };
    const failedSale = invoke(
      marketChannelsToolEntries,
      'sell_direct',
      failedCooler,
      {
        channel: 'florist_direct',
        crop: 'cut_flowers',
        quantity: 2,
        lotId: 'FL-UNHELD',
      },
    );
    expect(['COOLING_REQUIRED', 'UNACCEPTED_GRADE']).toContain(failedSale.code);
  });

  test('settle_specialty_contract uses the lot-level cooler gate', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const unheld = withFlowerLot(cooled, 10, 'FL-SPEC-UNHELD');
    const withContract: FarmState = {
      ...unheld,
      extendedSystems: {
        ...unheld.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-FLORIST',
              programmeId: 'florist_recurring',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: 'morning',
              priceBasis: null,
              deliveryDay: base.clock.day,
              deliveryYearIndex: 0,
              tolerancePct: 0.02,
              premiumCentsPerBu: 18,
              documents: [
                'grade_certificate',
                'variety_record',
                'delivery_slot',
                'cool_holding_log',
              ],
              settledLotIds: [],
              unit: FLOWER_SALE_UNIT,
              committedQuantity: 10,
              deliveredQuantity: 0,
              recurring: true,
            } as never,
          ],
        },
      },
    };
    const refused = invoke(
      specialtyMarketToolEntries,
      'settle_specialty_contract',
      withContract,
      {
        lotId: 'FL-SPEC-UNHELD',
        contractId: 'SPEC-FLORIST',
        quantity: 5,
      },
    );
    expect(refused.code).toBe('COOLING_REQUIRED');
  });

  test('holding a cooler lot switches its decay to cold chain', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const withLot = withFlowerLot(cooled, 10, 'FL-COOL');
    const held = invoke(storageToolEntries, 'manage_storage', withLot, {
      action: 'hold_flowers',
      lotId: 'FL-COOL',
    });
    expect(held.code).toBe('OK');
    const heldLot = held.state.inventory.find((lot) => lot.id === 'FL-COOL');
    expect(heldLot?.storageQuality?.holdingMode).toBe('cooler');
    expect(heldLot?.storageQuality?.holdingTempC).toBe(
      FLOWER_COOLER_BUILD_SPEC.holdingTempC,
    );
    expect(
      flowerDecayProfile({
        quality: flowerQuality,
        days: 1,
        holdingMode: heldLot?.storageQuality?.holdingMode,
      }).mode,
    ).toBe('cooler');
  });

  test('get_storage_status publishes structure, cooler gate and graded shelf life', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const withLot = withFlowerLot(cooled, 10, 'FL-READOUT', {
      storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'cooler',
        holdingTempC: FLOWER_COOLER_BUILD_SPEC.holdingTempC,
        holdingRhPct: FLOWER_COOLER_BUILD_SPEC.holdingRhPct,
        flowerQuality,
      },
    });
    const status = invoke(
      observabilityToolEntries,
      'get_storage_status',
      withLot,
      { lotId: 'FL-READOUT' },
    );
    expect(status.code).toBe('OK');
    const flowerRows =
      (status.data as { flowerLots?: Record<string, unknown>[] }).flowerLots ??
      [];
    const row = flowerRows.find((entry) => entry['lotId'] === 'FL-READOUT');
    expect(row?.['structureId']).toBe(FLOWER_COOLER_BUILD_SPEC.id);
    expect((row?.['coolerGate'] as Record<string, unknown>)?.['ok']).toBe(true);
    expect(row?.['enablingTool']).toBe('sell_direct');
  });
});

describe('MF-04 owner hand cutting', () => {
  test('owner-operated flower harvest activates without custom crew or machine', () => {
    const state = withFlowerStand(buildStartingState(catalog));
    const result = invoke(fieldWorkToolEntries, 'harvest_field', state, {
      fieldId: 'F-001',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('OK');
    const order = result.state.workOrders.at(-1);
    expect(order?.configuredAttachmentId).toBe('hand');
    expect(order?.machineId).toBeNull();
    expect(order?.operatorId).toBe('W-owner');
  });

  test('owner hand cut completes through the scheduler and mints bunch inventory', () => {
    const state = withFlowerStand(buildStartingState(catalog));
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const prepared = {
      ...state,
      workOrders: [
        ...state.workOrders,
        {
          ...createWorkOrder({
            id: 'WO-HAND-CUT',
            operation: 'harvest',
            fieldId: 'F-001',
            acres: 1,
            plan: planOperation(
              {
                acres: 1,
                widthM: field.widthM,
                lengthM: field.lengthM,
              },
              { implementWidthM: 4, speedKmh: 4, baseEfficiency: 0.8 },
            ),
            createdTick: state.clock.ticks,
            operatorId: 'W-owner',
            effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
          }),
          status: 'active' as const,
          configuredAttachmentId: 'hand',
          operatorId: 'W-owner',
        },
      ],
    };
    const result = runScheduler(
      prepared,
      20,
      prepared.clock,
      { crew: 1, machines: 0, trucks: 0 },
      catalog.crops,
      'seed-1',
      catalog.equipment,
    );
    const completed = result.state.workOrders.find(
      (order) => order.id === 'WO-HAND-CUT',
    );
    expect(completed?.status).toBe('complete');
    if (completed === undefined) throw new Error('hand cut did not complete');
    const settled = applyCropWorkOrderCompletion(
      result.state,
      completed,
      catalog.crops,
      result.state.clock,
      catalog.grainHandling,
      'seed-1',
    );
    expect(settled.inventory.some((lot) => lot.id === 'FL-WO-HAND-CUT')).toBe(
      true,
    );
  });
});

describe('MF-03 hand weeding', () => {
  test('hand weed order activates without a machine and completes through the scheduler', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, weedSeedbank: 0.2 } : field,
      ),
      workOrders: [],
    };
    const proposed = invoke(schedulerToolEntries, 'start_work_order', state, {
      operation: 'weed',
      fieldId: 'F-001',
      acres: 1,
      tool: 'hand',
    });
    expect(proposed.code).toBe('OK');
    const proposedOrder = proposed.state.workOrders.at(-1);
    expect(proposedOrder?.configuredAttachmentId).toBe('hand');
    expect(proposedOrder?.areaRateAcH).toBe(0.5);

    const activated = invoke(
      schedulerToolEntries,
      'activate_work_order',
      proposed.state,
      { workOrderId: proposedOrder?.id, operatorId: 'W-owner' },
    );
    expect(activated.code).toBe('OK');
    const active = activated.state.workOrders.at(-1);
    expect(active?.status).toBe('active');
    expect(active?.machineId).toBeNull();

    const result = runScheduler(
      activated.state,
      5,
      activated.state.clock,
      { crew: 2, machines: 0, trucks: 0 },
      catalog.crops,
      'seed-1',
      catalog.equipment,
    );
    const complete = result.state.workOrders.find(
      (order) => order.id === proposedOrder?.id,
    );
    expect(complete?.status).toBe('complete');
    if (complete === undefined) throw new Error('hand weed did not complete');
    const settled = applyFieldOperationCompletion(
      result.state,
      complete,
      result.state.clock,
      'seed-1',
    );
    expect(settled.fields[0]?.weedSeedbank ?? 1).toBeLessThan(0.2);
  });

  test('hand weeding refuses an exhausted owner with OPERATOR_EXHAUSTED', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          ...(base.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 0,
            consecutiveWorkDays: 0,
          }),
          fatigue: 95,
        },
      },
      workOrders: [],
    };
    const proposed = invoke(schedulerToolEntries, 'start_work_order', state, {
      operation: 'weed',
      fieldId: 'F-001',
      acres: 1,
      tool: 'hand',
    });
    const activated = invoke(
      schedulerToolEntries,
      'activate_work_order',
      proposed.state,
      {
        workOrderId: proposed.state.workOrders.at(-1)?.id,
        operatorId: 'W-owner',
      },
    );
    expect(activated.code).toBe('OPERATOR_EXHAUSTED');
  });
});

describe('MF-06/08/12 lean grading and expiry', () => {
  test('grading margin is positive at the published reference bunch price', () => {
    const margin = flowerGradingMarginPerBunch(650);
    expect(margin.costCentsPerBunch).toBeLessThan(margin.premiumCentsPerBunch);
    expect(margin.netCentsPerBunch).toBeGreaterThan(0);
  });

  test('an unknown line id is still refused with UNKNOWN_ID', () => {
    const state = withFlowerLot(buildStartingState(catalog), 4, 'FL-NO-LINE');
    const result = processHarvestLot(
      state,
      'FL-NO-LINE',
      'missing-line',
      state.clock,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('UNKNOWN_ID');
  });

  test('get_postharvest_status publishes the grading margin', () => {
    const base = buildStartingState(catalog);
    const withLine = buildPostharvestLine(base, 'flower_grading', base.clock);
    if (!withLine.ok) throw new Error('line failed');
    const status = invoke(
      cropAnimalExpansionToolEntries,
      'get_postharvest_status',
      withLine.state,
      {},
    );
    const margin = (status.data as Record<string, unknown>)[
      'flowerGradingMargin'
    ] as Record<string, number> | undefined;
    expect(margin?.['netCentsPerBunch']).toBeGreaterThan(0);
  });

  test('no-line hand grading accepts a flower lot with no energy debit or premium', () => {
    const state = withFlowerLot(buildStartingState(catalog), 4, 'FL-HAND');
    const beforeCash = state.finance.cashCents;
    const result = invoke(
      cropAnimalExpansionToolEntries,
      'process_harvest_lot',
      state,
      { lotId: 'FL-HAND', bench: 'hand' },
    );
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['costCents']).toBe(0);
    expect((result.data as Record<string, unknown>)['premiumCents']).toBe(0);
    expect(result.state.finance.cashCents).toBe(beforeCash);
    const graded = result.state.inventory.find((lot) =>
      lot.id.startsWith('FL-HAND-GRADED'),
    );
    expect(graded?.gradedShelfLifeDays).toBeGreaterThan(0);
  });

  test('graded flower shelf life follows vase life and holding tier, with one expiry clock', () => {
    const base = buildStartingState(catalog);
    const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
    const cooledLine = buildPostharvestLine(
      cooled,
      'flower_grading',
      cooled.clock,
    );
    if (!cooledLine.ok) throw new Error('cooler line failed');
    const ambientLine = buildPostharvestLine(
      base,
      'flower_grading',
      base.clock,
    );
    if (!ambientLine.ok) throw new Error('ambient line failed');
    const coolerLot = withFlowerLot(cooledLine.state, 10, 'FL-COOL-GRADE', {
      storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'cooler',
        flowerQuality,
      },
    });
    const ambientLot = withFlowerLot(ambientLine.state, 10, 'FL-AMB-GRADE', {
      storageQuality: {
        handlingClass: 'ornamental',
        holdingMode: 'no_cooler',
        flowerQuality,
      },
    });
    const lineId = cooledLine.state.extendedSystems?.postharvest?.lines.find(
      (line) => line.kind === 'flower_grading',
    )?.id;
    if (lineId === undefined) throw new Error('missing flower line');
    const gradedCool = processHarvestLot(
      coolerLot,
      'FL-COOL-GRADE',
      lineId,
      coolerLot.clock,
    );
    if (!gradedCool.ok) {
      throw new Error(`cool grading failed: ${gradedCool.code}`);
    }
    const gradedAmbient = processHarvestLot(
      ambientLot,
      'FL-AMB-GRADE',
      ambientLine.state.extendedSystems?.postharvest?.lines.find(
        (line) => line.kind === 'flower_grading',
      )?.id ?? 'hand',
      ambientLot.clock,
    );
    if (!gradedAmbient.ok) {
      throw new Error(`ambient grading failed: ${gradedAmbient.code}`);
    }
    const coolLot = gradedCool.state.inventory.find((lot) =>
      lot.id.includes('-GRADED'),
    );
    const ambientLotGraded = gradedAmbient.state.inventory.find((lot) =>
      lot.id.includes('-GRADED'),
    );
    expect(coolLot?.gradedShelfLifeDays).toBeGreaterThanOrEqual(7);
    expect(ambientLotGraded?.gradedShelfLifeDays).toBeLessThan(
      coolLot?.gradedShelfLifeDays ?? 0,
    );
    if (coolLot === undefined) throw new Error('missing graded cool lot');
    const status = invoke(
      observabilityToolEntries,
      'get_storage_status',
      gradedCool.state,
      { lotId: coolLot.id },
    );
    const row = (
      status.data as { flowerLots?: Record<string, unknown>[] }
    ).flowerLots?.find((entry) => entry['lotId'] === coolLot.id);
    expect(row?.['gradedShelfLifeDays']).toBe(coolLot.gradedShelfLifeDays);
    expect(row?.['gradedDaysRemaining']).toBeGreaterThan(0);
    const nextNight = {
      ...gradedCool.state.clock,
      day: gradedCool.state.clock.day + 1,
      phase: 'night' as const,
      ticks: gradedCool.state.clock.ticks + 2,
    };
    const afterNight = advanceStoredCropQuality(
      [coolLot],
      nextNight,
      gradedCool.state.structures,
      gradedCool.state,
    )[0];
    expect(
      afterNight?.storageQuality?.flowerQuality?.remainingVaseLifeDays,
    ).toBe(coolLot.storageQuality?.flowerQuality?.remainingVaseLifeDays);
  });
});
