/** Seed-1 scheduler-tick probe: Night auto-resume ignores the cached work-window gate. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSchedulerSystem } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import { workWindowGate } from '../../../../../src/farmbench/engine/work-windows.ts';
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
const nightClock: SimClock = { yearIndex: 0, day: 2, phase: 'night', ticks: 7 };

const order: WorkOrderState = {
  id: 'WO-WEATHER',
  operation: 'haul',
  fieldId: field.id,
  acres: 10,
  enterpriseId: field.id,
  domain: 'crop',
  machineId: 'grain_truck_25t',
  operatorId: null,
  priority: 0,
  dueDay: null,
  createdTick: 0,
  status: 'paused_weather',
  progressPct: 0,
  totalDistanceKm: 0,
  remainingDistanceKm: 0,
  areaRateAcH: 10,
  startedTick: 0,
  pausedReason: 'weather',
  pausedDay: 1,
  pausedYearIndex: 0,
} as WorkOrderState;

const state: FarmState = {
  ...base,
  fields: base.fields.map((f) => ({ ...f, trafficable: true })),
  workOrders: [order],
  extendedSystems: {
    ...base.extendedSystems,
    workWindow: {
      today: {
        yearIndex: 0,
        day: 2,
        smokeIndex: 80,
        lightningWindow: false,
        restartDelayHours: 4,
      },
    },
  },
} as FarmState;

const gate = workWindowGate(state, 'outdoor');
const out = scheduler.run(state, { seed: '1', completedClock: nightClock });
const after = out.workOrders.find((o) => o.id === order.id);

console.log(
  JSON.stringify(
    {
      seed: '1',
      workWindowGate: gate,
      orderAfterNightTick: {
        status: after?.status,
        operatorId: after?.operatorId,
        pausedReason: after?.pausedReason,
      },
    },
    null,
    2,
  ),
);
