/** Cut work orders: bind, complete, and post cut labour exactly once. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyFlowerHarvestCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../../src/farmbench/engine/flower-contract.ts';
import { flowerEnterpriseObservation } from '../../../src/farmbench/engine/flower-enterprise.ts';
import { buildFlowerCoolerStructure } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

// @lat: [[unit-engine#Engine unit tests#enh-flower-cut-settlement]]
const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);
const workerId = 'W-CUT';
const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);

function flowerCrop(): (typeof catalog.crops.crops)[number] {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

function flowerStand(options: { readonly day: number }) {
  const crop = flowerCrop();
  return {
    ...createCropStand({
      cropId: 'cut_flowers',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 6_000,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 650,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 4,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'flowering' as const,
    gddAccrued: 650,
    biologicalYieldPerAcre: 6_000,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
      windows: (crop.cutting?.windows ?? []) as readonly FlowerCutWindow[],
      yearIndex: 0,
      day: options.day,
    }),
  };
}

const WORKER = {
  id: workerId,
  role: 'flower_cutter',
  skill: 0.7,
  hourlyWageCents: 2_000,
  shiftHours: 12,
  fatigue: 0,
  payAccruedCents: 0,
  employed: true,
  certifications: ['equipment_training'],
};

function crewed(state: FarmState): FarmState {
  const crew = [
    { ...WORKER, id: workerId },
    ...Array.from({ length: 3 }, (_, index) => ({
      ...WORKER,
      id: `${workerId}-${index + 2}`,
    })),
  ];
  return {
    ...state,
    labour: { workers: crew, wagesPayableCents: 0 },
    workerSeams: crew.map((worker) => ({
      workerId: worker.id,
      specialty: 'flower_cutter',
      specialtySkill: 0.7,
      spendLimitCents: 10_000_000,
    })) as never,
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
      },
    },
  };
}

function schedulerState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const { zones: _zones, ...unzoned } = field;
  const state = crewed({
    ...base,
    clock: cutClock,
    fields: [
      {
        ...unzoned,
        acres: 1,
        cropStand: flowerStand({ day: cutDay }),
        residueKgHa: 0,
      },
    ],
    machinery: {
      ...base.machinery,
      machines: [
        ...base.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150'
            ? { ...machine, attachmentId: 'flower_cutter' }
            : machine,
        ),
        {
          ...base.machinery.machines[0]!,
          machineId: 'flower_cutter',
          equipmentId: 'flower_cutter',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          resaleValueCents: 450_000,
          fullConditionValueCents: 450_000,
          attachmentId: 'flower_cutter',
        },
      ],
    },
  });
  return buildFlowerCoolerStructure(state, { clock: state.clock });
}

function cutOrder(state: FarmState, id: string) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return createWorkOrder({
    id,
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    plan: planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 12, speedKmh: 10, baseEfficiency: 0.95 },
    ),
    createdTick: state.clock.ticks,
    effectData: {
      kind: 'harvest_crop',
      cropId: 'cut_flowers',
      headerId: 'flower_cutter',
    },
  });
}

function labourLedgerLines(state: FarmState) {
  return state.ledger.postings.filter((posting) =>
    posting.memo.startsWith('Flower cut labour ('),
  );
}

function flowerCutRecords(state: FarmState) {
  return state.extendedSystems?.flowerCutLabour?.postings ?? [];
}

describe('cut work order end-to-end', () => {
  test('binds, completes and posts its labour cost exactly once', () => {
    const state = schedulerState();
    const queued = queueWorkOrder(
      { ...cutOrder(state, 'WO-CUT-E2E'), operatorId: workerId },
      'test queue',
    );
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
      crops: catalog.crops,
      equipment: catalog.equipment,
      grainHandling: catalog.grainHandling,
    });
    let current: FarmState = {
      ...state,
      workOrders: [...state.workOrders, queued],
    };
    let bound = false;
    for (let index = 0; index < 12; index += 1) {
      current = runTick(current, [scheduler], undefined, undefined, {
        allowPartialSystems: true,
      });
      const order = current.workOrders.find(
        (entry) => entry.id === 'WO-CUT-E2E',
      );
      if (
        order?.status === 'active' &&
        order.machineId !== null &&
        order.operatorId !== null
      ) {
        bound = true;
      }
      if (order?.status === 'complete') break;
    }
    const order = current.workOrders.find((entry) => entry.id === 'WO-CUT-E2E');
    expect(bound).toBe(true);
    expect(order?.status).toBe('complete');
    expect(
      current.inventory.filter((lot) => lot.productId === 'cut_flowers'),
    ).toHaveLength(1);
    // Exactly one labour record for the cut, whichever settlement channel the
    // engine authority chose: a worker wage record or one ledger line, never
    // both.
    expect(
      flowerCutRecords(current).length + labourLedgerLines(current).length,
    ).toBe(1);
    const posted = labourLedgerLines(current)[0];
    const labourDebit =
      posted?.entries
        .filter(
          (entry) => entry.accountId === 'labor' && entry.direction === 'debit',
        )
        .reduce((total, entry) => total + entry.amountCents, 0) ?? 0;
    const bookedCents =
      flowerCutRecords(current).reduce(
        (total, record) => total + record.payCents,
        0,
      ) + labourDebit;
    const budget = flowerEnterpriseObservation(current).byCrop.find(
      (row) => row.cropId === 'cut_flowers',
    );
    expect(bookedCents).toBeGreaterThan(0);
    expect(budget?.labourCents).toBe(bookedCents);
    // A further scheduler tick cannot settle the completed order again.
    const after = runTick(current, [scheduler], undefined, undefined, {
      allowPartialSystems: true,
    });
    expect(flowerCutRecords(after)).toHaveLength(1);
    expect(labourLedgerLines(after)).toHaveLength(0);
  });

  test('a worker cut books one labour record and no duplicate ledger line', () => {
    const state = schedulerState();
    const order = { ...cutOrder(state, 'WO-CUT-WORKER'), operatorId: workerId };
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const first = applyFlowerHarvestCompletion(
      state,
      order,
      field,
      0,
      flowerCrop(),
      state.clock,
    );
    expect(flowerCutRecords(first)).toHaveLength(1);
    expect(labourLedgerLines(first)).toHaveLength(0);
    expect(
      first.workerSeams?.find((seam) => seam.workerId === workerId)
        ?.hoursWorkedToday,
    ).toBeGreaterThan(0);
    // Replaying the same completion from the same input state is stable: the
    // crop-year-cut key dedupes instead of posting twice.
    const replay = applyFlowerHarvestCompletion(
      state,
      order,
      field,
      0,
      flowerCrop(),
      state.clock,
    );
    expect(flowerCutRecords(replay)).toHaveLength(1);
    expect(labourLedgerLines(replay)).toHaveLength(0);
    expect(flowerCutRecords(replay)[0]?.key).toBe(
      flowerCutRecords(first)[0]?.key,
    );
  });
});

describe('zoned cut settlement', () => {
  function zonedState(): FarmState {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const stand = flowerStand({ day: 160 });
    const state = crewed({
      ...base,
      clock: { ...clockAtTick((160 - 1) * PHASES_PER_DAY) },
      fields: [
        {
          ...field,
          acres: 1,
          zones: [
            {
              id: 'Z-01',
              acres: 0.5,
              standStatus: 'active' as const,
              cropStand: stand,
            },
            {
              id: 'Z-02',
              acres: 0.5,
              standStatus: 'active' as const,
              cropStand: stand,
            },
          ],
          zoneSoils: {},
          zoneHistories: {},
          fieldHistory: [],
        },
      ],
    });
    return buildFlowerCoolerStructure(state, { clock: state.clock });
  }

  function zonedOrder(state: FarmState) {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      id: 'WO-ZONE-CUT',
      operation: 'harvest',
      fieldId: field.id,
      acres: 1,
      zones: [
        { id: 'Z-01', acres: 0.5 },
        { id: 'Z-02', acres: 0.5 },
      ],
      machineId: null,
      operatorId: workerId,
      status: 'complete',
      effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
    } as unknown as Parameters<typeof applyZoneDECommit>[1];
  }

  test('each zone books its own cut labour once', () => {
    const state = zonedState();
    const order = zonedOrder(state);
    let current = state;
    for (const zoneId of ['Z-01', 'Z-02']) {
      current = applyZoneDECommit(
        current,
        order,
        zoneId,
        current.clock,
        catalog.crops,
      );
    }
    const records = flowerCutRecords(current);
    expect(records).toHaveLength(2);
    expect(new Set(records.map((record) => record.key)).size).toBe(2);
    expect(labourLedgerLines(current)).toHaveLength(0);
    // Re-running the same zone commits is idempotent: the stands are cut and
    // no second labour record appears.
    for (const zoneId of ['Z-01', 'Z-02']) {
      current = applyZoneDECommit(
        current,
        order,
        zoneId,
        current.clock,
        catalog.crops,
      );
    }
    expect(flowerCutRecords(current)).toHaveLength(2);
  });

  test('without a crew each zone books an owner cut posting with hours', () => {
    const state = zonedState();
    const { labour: _labour, ...withoutCrew } = state;
    const order = { ...zonedOrder(state), operatorId: null };
    let current: FarmState = withoutCrew;
    for (const zoneId of ['Z-01', 'Z-02']) {
      current = applyZoneDECommit(
        current,
        order,
        zoneId,
        current.clock,
        catalog.crops,
      );
    }
    const postings = flowerCutRecords(current);
    expect(postings).toHaveLength(2);
    expect(postings.every((posting) => posting.workerId === 'W-owner')).toBe(
      true,
    );
    expect(
      postings.reduce((total, posting) => total + posting.hours, 0),
    ).toBeGreaterThan(0);
    // Owner labour is unpriced in the current accounting, so the settler
    // books hours but no cash wage line.
    expect(labourLedgerLines(current)).toHaveLength(0);
    const budget = flowerEnterpriseObservation(current).byCrop.find(
      (row) => row.cropId === 'cut_flowers',
    );
    expect(budget?.labourCents).toBe(0);
  });
});
