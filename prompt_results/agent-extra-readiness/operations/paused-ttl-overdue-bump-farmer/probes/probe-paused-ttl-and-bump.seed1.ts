/** Seed-1 scheduler-tick probe: paused TTL boundary, overdue bump cap and overdue cancel horizon. */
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

const clockFor = (day: number): SimClock => ({
  yearIndex: 0,
  day,
  phase: 'night',
  ticks: (day - 1) * 4 + 3,
});

function baseOrder(extra: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    id: 'WO-PAUSED',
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
    pausedReason: 'operator',
    pausedDay: 10,
    pausedYearIndex: 0,
    ...extra,
  } as WorkOrderState;
}

function tickAt(
  state: FarmState,
  day: number,
): { state: FarmState; order: WorkOrderState | undefined } {
  const out = scheduler.run(state, { seed: '1', completedClock: clockFor(day) });
  return {
    state: out,
    order: out.workOrders.find((o) => o.id === 'WO-PAUSED'),
  };
}

const result: Record<string, unknown> = { seed: '1' };

// A. Paused TTL: no cancel at age 20, cancel at exactly age 21.
{
  const state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [baseOrder()],
  };
  const ageNineteen = tickAt(state, 29);
  const ageTwenty = tickAt(state, 30);
  const ageTwentyOne = tickAt(state, 31);
  result.pausedTtl = {
    age19: {
      status: ageNineteen.order?.status,
      staleNotice: ageNineteen.state.notices.filter(
        (n) => n.code === 'STALE_PAUSED_ORDER',
      ).length,
    },
    age20: {
      status: ageTwenty.order?.status,
      staleNotice: ageTwenty.state.notices.filter(
        (n) => n.code === 'STALE_PAUSED_ORDER',
      ).length,
    },
    age21: {
      status: ageTwentyOne.order?.status,
      pausedReason: ageTwentyOne.order?.pausedReason,
      staleNotices: ageTwentyOne.state.notices
        .filter((n) => n.code === 'STALE_PAUSED_ORDER')
        .map((n) => n.message),
    },
  };
}

// B. Overdue bump: one priority point per Night until OVERDUE_BUMP_CAP (7),
// then held; auto-cancel only after OVERDUE_AUTO_CANCEL_DAYS (21) full overdue days.
{
  const overdueOrder: WorkOrderState = baseOrder({
    status: 'queued',
    machineId: null,
    operatorId: null,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    dueDay: 1,
    dueYearIndex: 0,
  });
  let state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [overdueOrder],
  };
  const nightly: Record<string, unknown>[] = [];
  for (let day = 2; day <= 24; day += 1) {
    const out = scheduler.run(state, { seed: '1', completedClock: clockFor(day) });
    state = out;
    const order = out.workOrders.find((o) => o.id === 'WO-PAUSED');
    nightly.push({
      day,
      overdueDays: day - 1,
      status: order?.status,
      priority: order?.priority,
      overdueBumps: (order as { overdueBumps?: number } | undefined)?.overdueBumps ?? null,
    });
  }
  result.overdue = nightly;
  result.overdueSummary = {
    firstBump: nightly.find((row) => Number(row.overdueBumps) > 0) ?? null,
    reachesCap: nightly.filter((row) => row.overdueBumps === 7)[0] ?? null,
    stillQueuedAtOverdueDay21: nightly.find((row) => row.overdueDays === 21) ?? null,
    cancelledAt: nightly.find((row) => row.status === 'cancelled') ?? null,
  };
}

// C. Read path: autoResumeDecision agrees with the Night boundary.
{
  const paused = baseOrder({ pausedDay: 10 });
  const atAge20 = {
    currentDay: 30,
    currentYearIndex: 0,
    windowOpen: true,
    operatorAvailable: true,
  };
  const atAge21 = { ...atAge20, currentDay: 31 };
  const decide = async () => {
    const { autoResumeDecision } = await import(
      '../../../../../src/farmbench/engine/scheduler/carry-over.ts'
    );
    return {
      age20: autoResumeDecision(paused, atAge20),
      age21: autoResumeDecision(paused, atAge21),
    };
  };
  result.autoResumeDecisionReadPath = await decide();
}

console.log(JSON.stringify(result, null, 2));
