/** Acceptance regressions for the forage-cutter findings (FC-02, FC-03, FC-05, FC-09, FC-10, FC-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_KINDS,
  mowerCutQualityLossPct,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  applyForageWorkOrderCompletion,
  forageFor,
  isForageCropId,
} from '../../../src/farmbench/engine/forage.ts';
import {
  FORAGE_EARLY_PREMIUM,
  foragePriceFactor,
} from '../../../src/farmbench/engine/harvest.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  harvestImplementCoversCrop,
  machineCapabilityVerdict,
} from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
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
