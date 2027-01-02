/** Acceptance regressions for the potato planter (4-row) fixes (PP4-01..13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { requireSeedInventoryForPlantOrder } from '../../../src/farmbench/engine/input-market.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderEffectData,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-potato-planter-4row]]
const catalog = await loadCatalogBundle();
const SEED = 'pp4-acceptance';

type State = ReturnType<typeof buildStartingState>;

function clockOn(state: State, day: number) {
  return clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 +
      PHASES.indexOf(state.clock.phase),
  );
}

/** Opening farm state. */
function baseState(): State {
  return buildStartingState(catalog);
}

/** Direct tool invocation with the shipped catalog in context. */
function invoke(name: string, state: State, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

/** Result payload as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** A potato planter machine carrying the chosen calibration seam. */
function planter(seam: Record<string, unknown> = {}) {
  return {
    machineId: 'M-PP4',
    equipmentId: 'potato_planter_4row',
    condition: 100,
    engineHours: 0,
    resaleValueCents: 100,
    winterExposureEligible: true,
    ...seam,
  };
}

/** Active plant order bound to a machine, advanced on the current tick. */
function activePlantOrder(
  state: State,
  machineId: string,
  cropId = 'potato',
  overrides: Partial<WorkOrderState> = {},
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 3, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-PP4',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  const active = activateWorkOrder(
    reserveWorkOrder(proposed, machineId, 'W-owner'),
    state.clock.ticks,
  );
  const effectData: WorkOrderEffectData = {
    kind: 'plant_crop',
    cropId,
    seedUnits: 2200 * field.acres,
    seedUnit: 'lb/ac',
    populationFactor: 1,
  };
  return {
    ...active,
    effectData,
    lastProgressTick: state.clock.ticks,
    lastProgressHours: 4,
    ...overrides,
  };
}

/** Run the machinery Night pass over a staged fleet/order set. */
function runNight(state: State, day: number): State {
  const clock = clockAtTick(
    (state.clock.yearIndex * 365 + day - 1) * 4 + PHASES.indexOf('night'),
  );
  const staged: State = { ...state, clock };
  return createMachinerySystem().run(staged, {
    completedClock: clock,
    seed: SEED,
  }) as State;
}

/** Potato stand produced by a planter carrying the given seam. */
function standFor(seam: Record<string, unknown> = {}) {
  const state = baseState();
  const machine = planter(seam);
  const staged: State = {
    ...state,
    machinery: { machines: [...state.machinery.machines, machine] },
  };
  const next = applyCropWorkOrderCompletion(
    staged,
    activePlantOrder(staged, machine.machineId),
    catalog.crops,
    clockAtTick(staged.clock.ticks - (staged.clock.ticks % 4) + 1),
  );
  return next.fields[0]?.cropStand;
}

describe('PP4-01 calibration consequences reach the stand and the notice', () => {
  test('positive: a never-calibrated planter posts an actionable notice', () => {
    const state = baseState();
    const machine = planter();
    const staged: State = {
      ...state,
      machinery: { machines: [...state.machinery.machines, machine] },
      workOrders: [
        ...state.workOrders,
        activePlantOrder(state, machine.machineId),
      ],
    };
    const next = runNight(staged, state.clock.day);
    const notice = next.notices.find(
      (item) => item.code === 'PLANTER_UNCALIBRATED',
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('calibrate_equipment');
  });

  test('negative: a freshly calibrated planter posts no such notice', () => {
    const state = baseState();
    const machine = planter({ calibrationDays: { planter: 0 } });
    const staged: State = {
      ...state,
      machinery: { machines: [...state.machinery.machines, machine] },
      workOrders: [
        ...state.workOrders,
        activePlantOrder(state, machine.machineId),
      ],
    };
    const next = runNight(staged, state.clock.day);
    expect(
      next.notices.some((item) => item.code === 'PLANTER_UNCALIBRATED'),
    ).toBe(false);
  });

  test('negative: a never-calibrated stand is thinner than a calibrated one', () => {
    const uncalibrated = standFor();
    const calibrated = standFor({ calibrationDays: { planter: 0 } });
    expect(uncalibrated?.populationFactor).toBeLessThan(
      calibrated?.populationFactor ?? 0,
    );
    expect(uncalibrated?.yieldPotentialPerAcre).toBeLessThan(
      calibrated?.yieldPotentialPerAcre ?? 0,
    );
  });
});

describe('PP4-02 plant crop scope is enforced on the bound planter', () => {
  const catalogView = { machines: catalog.equipment.machines };

  /** Opening 150 hp tractor towing the given catalog planter. */
  function tractorWith(attachmentId: string) {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (item) => item.equipmentId === 'row_crop_tractor_150',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    return {
      state,
      tractor: { ...tractor, attachmentId },
    };
  }

  test('negative: corn cannot bind the [potato] planter', () => {
    const { state, tractor } = tractorWith('potato_planter_4row');
    const order = activePlantOrder(state, tractor.machineId, 'corn');
    const verdict = machineCapabilityVerdict(
      state,
      order,
      tractor,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('CROP_SCOPE_MISMATCH');
    expect(verdict.data['enablingTool']).toBe('plant_field');
  });

  test('positive: potato binds the [potato] planter', () => {
    const { state, tractor } = tractorWith('potato_planter_4row');
    const order = activePlantOrder(state, tractor.machineId, 'potato');
    expect(
      machineCapabilityVerdict(state, order, tractor, catalogView).ok,
    ).toBe(true);
  });

  test('negative: an unscoped grain planter is not newly blocked', () => {
    const { state, tractor } = tractorWith('planter_8row');
    const order = activePlantOrder(state, tractor.machineId, 'corn');
    expect(
      machineCapabilityVerdict(state, order, tractor, catalogView).ok,
    ).toBe(true);
  });
});

describe('PP4-08 potato nitrogen reference is agent-visible', () => {
  test('positive: get_nutrient_status reports the 200 lb/ac target', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = invoke('get_nutrient_status', state, {
      fieldId: field.id,
      cropId: 'potato',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['nitrogenRecommendationLbAc']).toBe(200);
    // Opening inventory carries no P/K stock, so the next useful tool is the
    // order desk until a delivered lot lands.
    expect(dataOf(result)['enablingTool']).toBe('order_input');
  });

  test('negative: a crop without a reference reports null, not zero', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const absent = invoke('get_nutrient_status', state, { fieldId: field.id });
    expect(dataOf(absent)['nitrogenRecommendationLbAc']).toBe(null);
  });

  test('positive: the compact observation carries the same target', () => {
    const stand = standFor({ calibrationDays: { planter: 0 } });
    if (stand === undefined) throw new Error('missing stand');
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const projection = fieldDecisionProjection(
      { ...field, cropStand: stand },
      state,
    );
    expect(projection.establishment['nitrogenRecommendationLbAc']).toBe(200);
  });
});

describe('PP4-09 late new-machine orders are refused before cash moves', () => {
  async function readySession(day: number) {
    const run = await createRun({ seed: SEED });
    // Ledger-consistent capitalisation: the invariant requires ledger cash to
    // equal finance cash, so post the top-up through the ledger instead of
    // mutating finance.cashCents alone (which trips INVARIANT_VIOLATION).
    const targetCashCents = 20_000_000;
    const deltaCents = targetCashCents - run.state.finance.cashCents;
    const ledger =
      deltaCents > 0
        ? postLedgerEntry(
            run.state.ledger,
            run.state.clock,
            'Test capitalisation',
            [
              {
                accountId: 'cash',
                direction: 'debit',
                amountCents: deltaCents,
              },
              {
                accountId: 'owner_equity',
                direction: 'credit',
                amountCents: deltaCents,
              },
            ],
          )
        : run.state.ledger;
    const state: State = {
      ...run.state,
      clock: clockOn(run.state, day),
      machinery: {
        ...run.state.machinery,
        operatorQualifiedTiers: ['T2'],
      },
      finance: { ...run.state.finance, cashCents: targetCashCents },
      ledger,
    };
    return { ...run, state };
  }

  test('negative: an order arriving after final planting is rejected', async () => {
    const session = createSession(await readySession(120));
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'buy_machine', {
      equipmentId: 'potato_planter_4row',
      machineId: 'M-PP4-LATE',
    });
    expect(result.code).toBe('LEAD_TIME_AFTER_PLANTING_WINDOW');
    const data = dataOf(result);
    expect(data['leadTimeDays']).toBe(28);
    expect(data['finalPlantingDay']).toBe(140);
    expect(data['enablingTool']).toBe('buy_machine');
    expect(session.run.state.finance.cashCents).toBe(before);
  });

  test('positive: a used (lead-zero) order is not refused by this gate', async () => {
    const session = createSession(await readySession(120));
    const result = await invokeTool(session, 'buy_machine', {
      equipmentId: 'potato_planter_4row',
      machineId: 'M-PP4-USED',
      used: true,
    });
    expect(result.code).not.toBe('LEAD_TIME_AFTER_PLANTING_WINDOW');
    expect(result.code).toBe('OK');
  });
});

describe('PP4-10 seedUnits must be a whole-number quantity', () => {
  const request = (seedUnits: number) => ({
    workOrderId: 'WO-PP4',
    cropId: 'potato',
    seedUnits,
    seedUnit: 'lb/ac',
  });

  test('negative: a fractional debit is rejected', () => {
    const state = baseState();
    const result = requireSeedInventoryForPlantOrder(state, request(2_200.5));
    expect(result.ok).toBe(false);
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('positive: an integer debit reaches the inventory gate', () => {
    const state = baseState();
    const result = requireSeedInventoryForPlantOrder(state, request(2_200));
    expect(result.code).not.toBe('VALIDATION_ERROR');
  });
});

describe('PP4-11 the frost forecast comes from seeded weather', () => {
  test('negative: a caller cannot plant into a real freeze with a warm forecast', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let freezeDay: number | undefined;
    for (let day = 1; day <= 90; day += 1) {
      if (dailyWeather(SEED, day).tMinC <= 0) {
        freezeDay = day;
        break;
      }
    }
    if (freezeDay === undefined) throw new Error('no freeze day in the seed');
    const seeded: State = {
      ...state,
      clock: clockOn(state, freezeDay),
    };
    const result = invoke('plant_field', seeded, {
      fieldId: field.id,
      cropId: 'potato',
      seedUnits: 2200 * field.acres,
      forecastMinC: 25,
    });
    expect(result.code).toBe('FROST_RISK');
    const data = dataOf(result);
    expect(data['forecastMinC']).toBe(dailyWeather(SEED, freezeDay).tMinC);
    expect(data['forecastMinC']).not.toBe(25);
    expect(data['ignoredArgs']).toContain('forecastMinC');
  });
});

describe('PP4-13 frozen ground pauses work at the Night wear pass', () => {
  test('negative: a field that freezes mid-order pauses with no wear', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const machine = planter();
    const staged: State = {
      ...state,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: -2 } }],
      machinery: { machines: [...state.machinery.machines, machine] },
      workOrders: [
        ...state.workOrders,
        activePlantOrder(state, machine.machineId),
      ],
    };
    const next = runNight(staged, state.clock.day);
    const paused = next.workOrders.find((order) => order.id === 'WO-PP4');
    expect(paused?.pausedReason).toBe('frozen_ground');
    expect(next.notices.some((item) => item.code === 'FROZEN_GROUND')).toBe(
      true,
    );
    expect(
      next.machinery.machines.find(
        (item) => item.machineId === machine.machineId,
      )?.condition,
    ).toBe(machine.condition);
  });

  test('positive: a disclosed trafficOverride continues with priced wear', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const machine = planter();
    const order = activePlantOrder(state, machine.machineId, 'potato', {
      effectData: {
        kind: 'plant_crop',
        cropId: 'potato',
        seedUnits: 2200 * field.acres,
        seedUnit: 'lb/ac',
        populationFactor: 1,
        trafficOverride: true,
      },
    });
    const staged: State = {
      ...state,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: -2 } }],
      machinery: { machines: [...state.machinery.machines, machine] },
      workOrders: [...state.workOrders, order],
    };
    const next = runNight(staged, state.clock.day);
    expect(next.workOrders.find((item) => item.id === 'WO-PP4')?.status).toBe(
      'active',
    );
    expect(
      next.machinery.machines.find(
        (item) => item.machineId === machine.machineId,
      )?.condition ?? 100,
    ).toBeLessThan(100);
  });

  test('positive: a trafficable, frost-free seedbed is untouched', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const machine = planter();
    const staged: State = {
      ...state,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: 12 } }],
      machinery: { machines: [...state.machinery.machines, machine] },
      workOrders: [
        ...state.workOrders,
        activePlantOrder(state, machine.machineId),
      ],
    };
    const next = runNight(staged, state.clock.day);
    expect(next.workOrders.find((order) => order.id === 'WO-PP4')?.status).toBe(
      'active',
    );
    expect(next.notices.some((item) => item.code === 'FROZEN_GROUND')).toBe(
      false,
    );
  });
});
