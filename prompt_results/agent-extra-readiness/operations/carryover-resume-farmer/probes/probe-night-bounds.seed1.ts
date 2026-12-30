/** Seed-1 seeded scheduler-tick probe: machine hold, paused TTL, overdue caps and night auto-resume. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSchedulerSystem } from '../../../../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import type { SimClock } from '../../../../../src/farmbench/engine/clock.ts';

const baseRun = await createRun({ seed: '1' });
const base: FarmState = baseRun.state;
const scheduler = createSchedulerSystem({
  resources: { crew: 1, machines: 1, trucks: 1 },
});

const clockFor = (day: number): SimClock => ({
  yearIndex: 0,
  day,
  phase: 'night',
  ticks: (day - 1) * 4 + 3,
});

function makePaused(
  status: 'paused_weather' | 'paused_operator',
  pausedDay: number,
  extra: Partial<WorkOrderState> = {},
): WorkOrderState {
  const field = base.fields[0];
  if (field === undefined) throw new Error('seed-1 farm has no field');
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
    status,
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    pausedReason: status === 'paused_weather' ? 'field not trafficable' : 'operator',
    pausedDay,
    pausedYearIndex: 0,
    ...extra,
  } as WorkOrderState;
}

function tickAt(
  state: FarmState,
  day: number,
): { state: FarmState; order: WorkOrderState | undefined } {
  const out = scheduler.run(state, {
    seed: '1',
    completedClock: clockFor(day),
  });
  return {
    state: out,
    order: out.workOrders.find((o) => o.id === 'WO-PAUSED'),
  };
}

const result: Record<string, unknown> = { seed: '1' };

// A. Machine hold: release only after MACHINE_HOLD_DAYS (5) at the night pass.
{
  const state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [
      makePaused('paused_weather', 1, {
        resumeConditions: { min_soil_temp: 50 },
      }),
    ],
  };
  const atFive = tickAt(state, 6); // age 5
  const atSix = tickAt(state, 7); // age 6
  result.machineHold = {
    age5: {
      status: atFive.order?.status,
      machineId: atFive.order?.machineId,
      stale: (atFive.order as { stale?: boolean } | undefined)?.stale ?? null,
    },
    age6: {
      status: atSix.order?.status,
      machineId: atSix.order?.machineId,
      stale: (atSix.order as { stale?: boolean } | undefined)?.stale ?? null,
    },
  };
}

// B. Paused auto-cancel at exactly 21 days (isPastAutoCancelThreshold >= 21).
{
  const state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [
      makePaused('paused_weather', 1, {
        resumeConditions: { min_soil_temp: 50 },
      }),
    ],
  };
  const atTwenty = tickAt(state, 21); // age 20
  const ledgerBefore = atTwenty.state.ledger.postings.length;
  const atTwentyOne = tickAt(state, 22); // age 21
  result.pausedTtl = {
    ledgerPostingsBeforeCancel: ledgerBefore,
    ledgerPostingsAfterCancel: atTwentyOne.state.ledger.postings.length,
    age20: {
      status: atTwenty.order?.status,
      notices: atTwenty.state.notices
        .filter((n) => n.code === 'STALE_PAUSED_ORDER')
        .map((n) => n.message),
    },
    age21: {
      status: atTwentyOne.order?.status,
      pausedReason: atTwentyOne.order?.pausedReason,
      notices: atTwentyOne.state.notices
        .filter((n) => n.code === 'STALE_PAUSED_ORDER')
        .map((n) => n.message),
    },
  };
}

// C. Overdue bump cap and overdue auto-cancel horizon.
{
  const overdueOrder: WorkOrderState = {
    ...makePaused('paused_weather', 1),
    id: 'WO-PAUSED',
    status: 'queued',
    machineId: null,
    operatorId: null,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    dueDay: 1,
    dueYearIndex: 0,
  };
  let state: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [overdueOrder],
  };
  const nightly: Record<string, unknown>[] = [];
  for (let day = 3; day <= 23; day += 1) {
    const out = scheduler.run(state, {
      seed: '1',
      completedClock: clockFor(day),
    });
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
}

// D. Night auto-resume: weather pause resumes, operator pause holds.
{
  const weatherState: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [makePaused('paused_weather', 1)],
  };
  const weatherOut = tickAt(weatherState, 2);
  result.nightAutoResume = {
    weatherPause: {
      status: weatherOut.order?.status,
      operatorId: weatherOut.order?.operatorId,
    },
  };
  const operatorState: FarmState = {
    ...base,
    fields: base.fields.map((f) => ({ ...f, trafficable: true })),
    workOrders: [makePaused('paused_operator', 1)],
  };
  const operatorOut = tickAt(operatorState, 2);
  result.nightAutoResume = {
    ...(result.nightAutoResume as Record<string, unknown>),
    operatorPause: {
      status: operatorOut.order?.status,
      pausedReason: operatorOut.order?.pausedReason,
    },
  };
}

console.log(JSON.stringify(result, null, 2));
