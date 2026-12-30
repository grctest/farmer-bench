/** Seed-1 engine-tick probe: repair-completion resume bypasses autoResumeDecision. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createMachinerySystem } from '../../../../../src/farmbench/engine/machinery-system.ts';
import { autoResumeDecision } from '../../../../../src/farmbench/engine/scheduler/carry-over.ts';
import type { WorkOrderState } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import type { SimClock } from '../../../../../src/farmbench/engine/clock.ts';

const baseRun = await createRun({ seed: '1' });
const base: FarmState = baseRun.state;
const field = base.fields[0];
if (field === undefined) throw new Error('seed-1 farm has no field');

const clock: SimClock = { yearIndex: 0, day: 30, phase: 'morning', ticks: 116 };
const order: WorkOrderState = {
  id: 'WO-REPAIR',
  operation: 'haul',
  fieldId: field.id,
  acres: 10,
  enterpriseId: field.id,
  domain: 'crop',
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
  priority: 0,
  dueDay: null,
  createdTick: 0,
  status: 'paused_operator',
  progressPct: 0,
  totalDistanceKm: 0,
  remainingDistanceKm: 0,
  areaRateAcH: 10,
  startedTick: 0,
  pausedReason: 'machine breakdown',
  pausedDay: 1,
  pausedYearIndex: 0,
  resumeConditions: { min_soil_temp: 50 },
} as WorkOrderState;

const state: FarmState = {
  ...base,
  fields: base.fields.map((f) => ({ ...f, trafficable: true })),
  workOrders: [order],
  machinery: {
    ...base.machinery,
    machines: base.machinery.machines.map((m) =>
      m.machineId === 'grain_truck_25t'
        ? {
            ...m,
            outOfService: true,
            readyTick: 116,
            repairResumeWorkOrderIds: ['WO-REPAIR'],
          }
        : m,
    ),
  },
} as FarmState;

// What the bounded resume decision says for this order at day 30.
const decision = autoResumeDecision(order, {
  currentDay: 30,
  currentYearIndex: 0,
  windowOpen: true,
  operatorAvailable: true,
  observed: {
    soilTempC: 10,
    soilMoistureMm: 20,
    windMps: 1,
    rainNextTicks: 0,
  },
});

// What the machinery tick actually does on the repair completion.
const machinery = createMachinerySystem();
const after = machinery.run(state, { seed: '1', completedClock: clock });
const resumedOrder = after.workOrders.find((o) => o.id === 'WO-REPAIR');

console.log(
  JSON.stringify(
    {
      seed: '1',
      day: 30,
      autoResumeDecisionBeforeTick: decision,
      orderAfterRepairTick: {
        status: resumedOrder?.status,
        machineId: resumedOrder?.machineId,
        operatorId: resumedOrder?.operatorId,
        pausedDay: resumedOrder?.pausedDay,
        pausedReason: resumedOrder?.pausedReason,
        resumeConditions: resumedOrder?.resumeConditions,
      },
      machineAfterTick: after.machinery.machines.find(
        (m) => m.machineId === 'grain_truck_25t',
      ),
    },
    null,
    2,
  ),
);
