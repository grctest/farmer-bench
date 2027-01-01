/** Regression coverage for the qualification / fatigue / daylight binding gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { ORG_OWNER_ID } from '../../../src/farmbench/engine/delegation.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  operatorQualifiedForOperation,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry graph on purpose to avoid the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'qualification-daylight-gate' };

const plan = planOperation(
  { acres: 10, widthM: 100, lengthM: 100 },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
);

function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context);
}

/** Starting state with the till tractor configured and a hired hand. */
function tillState(overrides: Partial<FarmState> = {}): FarmState {
  const base = buildStartingState(catalog);
  const machines = base.machinery.machines.map((machine) =>
    machine.machineId === 'row_crop_tractor_150'
      ? {
          ...machine,
          attachmentId: 'chisel_plow_12ft',
          configure: { attachmentId: 'chisel_plow_12ft' },
        }
      : machine,
  );
  return {
    ...base,
    machinery: { machines },
    extendedSystems: {
      ...base.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'applicator_respirator', quantity: 10 }],
      },
    },
    ...overrides,
  };
}

function tillOrder(id: string, state: FarmState): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: 10,
    plan,
    createdTick: 0,
  });
}

function hiredOperator(
  state: FarmState,
  overrides: Record<string, unknown> = {},
) {
  const absoluteDay = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  return {
    ...state,
    labour: {
      workers: [
        {
          id: 'W-1',
          role: 'operator' as const,
          skill: 1,
          hourlyWageCents: 2000,
          shiftHours: 8,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
          certifications: ['equipment_training'],
          ...overrides,
        },
      ],
      wagesPayableCents: 0,
    },
    workerSeams: [
      {
        workerId: 'W-1',
        specialty: 'machine_operator',
        spendLimitCents: 10_000_000,
        hoursWorkedTodayDay: absoluteDay,
        hoursWorkedToday: 0,
      },
    ],
  };
}

describe('daylight gate at explicit activation', () => {
  test('winter evening with zero field hours refuses a fresh binding', () => {
    const state = tillState({ clock: clockAtTick((300 - 1) * 4 + 2) });
    const order = tillOrder('WO-DARK', state);
    const result = activateOperationWorkOrder(
      { ...state, workOrders: [order] },
      {
        id: order.id,
        machineId: 'row_crop_tractor_150',
        operatorId: ORG_OWNER_ID,
        attachmentId: 'chisel_plow_12ft',
      },
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      { equipment: catalog.equipment, crops: catalog.crops },
    );
    expect(result.code).toBe('DAYLIGHT_WINDOW_CLOSED');
    expect(result.data).toMatchObject({
      fieldHours: 0,
      enablingTool: 'end_phase',
    });
    expect(result.state.workOrders[0]?.status).toBe('proposed');
  });

  test('a daylight phase still allows the same binding', () => {
    const state = tillState();
    const order = tillOrder('WO-DAY', state);
    const result = activateOperationWorkOrder(
      { ...state, workOrders: [order] },
      {
        id: order.id,
        machineId: 'row_crop_tractor_150',
        operatorId: ORG_OWNER_ID,
        attachmentId: 'chisel_plow_12ft',
      },
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      { equipment: catalog.equipment, crops: catalog.crops },
    );
    expect(result.code).toBe('OK');
    expect(result.state.workOrders[0]?.status).toBe('active');
  });
});

describe('daylight gate on active orders', () => {
  test('an active order pauses at zero daylight and resumes the next morning', () => {
    const base = tillState({ clock: clockAtTick((300 - 1) * 4 + 2) });
    const active: WorkOrderState = {
      ...tillOrder('WO-ACTIVE', base),
      // Large enough that a single morning tick cannot complete it.
      acres: 500,
      status: 'active',
      machineId: 'row_crop_tractor_150',
      configuredAttachmentId: 'chisel_plow_12ft',
      operatorId: ORG_OWNER_ID,
    };
    const night = runScheduler(
      { ...base, workOrders: [active] },
      0,
      base.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      catalog.crops,
      'daylight-pause',
      catalog.equipment,
    );
    expect(night.progressed).toHaveLength(0);
    expect(night.state.workOrders[0]?.status).toBe('paused_weather');
    expect(night.state.workOrders[0]?.pausedReason).toBe('daylight_closed');
    expect(night.state.workOrders[0]?.operatorId).toBeNull();

    const morningState = {
      ...night.state,
      clock: clockAtTick((301 - 1) * 4),
    };
    const morning = runScheduler(
      morningState,
      4,
      morningState.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      catalog.crops,
      'daylight-resume',
      catalog.equipment,
    );
    expect(morning.state.workOrders[0]?.status).toBe('active');
    expect(morning.state.workOrders[0]?.operatorId).toBe(ORG_OWNER_ID);
    expect(morning.progressed).toHaveLength(1);
    expect(morning.state.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
  });
});

describe('daily shift cap enforcement', () => {
  test('a worker at the 1.5x cap cannot bind a fresh queued order', () => {
    const base = hiredOperator(tillState());
    const absoluteDay = absoluteRunDay(base.clock.yearIndex, base.clock.day);
    const capped: FarmState = {
      ...base,
      // Owner unavailable so dispatch must face the capped hand.
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          ...base.extendedSystems!.wellbeing!,
          fatigue: 90,
        },
      },
      workerSeams: [
        {
          workerId: 'W-1',
          specialty: 'machine_operator',
          spendLimitCents: 10_000_000,
          hoursWorkedTodayDay: absoluteDay,
          hoursWorkedToday: 12,
        },
      ],
    };
    const order = queueWorkOrder(tillOrder('WO-CAP', capped), 'probe');
    expect(operatorQualifiedForOperation(capped, 'W-1', 'till', order)).toBe(
      false,
    );
    const result = runScheduler(
      { ...capped, workOrders: [order] },
      4,
      capped.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      catalog.crops,
      'daily-cap',
      catalog.equipment,
    );
    expect(result.state.workOrders[0]?.status).toBe('queued');
    expect(result.state.workOrders[0]?.operatorId).toBeNull();
  });

  test('a worker under the cap binds the same fresh queued order', () => {
    const base = hiredOperator(tillState());
    const available: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          ...base.extendedSystems!.wellbeing!,
          fatigue: 90,
        },
      },
    };
    const order = queueWorkOrder(tillOrder('WO-ROOM', available), 'probe');
    const result = runScheduler(
      { ...available, workOrders: [order] },
      4,
      available.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      catalog.crops,
      'daily-cap-ok',
      catalog.equipment,
    );
    expect(result.state.workOrders[0]?.status).toBe('active');
    expect(result.state.workOrders[0]?.operatorId).toBe('W-1');
  });

  test('the owner at the daily cap is not bound by auto-dispatch', () => {
    const base = tillState();
    const capped: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          ...base.extendedSystems!.wellbeing!,
          fatigue: 0,
          workedHoursToday: 12,
        },
      },
    };
    const order = queueWorkOrder(tillOrder('WO-OWNER-CAP', capped), 'probe');
    expect(
      operatorQualifiedForOperation(capped, ORG_OWNER_ID, 'till', order),
    ).toBe(false);
    const result = runScheduler(
      { ...capped, workOrders: [order] },
      4,
      capped.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      catalog.crops,
      'owner-cap',
      catalog.equipment,
    );
    expect(result.state.workOrders[0]?.status).toBe('queued');
    expect(result.state.workOrders[0]?.operatorId).toBeNull();
  });

  test('the owner under the daily cap still binds the same order', () => {
    const base = tillState();
    const available: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          ...base.extendedSystems!.wellbeing!,
          fatigue: 0,
          workedHoursToday: 8,
        },
      },
    };
    const order = queueWorkOrder(
      tillOrder('WO-OWNER-ROOM', available),
      'probe',
    );
    const result = runScheduler(
      { ...available, workOrders: [order] },
      4,
      available.clock,
      { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
      catalog.crops,
      'owner-cap-ok',
      catalog.equipment,
    );
    expect(result.state.workOrders[0]?.status).toBe('active');
    expect(result.state.workOrders[0]?.operatorId).toBe(ORG_OWNER_ID);
  });
});

describe('status readouts publish gate truth', () => {
  test('get_action_capacity exposes daylight and the four-phase table', () => {
    const state = hiredOperator(tillState());
    const result = invoke('get_action_capacity', state, {});
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(typeof data['daylightHours']).toBe('number');
    expect(typeof data['fieldHours']).toBe('number');
    const phases = data['phases'] as readonly { phase: string }[];
    expect(phases.map((entry) => entry.phase)).toEqual([
      'morning',
      'afternoon',
      'evening',
      'night',
    ]);
  });

  test('manage_workforce status exposes fatigue, authority and qualifications', () => {
    const state = hiredOperator(tillState());
    const result = invoke('manage_workforce', state, {
      action: 'status',
      workerId: 'W-1',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['fatigue']).toBe(0);
    expect(data['spendLimitCents']).toBe(10_000_000);
    expect(data['certifications']).toContain('equipment_training');
    expect(
      (data['qualifiedOperations'] as readonly string[]).includes('till'),
    ).toBe(true);
  });

  test('get_work_orders publishes operator qualification, fatigue and daylight', () => {
    const base = hiredOperator(tillState());
    const order = tillOrder('WO-GATE', base);
    const active: WorkOrderState = {
      ...order,
      status: 'active',
      machineId: 'row_crop_tractor_150',
      configuredAttachmentId: 'chisel_plow_12ft',
      operatorId: 'W-1',
    };
    const state: FarmState = { ...base, workOrders: [active] };
    const result = invoke('get_work_orders', state, {});
    expect(result.code).toBe('OK');
    const rows = result.data as readonly Record<string, unknown>[];
    expect(rows[0]?.['operatorQualified']).toBe(true);
    expect(rows[0]?.['operatorFatigue']).toBe(0);
    expect(rows[0]?.['daylightLegal']).toBe(true);
  });
});

void validateToolArgs;
