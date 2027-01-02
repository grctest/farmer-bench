/** Acceptance regressions for the forage-cutter findings (FC-02, FC-03, FC-05, FC-09, FC-10, FC-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_KINDS,
  mowerCutQualityLossPct,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  applyForageWorkOrderCompletion,
  FORAGE_STORAGE_CAPACITY_KG,
  forageFor,
  isForageCropId,
} from '../../../src/farmbench/engine/forage.ts';
import {
  FORAGE_EARLY_PREMIUM,
  foragePriceFactor,
} from '../../../src/farmbench/engine/harvest.ts';
import { auctionRealisedGrossCents } from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  harvestImplementCoversCrop,
  machineCapabilityVerdict,
} from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-forage-cutter]]
const catalog = await loadCatalogBundle();
const SEED = 'forage-cutter-fixes';
const catalogView = { machines: catalog.equipment.machines };
const context = { seed: SEED, catalog };
const CUTTER = 'forage_cutter';

/** Opening farm state. */
function base(): FarmState {
  return buildStartingState(catalog);
}

/** The catalog row of the forage cutter. */
function cutterEntry() {
  const found = catalog.equipment.machines.find((entry) => entry.id === CUTTER);
  if (found === undefined) throw new Error('missing forage_cutter catalog row');
  return found;
}

/** A delivered, fuelled cutter machine bound to a work order. */
function cutterMachine(state: FarmState): MachineState {
  const tractor = state.machinery.machines[0];
  if (tractor === undefined) throw new Error('missing opening machine');
  return {
    ...tractor,
    equipmentId: CUTTER,
    condition: 90,
    outOfService: false,
    fuelTankL: 100,
    winterDiesel: true,
    laidUp: false,
  };
}

/** The opening tractor with the forage cutter configured as its attachment. */
function tractorWithCutter(state: FarmState): MachineState {
  const tractor = state.machinery.machines[0];
  if (tractor === undefined) throw new Error('missing opening machine');
  return {
    ...tractor,
    attachmentId: CUTTER,
    condition: 90,
    outOfService: false,
    fuelTankL: 100,
    winterDiesel: true,
    laidUp: false,
  };
}

/** A work order cast from the minimal persisted fields the verdict reads. */
function order(
  operation: string,
  effectData: Record<string, unknown>,
  fieldId = '',
): WorkOrderState {
  return {
    id: `WO-${operation}`,
    operation,
    fieldId,
    acres: 10,
    status: 'proposed',
    effectData,
  } as unknown as WorkOrderState;
}

/** Invokes a registered tool with the loaded catalog fixture. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { state: FarmState; code: string; data: unknown } {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, context);
}

/** State with a single ready windrow for the cutter's first field. */
function withReadyWindrow(
  state: FarmState,
  input: {
    readonly cropId?: 'alfalfa' | 'cover_mix';
    readonly cutDay: number;
    readonly rainHits: number;
    readonly qualityPct?: number;
    readonly moisturePct?: number;
  },
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const clock = { ...state.clock, yearIndex: 0, day: 100 };
  return {
    ...state,
    clock,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [
          {
            fieldId: field.id,
            cropId: input.cropId ?? 'alfalfa',
            cutYearIndex: clock.yearIndex,
            cutDay: input.cutDay,
            moisturePct: input.moisturePct ?? 16,
            qualityPct: input.qualityPct ?? 90,
            rainHits: input.rainHits,
            status: 'ready',
          },
        ],
        lots: [],
        tests: [],
      },
    },
  };
}

/** Settles a bale order on a prepared windrow and returns the inventory lot. */
function baleLot(
  state: FarmState,
  windrow: Parameters<typeof withReadyWindrow>[1],
) {
  const prepared = withReadyWindrow(state, windrow);
  const field = prepared.fields[0];
  if (field === undefined) throw new Error('missing field');
  const effectData = {
    kind: 'forage_field',
    operation: 'bale_forage',
    cropId: windrow.cropId ?? 'alfalfa',
    storageId: 'barn',
  } as const;
  const baleOrder = {
    ...order('bale_forage', { ...effectData }, field.id),
    acres: 1,
  };
  const settled = applyForageWorkOrderCompletion(
    prepared,
    baleOrder,
    effectData,
    prepared.clock,
    SEED,
  );
  const lot = settled.inventory.find((item) => item.id.startsWith('L-FORAGE-'));
  if (lot === undefined) throw new Error('no baled inventory lot minted');
  return { settled, lot };
}

describe('FC-02 cutter harvest is reachable on its scoped crops', () => {
  test('positive: a mower with harvest cover is a scoped harvest implement', () => {
    expect(harvestImplementCoversCrop(cutterEntry(), 'alfalfa')).toBe(true);
    expect(harvestImplementCoversCrop(cutterEntry(), 'cover_mix')).toBe(true);

    const state = base();
    const verdict = machineCapabilityVerdict(
      state,
      order('harvest', { kind: 'harvest_crop', cropId: 'alfalfa' }),
      tractorWithCutter(state),
      catalogView,
    );
    expect(verdict.code).toBe('OK');
  });

  test('negative: out-of-scope harvest crops are refused, not queued', () => {
    const state = base();
    for (const cropId of ['corn', 'soybean', 'potato']) {
      const verdict = machineCapabilityVerdict(
        state,
        order('harvest', { kind: 'harvest_crop', cropId }),
        tractorWithCutter(state),
        catalogView,
      );
      expect(verdict.ok).toBe(false);
      expect(verdict.code).toBe('CROP_SCOPE_MISMATCH');
    }
  });
});

describe('FC-03 early-cut premium reaches baled lot value and observation', () => {
  const day = 100;

  test('positive: a day-0 dry cut prices at the published 1.08 premium', () => {
    expect(foragePriceFactor({ daysDelayed: 0, rainedOn: false })).toBe(
      FORAGE_EARLY_PREMIUM,
    );
    const { lot } = baleLot(base(), { cutDay: day, rainHits: 0 });
    expect(lot.foragePriceFactor).toBe(FORAGE_EARLY_PREMIUM);
  });

  test('negative: a delayed or rained-on cut prices strictly lower', () => {
    const early = baleLot(base(), { cutDay: day, rainHits: 0 }).lot;
    const delayed = baleLot(base(), { cutDay: day - 5, rainHits: 0 }).lot;
    const rained = baleLot(base(), { cutDay: day, rainHits: 1 }).lot;
    expect(delayed.valueCents).toBeLessThan(early.valueCents);
    expect(rained.valueCents).toBeLessThan(early.valueCents);
    expect(delayed.foragePriceFactor).toBeLessThan(FORAGE_EARLY_PREMIUM);
    expect(rained.foragePriceFactor).toBeLessThan(FORAGE_EARLY_PREMIUM);
  });

  test('observation discloses the premium and the three-day cut window', () => {
    const observation = buildObservation(base(), { seed: SEED });
    expect(observation.v6?.forage.earlyCutPremium).toBe(FORAGE_EARLY_PREMIUM);
    expect(observation.v6?.forage.priceFactorNow).toBe(FORAGE_EARLY_PREMIUM);
    expect(observation.v6?.forage.cutWindow).toHaveProperty('canCut');
    expect(observation.v6?.forage.enablingTool).toBe('manage_forage');
  });
});

describe('FC-05 cover_mix is a first-class forage crop', () => {
  test('positive: a cover_mix mow order creates a windrow', () => {
    expect(isForageCropId('cover_mix')).toBe(true);
    const fieldId = base().fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const scheduled = invoke('manage_forage', base(), {
      action: 'schedule',
      operation: 'mow_forage',
      cropId: 'cover_mix',
      fieldId,
    });
    expect(scheduled.code).toBe('OK');
    const created = scheduled.state.workOrders.at(-1);
    expect(created?.effectData).toMatchObject({
      kind: 'forage_field',
      cropId: 'cover_mix',
    });

    const field = scheduled.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const settled = applyForageWorkOrderCompletion(
      scheduled.state,
      created as WorkOrderState,
      created?.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { readonly kind: 'forage_field' }
      >,
      scheduled.state.clock,
      SEED,
    );
    expect(
      forageFor(settled)?.fields.some((f) => f.cropId === 'cover_mix'),
    ).toBe(true);
  });

  test('negative: an out-of-scope corn mow is refused at creation', () => {
    const refused = invoke('manage_forage', base(), {
      action: 'schedule',
      operation: 'mow_forage',
      cropId: 'corn',
    });
    expect(refused.code).toBe('UNKNOWN_PRODUCT');
  });
});

describe('FC-09 mower calibration and combine-only rotor loss', () => {
  test('positive: a mower kind and bounded cutting-height loss are published', () => {
    expect(CALIBRATION_KINDS).toContain('mower');
    expect(mowerCutQualityLossPct({ cuttingHeightMm: 150 })).toBeGreaterThan(0);
    expect(
      mowerCutQualityLossPct({ conditionerEngaged: false }),
    ).toBeGreaterThan(0);
  });

  test('negative: in-tolerance setup takes no mower quality loss', () => {
    expect(mowerCutQualityLossPct({})).toBe(0);
    expect(mowerCutQualityLossPct({ cuttingHeightMm: 70 })).toBe(0);
  });

  /** Runs the Night combine-loss pass for a machine kind. */
  function combineLossFor(kind: 'mower' | 'combine'): number {
    const state = base();
    const machine = cutterMachine(state);
    const withSettings: MachineState = {
      ...machine,
      combineSettings: { cylinderConcaveMm: 2, rotorSpeedRpm: 900 },
      calibrationDays: {},
    };
    const workOrder = order('harvest', {
      kind: 'harvest_crop',
      cropId: 'alfalfa',
    }) as WorkOrderState & { readonly id: string };
    const prepared: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'night' },
      machinery: { machines: [withSettings] },
      workOrders: [
        {
          ...workOrder,
          status: 'complete',
          lastMachineId: withSettings.machineId,
          lastProgressTick: state.clock.ticks,
          lastProgressHours: 1,
        },
      ],
      inventory: [
        {
          id: `L-${workOrder.id}`,
          productId: 'alfalfa',
          quantity: 1000,
          unit: 'kg',
          valueCents: 100000,
        },
      ],
    };
    const equipment = {
      machines: [
        {
          id: CUTTER,
          kind,
          tier: 'T1',
          fuel_l_per_hour: null,
          fuel_l_per_km: null,
          fuel_capacity_l: null,
        },
      ],
    };
    const result = createMachinerySystem({ equipment }).run(prepared, {
      completedClock: { ...state.clock, phase: 'evening' },
      seed: SEED,
    });
    const lot = result.inventory.find(
      (item) => item.id === `L-${workOrder.id}`,
    );
    if (lot === undefined) throw new Error('harvest lot disappeared');
    return 100000 - lot.valueCents;
  }

  test('positive: a real combine still takes rotor/dockage loss', () => {
    expect(combineLossFor('combine')).toBeGreaterThan(0);
  });

  test('negative: a cutter with calibration stamps takes no combine loss', () => {
    expect(combineLossFor('mower')).toBe(0);
  });
});

describe('FC-10 crop scope gates mow, rake and cover termination', () => {
  test('positive: scoped forage operations bind on alfalfa/cover_mix', () => {
    const state = base();
    for (const operation of ['mow_forage', 'rake_forage', 'terminate_cover']) {
      for (const cropId of ['alfalfa', 'cover_mix']) {
        const verdict = machineCapabilityVerdict(
          state,
          order(operation, {
            kind: 'forage_field',
            operation,
            cropId,
          }),
          tractorWithCutter(state),
          catalogView,
        );
        expect(verdict.code).toBe('OK');
      }
    }
  });

  test('negative: out-of-scope crops are refused with no state change', () => {
    const state = base();
    for (const operation of ['mow_forage', 'rake_forage', 'terminate_cover']) {
      const verdict = machineCapabilityVerdict(
        state,
        order(operation, {
          kind: 'forage_field',
          operation,
          cropId: 'corn',
        }),
        tractorWithCutter(state),
        catalogView,
      );
      expect(verdict.ok).toBe(false);
      expect(verdict.code).toBe('CROP_SCOPE_MISMATCH');
      expect(verdict.data['enablingTool']).toBe('configure_machine');
    }
  });
});

describe('FC-15 stale repair fields are cleared on return to service', () => {
  test('positive: a returned cutter carries no repair vendor or time', () => {
    const state = base();
    const machine = cutterMachine(state);
    const down: MachineState = {
      ...machine,
      outOfService: true,
      readyTick: state.clock.ticks,
      repairTimeDays: 2,
      repairVendor: 'dealer',
      partsStatus: 'in_stock',
      workshopJobId: 'WS-FC-15',
      expressRequested: true,
    };
    const result = createMachinerySystem().run(
      { ...state, machinery: { machines: [down] } },
      { completedClock: state.clock, seed: SEED },
    );
    const returned = result.machinery.machines[0];
    expect(returned?.outOfService).toBe(false);
    expect(returned?.repairTimeDays).toBeUndefined();
    expect(returned?.repairVendor).toBeUndefined();
    expect(returned?.partsStatus).toBeUndefined();
  });

  test('negative: a machine whose ready tick has not elapsed keeps its downtime', () => {
    const state = base();
    const machine = cutterMachine(state);
    const down: MachineState = {
      ...machine,
      outOfService: true,
      readyTick: state.clock.ticks + 10,
      repairTimeDays: 4,
      repairVendor: 'yard',
      partsStatus: 'ordered',
    };
    const result = createMachinerySystem().run(
      { ...state, machinery: { machines: [down] } },
      { completedClock: state.clock, seed: SEED },
    );
    const stillDown = result.machinery.machines[0];
    expect(stillDown?.outOfService).toBe(true);
    expect(stillDown?.repairTimeDays).toBe(4);
    expect(stillDown?.repairVendor).toBe('yard');
  });
});

describe('F-01 mower settings are writable and drive the forage-quality debit', () => {
  function boxedCutter(day = 160): { state: FarmState; machineId: string } {
    const state = base();
    const machine = cutterMachine(state);
    return {
      state: {
        ...state,
        clock: { ...state.clock, day },
        machinery: { machines: [machine] },
      },
      machineId: machine.machineId,
    };
  }

  function mowNightState(state: FarmState, machine: MachineState): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 150, phase: 'night' },
      machinery: { machines: [machine] },
      workOrders: [
        {
          ...order(
            'mow_forage',
            {
              kind: 'forage_field',
              operation: 'mow_forage',
              cropId: 'alfalfa',
            },
            field.id,
          ),
          status: 'complete',
          lastMachineId: machine.machineId,
          lastProgressTick: state.clock.ticks,
          lastProgressHours: 1,
        } as WorkOrderState,
      ],
      extendedSystems: {
        ...state.extendedSystems,
        forage: {
          fields: [
            {
              fieldId: field.id,
              cropId: 'alfalfa',
              cutYearIndex: 0,
              cutDay: 100,
              moisturePct: 16,
              qualityPct: 90,
              rainHits: 0,
              status: 'ready',
            },
          ],
          lots: [],
          tests: [],
        },
      },
    };
  }

  test('positive: calibrate_equipment persists cutting height, conditioner and windrow width', () => {
    const { state, machineId } = boxedCutter();
    const calibrated = invoke('calibrate_equipment', state, {
      machineId,
      kind: 'mower',
      cuttingHeightMm: 120,
      conditionerEngaged: true,
      windrowWidthM: 6,
    });
    expect(calibrated.code).toBe('OK');
    expect(calibrated.state.machinery.machines[0]?.mowerSettings).toEqual({
      cuttingHeightMm: 120,
      conditionerEngaged: true,
      windrowWidthM: 6,
    });
    const status = invoke('get_machinery_status', calibrated.state, {});
    const rows = (
      status.data as {
        machines: {
          machineId: string;
          mowerSettings: unknown;
          mowerCutQualityLossPct: number;
        }[];
      }
    ).machines;
    const row = rows.find((entry) => entry.machineId === machineId);
    expect(row?.mowerSettings).toEqual({
      cuttingHeightMm: 120,
      conditionerEngaged: true,
      windrowWidthM: 6,
    });
    expect(row?.mowerCutQualityLossPct).toBe(
      mowerCutQualityLossPct({
        cuttingHeightMm: 120,
        conditionerEngaged: true,
      }),
    );
  });

  test('positive: an out-of-tolerance mower setting debits windrow quality at the Night pass', () => {
    const { state, machineId } = boxedCutter();
    const calibrated = invoke('calibrate_equipment', state, {
      machineId,
      kind: 'mower',
      cuttingHeightMm: 120,
      conditionerEngaged: true,
    });
    expect(calibrated.code).toBe('OK');
    const calibratedMachine = calibrated.state.machinery.machines[0];
    if (calibratedMachine === undefined) throw new Error('missing machine');
    const overdueMachine: MachineState = {
      ...calibratedMachine,
      calibrationDays: { mower: 1 },
    };
    const prepared = mowNightState(state, overdueMachine);
    const result = createMachinerySystem({ equipment: catalogView }).run(
      prepared,
      { completedClock: { ...prepared.clock, phase: 'evening' }, seed: SEED },
    );
    const windrow = forageFor(result)?.fields[0];
    expect(windrow?.qualityPct).toBe(
      90 - mowerCutQualityLossPct(calibratedMachine.mowerSettings),
    );
    expect(result.notices.some((n) => n.code === 'MOWER_UNCALIBRATED')).toBe(
      true,
    );
  });

  test('negative: an in-tolerance setting leaves windrow quality untouched', () => {
    const state = base();
    const machine: MachineState = {
      ...cutterMachine(state),
      mowerSettings: { cuttingHeightMm: 80, conditionerEngaged: true },
      calibrationDays: { mower: 500 },
    };
    const prepared = mowNightState(state, machine);
    const result = createMachinerySystem({ equipment: catalogView }).run(
      prepared,
      { completedClock: { ...prepared.clock, phase: 'evening' }, seed: SEED },
    );
    const windrow = forageFor(result)?.fields[0];
    expect(windrow?.qualityPct).toBe(90);
    expect(result.notices.some((n) => n.code === 'MOWER_UNCALIBRATED')).toBe(
      false,
    );
  });

  test('negative: out-of-bounds cutting height is refused before any state change', () => {
    const { state, machineId } = boxedCutter();
    const refused = invoke('calibrate_equipment', state, {
      machineId,
      kind: 'mower',
      cuttingHeightMm: 10,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.state.machinery.machines[0]?.mowerSettings).toBeUndefined();
  });
});

describe('F-02 storage capacity gates mow and rake scheduling', () => {
  function pastureState(): FarmState {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...state,
      fields: [
        { ...field, pastureAcres: field.acres, forageKgHa: 1500 },
        ...state.fields.slice(1),
      ],
    };
  }

  function fullBarn(state: FarmState, withWindrow: boolean): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        forage: {
          fields: withWindrow
            ? [
                {
                  fieldId: field.id,
                  cropId: 'alfalfa',
                  cutYearIndex: 0,
                  cutDay: 100,
                  cutAcres: field.acres,
                  cutYieldKgHa: 4000,
                  moisturePct: 16,
                  qualityPct: 90,
                  rainHits: 0,
                  status: 'ready',
                },
              ]
            : [],
          tests: [],
          lots: [
            {
              id: 'FORAGE-FULL',
              inventoryLotId: 'L-FORAGE-FULL',
              fieldId: field.id,
              cropId: 'alfalfa',
              storageId: 'barn',
              harvestedYearIndex: 0,
              harvestedDay: 1,
              moisturePct: 16,
              qualityPct: 90,
              quantityKg: FORAGE_STORAGE_CAPACITY_KG.barn,
              valueCentsPerKg: 18,
              depleted: false,
            },
          ],
        },
      },
    };
  }

  test('positive: a full barn refuses the mow order with STORAGE_FULL and no work order', () => {
    const state = fullBarn(pastureState(), false);
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const before = state.workOrders.length;
    const refused = invoke('manage_forage', state, {
      action: 'schedule',
      operation: 'mow_forage',
      cropId: 'cover_mix',
      fieldId,
    });
    expect(refused.code).toBe('STORAGE_FULL');
    expect(refused.state.workOrders.length).toBe(before);
    const data = refused.data as {
      projectedKg?: number;
      availableKg?: number;
      enablingTool?: string;
    };
    expect(data.projectedKg).toBeGreaterThan(0);
    expect(data.availableKg).toBe(0);
    expect(data.enablingTool).toBe('manage_forage');
  });

  test('positive: a full barn refuses the rake order too', () => {
    const state = fullBarn(pastureState(), true);
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const refused = invoke('manage_forage', state, {
      action: 'schedule',
      operation: 'rake_forage',
      fieldId,
    });
    expect(refused.code).toBe('STORAGE_FULL');
  });

  test('negative: with headroom the mow order is accepted', () => {
    const state = pastureState();
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const accepted = invoke('manage_forage', state, {
      action: 'schedule',
      operation: 'mow_forage',
      cropId: 'cover_mix',
      fieldId,
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('F-03 a delivered mower is stamped mower, not combine', () => {
  test('positive: buy_machine stamps the mower routine and no combine stamp', () => {
    const bought = invoke('buy_machine', base(), {
      equipmentId: 'forage_cutter',
    });
    expect(bought.code).toBe('OK');
    const machine = bought.state.machinery.machines.find(
      (entry) => entry.equipmentId === 'forage_cutter',
    );
    expect(machine?.calibrationDays?.mower).toBeDefined();
    expect(machine?.calibrationDays?.combine).toBeUndefined();
    const status = invoke('get_machinery_status', bought.state, {});
    const rows = (
      status.data as {
        machines: {
          machineId: string;
          calibration: { rows: { kind: string; overdue: boolean }[] };
        }[];
      }
    ).machines;
    const row = rows.find((entry) => entry.machineId === machine?.machineId);
    const mowerRow = row?.calibration.rows.find(
      (item) => item.kind === 'mower',
    );
    expect(mowerRow?.overdue).toBe(false);
  });

  test('negative: after a year without recalibration the mower reads overdue', () => {
    const bought = invoke('buy_machine', base(), {
      equipmentId: 'forage_cutter',
    });
    if (bought.code !== 'OK') throw new Error('purchase failed');
    const advanced: FarmState = {
      ...bought.state,
      clock: { ...bought.state.clock, yearIndex: 2, day: 1 },
    };
    const status = invoke('get_machinery_status', advanced, {});
    const rows = (
      status.data as {
        machines: {
          equipmentId: string;
          calibration: { rows: { kind: string; overdue: boolean }[] };
        }[];
      }
    ).machines;
    const row = rows.find((entry) => entry.equipmentId === 'forage_cutter');
    const mowerRow = row?.calibration.rows.find(
      (item) => item.kind === 'mower',
    );
    expect(mowerRow?.overdue).toBe(true);
  });
});

describe('F-04 the activation gate accepts a mower as a scoped harvest implement', () => {
  function harvestState(cropId: string): FarmState {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    return {
      ...state,
      machinery: {
        machines: [
          ...state.machinery.machines,
          {
            machineId: 'M-CUTTER-HARVEST',
            equipmentId: CUTTER,
            condition: 90,
            engineHours: 0,
            resaleValueCents: 1000,
            fuelTankL: 100,
            calibrationDays: { mower: 1 },
          } as MachineState,
        ],
      },
      workOrders: [
        createWorkOrder({
          id: 'WO-HARVEST-CUTTER',
          operation: 'harvest',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
          effectData: { kind: 'harvest_crop', cropId },
        }),
      ],
    };
  }

  test('positive: alfalfa activates with the cutter bound as the harvest header', () => {
    const state = harvestState('alfalfa');
    const activated = invoke('activate_work_order', state, {
      id: 'WO-HARVEST-CUTTER',
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
      headerId: CUTTER,
    });
    expect(activated.code).toBe('OK');
  });

  test('negative: corn with the cutter is still refused', () => {
    const state = harvestState('corn');
    const refused = invoke('activate_work_order', state, {
      id: 'WO-HARVEST-CUTTER',
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
      headerId: CUTTER,
    });
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });
});

describe('F-05 auction value uses the shared appraisal authority', () => {
  test('positive: the hammer stays inside the +/-10% noise band on the appraisal', () => {
    const quote = auctionRealisedGrossCents({
      bookCents: 1_000_000,
      condition: 100,
      engineHours: 0,
      seed: SEED,
      yearIndex: 2,
      day: 1,
      machineId: 'M-F5',
      acquisitionYearIndex: 0,
      acquisitionDay: 1,
    });
    expect(quote.noisePct).toBeGreaterThanOrEqual(-0.1);
    expect(quote.noisePct).toBeLessThanOrEqual(0.1);
    expect(quote.grossCents).toBeLessThanOrEqual(
      Math.round(1_000_000 * 0.75 * 1.1),
    );
  });

  test('negative: a 1000 h machine realises below its condition book', () => {
    const quote = auctionRealisedGrossCents({
      bookCents: 1_000_000,
      condition: 100,
      engineHours: 1000,
      seed: SEED,
      yearIndex: 2,
      day: 1,
      machineId: 'M-F5',
      acquisitionYearIndex: 0,
      acquisitionDay: 1,
    });
    expect(quote.grossCents).toBeLessThan(1_000_000);
  });
});
