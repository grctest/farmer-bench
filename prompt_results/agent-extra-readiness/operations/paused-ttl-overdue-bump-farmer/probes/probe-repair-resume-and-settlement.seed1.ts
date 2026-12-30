/** Seed-1 engine-tick probe: repair-completion resume bypass and cancel settlement. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createMachinerySystem } from '../../../../../src/farmbench/engine/machinery-system.ts';
import { createSchedulerSystem } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  autoResumeDecision,
  OVERDUE_AUTO_CANCEL_DAYS,
} from '../../../../../src/farmbench/engine/scheduler/carry-over.ts';
import type { WorkOrderState } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import type { SimClock } from '../../../../../src/farmbench/engine/clock.ts';

const baseRun = await createRun({ seed: '1' });
const base: FarmState = baseRun.state;
const field = base.fields[0];
if (field === undefined) throw new Error('seed-1 farm has no field');

const morningClock: SimClock = {
  yearIndex: 0,
  day: 30,
  phase: 'morning',
  ticks: 116,
};
const nightClock = (day: number): SimClock => ({
  yearIndex: 0,
  day,
  phase: 'night',
  ticks: (day - 1) * 4 + 3,
});

function pausedOrder(extra: Partial<WorkOrderState> = {}): WorkOrderState {
  const order = {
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
    ...extra,
  } as WorkOrderState;
  return order;
}

function withBrokenMachine(
  state: FarmState,
  repairResumeWorkOrderIds: string[],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((f) => ({ ...f, trafficable: true })),
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((m) =>
        m.machineId === 'grain_truck_25t'
          ? {
              ...m,
              outOfService: true,
              readyTick: morningClock.ticks,
              repairResumeWorkOrderIds,
            }
          : m,
      ),
    },
  } as FarmState;
}

const result: Record<string, unknown> = { seed: '1' };
const machinery = createMachinerySystem();
const observed = {
  soilTempC: 10,
  soilMoistureMm: 20,
  windMps: 1,
  rainNextTicks: 0,
};

// A. Order past the paused TTL: the shared decision cancels it, repair resumes it.
{
  const order = pausedOrder({ pausedDay: 1 });
  const state = withBrokenMachine(
    { ...base, workOrders: [order] },
    [order.id],
  );
  const decision = autoResumeDecision(order, {
    currentDay: 30,
    currentYearIndex: 0,
    windowOpen: true,
    operatorAvailable: true,
    observed,
  });
  const after = machinery.run(state, {
    seed: '1',
    completedClock: morningClock,
  });
  const resumed = after.workOrders.find((o) => o.id === order.id);
  result.pastTtl = {
    decision,
    statusAfterRepairTick: resumed?.status,
    pausedDayAfter: resumed?.pausedDay,
    pausedReasonAfter: resumed?.pausedReason,
    operatorIdAfter: resumed?.operatorId,
  };
}

// B. Non-breakdown operator pause inside the TTL with an unmet gate: repair
// resumes it anyway, even though autoResumeDecision holds it.
{
  const order = pausedOrder({
    pausedReason: 'operator',
    pausedDay: 25,
    resumeConditions: { wind_below: 0.5 },
  });
  const state = withBrokenMachine(
    { ...base, workOrders: [order] },
    [order.id],
  );
  const decision = autoResumeDecision(order, {
    currentDay: 30,
    currentYearIndex: 0,
    windowOpen: true,
    operatorAvailable: true,
    allowOperatorResume: true,
    observed: { ...observed, windMps: 4 },
  });
  const after = machinery.run(state, {
    seed: '1',
    completedClock: morningClock,
  });
  const resumed = after.workOrders.find((o) => o.id === order.id);
  result.inTtlUnmetGate = {
    decision,
    statusAfterRepairTick: resumed?.status,
    pausedReasonAfter: resumed?.pausedReason,
  };
}

// C. Cancellation settlement: TTL cancel and overdue cancel post no ledger row.
{
  const scheduler = createSchedulerSystem({
    resources: { crew: 1, machines: 1, trucks: 1 },
  });
  const ttlState: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [pausedOrder({ id: 'WO-TTL', pausedDay: 10 })],
  };
  const ttlOut = scheduler.run(ttlState, {
    seed: '1',
    completedClock: nightClock(31),
  });
  const ttlOrder = ttlOut.workOrders.find((o) => o.id === 'WO-TTL');

  const overdueState: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [
      pausedOrder({
        id: 'WO-OVERDUE',
        status: 'queued',
        machineId: null,
        operatorId: null,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        dueDay: 1,
        dueYearIndex: 0,
      }),
    ],
  };
  const overdueOut = scheduler.run(overdueState, {
    seed: '1',
    completedClock: nightClock(1 + OVERDUE_AUTO_CANCEL_DAYS + 1),
  });
  const overdueOrder = overdueOut.workOrders.find(
    (o) => o.id === 'WO-OVERDUE',
  );
  result.settlement = {
    ttlCancel: {
      status: ttlOrder?.status,
      pausedReason: ttlOrder?.pausedReason,
      ledgerBefore: ttlState.ledger.postings.length,
      ledgerAfter: ttlOut.ledger.postings.length,
    },
    overdueCancel: {
      status: overdueOrder?.status,
      pausedReason: overdueOrder?.pausedReason,
      ledgerBefore: overdueState.ledger.postings.length,
      ledgerAfter: overdueOut.ledger.postings.length,
      notice: overdueOut.notices
        .filter((n) => n.code === 'OVERDUE_ORDER')
        .map((n) => n.message),
    },
  };
}

console.log(JSON.stringify(result, null, 2));
