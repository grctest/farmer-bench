/** Seed-1 scheduler-tick probe: breakdown and operator-gap pauses start a running TTL clock. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSchedulerSystem } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import type { SimClock } from '../../../../../src/farmbench/engine/clock.ts';

const baseRun = await createRun({ seed: '1' });
const base: FarmState = baseRun.state;
const field = base.fields[0];
if (field === undefined) throw new Error('seed-1 farm has no field');
const scheduler = createSchedulerSystem({
  resources: { crew: 1, machines: 1, trucks: 1 },
});
const clock: SimClock = {
  yearIndex: 0,
  day: 10,
  phase: 'morning',
  ticks: (10 - 1) * 4,
};

function activeOrder(extra: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    id: 'WO-ACTIVE',
    operation: 'till',
    fieldId: field.id,
    acres: 10,
    enterpriseId: field.id,
    domain: 'crop',
    machineId: 'utility_tractor_75',
    operatorId: 'W-owner',
    priority: 0,
    dueDay: null,
    createdTick: 0,
    status: 'active',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    lastProgressTick: clock.ticks,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...extra,
  } as WorkOrderState;
}

const result: Record<string, unknown> = { seed: '1' };

// A. Out-of-service machine pauses the active order and stamps the clock.
{
  const state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [activeOrder()],
    machinery: {
      ...base.machinery,
      machines: base.machinery.machines.map((m) =>
        m.machineId === 'utility_tractor_75'
          ? { ...m, outOfService: true }
          : m,
      ),
    },
  } as FarmState;
  const out = scheduler.run(state, {
    seed: '1',
    completedClock: clock,
  });
  const order = out.workOrders.find((o) => o.id === 'WO-ACTIVE');
  result.machinePause = {
    status: order?.status,
    pausedReason: order?.pausedReason,
    pausedDay: order?.pausedDay,
    pausedYearIndex: order?.pausedYearIndex,
    notices: out.notices.map((n) => n.code).filter((c) => c === 'WORK_ORDER_PAUSED'),
  };
}

// B. Exhausted owner pauses the active order and stamps the clock.
{
  const state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [activeOrder()],
    extendedSystems: {
      ...base.extendedSystems,
      wellbeing: {
        ...(base.extendedSystems?.wellbeing ?? {
          fatigue: 0,
          workedHoursToday: 0,
        }),
        fatigue: 95,
      },
    },
  } as FarmState;
  const out = scheduler.run(state, {
    seed: '1',
    completedClock: clock,
  });
  const order = out.workOrders.find((o) => o.id === 'WO-ACTIVE');
  result.operatorGapPause = {
    status: order?.status,
    pausedReason: order?.pausedReason,
    pausedDay: order?.pausedDay,
    pausedYearIndex: order?.pausedYearIndex,
  };
}

console.log(JSON.stringify(result, null, 2));
