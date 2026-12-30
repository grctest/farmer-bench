/** Seed-1 public-dispatcher probe: pause -> orientation -> gates -> resume -> TTL cancel. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
type Rec = Record<string, unknown>;

const run = await createRun({ seed: '1' });
const session: Session = createSession(run);

const out: Rec = { seed: '1', steps: [] as Rec[] };
const steps = out.steps as Rec[];
const record = async (tool: string, args: Rec) => {
  const result = await invokeTool(session, tool, args);
  steps.push({ tool, args, code: result.code, data: result.data });
  return result;
};
const setDay = (day: number) => {
  const state = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...state,
      clock: { ...state.clock, day, phase: 'evening', ticks: (day - 1) * 4 + 2 },
    },
  };
};

// 1. Create and activate an order on the public surface.
const started = await record('start_work_order', {
  operation: 'haul',
  fieldId: 'F-001',
  acres: 20,
});
const workOrderId = (started.data as Rec).id as string;
await record('activate_work_order', {
  workOrderId,
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});

// 2. Pause creation: weather reason becomes an operator pause.
const paused = await record('pause_work_order', {
  workOrderId,
  reason: 'storm warning',
});
out.pauseCreation = {
  status: (paused.data as Rec).status,
  pausedReason: (paused.data as Rec).pausedReason,
  pausedDay: (paused.data as Rec).pausedDay,
  pausedYearIndex: (paused.data as Rec).pausedYearIndex,
};

// 3. Orientation: resume read, observation carryover and work-order list.
const resumeRead = await record('get_work_order_resume', { workOrderId });
out.resumeRead = resumeRead.data;

await record('set_resume_conditions', {
  workOrderId,
  conditions: { min_soil_temp: 50, wind_below: 0.5 },
});

const observation = await record('get_observation', {});
const carryover = (observation.data as Rec).carryover as Rec | undefined;
const carryoverOrder = (carryover?.orders as Rec[] | undefined)?.[0] ?? null;
out.carryoverObservation = carryoverOrder;
out.carryoverFields = {
  hasPausedDays: carryoverOrder !== null && 'pausedDays' in carryoverOrder,
  hasOverdueDays: carryoverOrder !== null && 'overdueDays' in carryoverOrder,
  hasBumpCap: carryoverOrder !== null && 'bumpCap' in carryoverOrder,
  hasAutoCancelDays:
    carryoverOrder !== null && 'autoCancelDays' in carryoverOrder,
  hasResumeConditions:
    carryoverOrder !== null && 'resumeConditions' in carryoverOrder,
  hasDaysUntilCancel:
    carryoverOrder !== null &&
    ('daysUntilPausedCancel' in carryoverOrder ||
      'daysUntilOverdueCancel' in carryoverOrder),
};

const obsOrders = ((observation.data as Rec).workOrders as Rec[] | undefined) ?? [];
const obsOrder = obsOrders.find((row) => row.id === workOrderId) ?? null;
out.observationWorkOrderFields = {
  hasOverdueBumps: obsOrder !== null && 'overdueBumps' in obsOrder,
  hasBumpCap: obsOrder !== null && 'bumpCap' in obsOrder,
  hasBumpsRemaining: obsOrder !== null && 'bumpsRemaining' in obsOrder,
  hasNextBumpPriority: obsOrder !== null && 'nextBumpPriority' in obsOrder,
  hasBasePriority: obsOrder !== null && 'basePriority' in obsOrder,
  hasPausedDay: obsOrder !== null && 'pausedDay' in obsOrder,
  hasPausedDays: obsOrder !== null && 'pausedDays' in obsOrder,
  hasOverdueDays: obsOrder !== null && 'overdueDays' in obsOrder,
};

const listed = await record('get_work_orders', {});
const listedOrder = (listed.data as Rec[]).find((row) => row.id === workOrderId);
out.workOrderListFields = {
  hasPausedDay: listedOrder !== null && 'pausedDay' in (listedOrder as Rec),
  hasPausedYearIndex:
    listedOrder !== null && 'pausedYearIndex' in (listedOrder as Rec),
  hasResumeConditions:
    listedOrder !== null && 'resumeConditions' in (listedOrder as Rec),
  hasPausedDays: listedOrder !== null && 'pausedDays' in (listedOrder as Rec),
  hasOverdueDays: listedOrder !== null && 'overdueDays' in (listedOrder as Rec),
  hasOverdueBumps:
    listedOrder !== null && 'overdueBumps' in (listedOrder as Rec),
  hasBumpCap: listedOrder !== null && 'bumpCap' in (listedOrder as Rec),
  hasBumpsRemaining:
    listedOrder !== null && 'bumpsRemaining' in (listedOrder as Rec),
  hasNextBumpPriority:
    listedOrder !== null && 'nextBumpPriority' in (listedOrder as Rec),
};

// 4. Unmet gate holds on read and on mutate.
out.gateRead = (await record('get_work_order_resume', { workOrderId })).data;
const blockedResume = await record('resume_work_order', {
  workOrderId,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});
out.blockedResume = { code: blockedResume.code, data: blockedResume.data };

// 5. Clear gate and resume; paused counters reset.
await record('set_resume_conditions', { workOrderId, action: 'clear' });
out.clearedRead = (await record('get_work_order_resume', { workOrderId })).data;
const resumed = await record('resume_work_order', {
  workOrderId,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});
out.resumeResult = { code: resumed.code, status: (resumed.data as Rec).order };
out.resumeTelemetry =
  (session.run.state.extendedSystems as Rec | undefined)?.resumeTelemetry ??
  null;

// 6. Resume gates accepted on an active (non-paused) order.
const activeGate = await record('set_resume_conditions', {
  workOrderId,
  conditions: { min_soil_temp: 10 },
});
out.gateOnActiveOrder = { code: activeGate.code, data: activeGate.data };
await record('set_resume_conditions', { workOrderId, action: 'clear' });

// 7. TTL boundary on the read and mutate paths (simulated elapsed days).
await record('pause_work_order', { workOrderId, reason: 'operator' });
const ledgerBefore = session.run.state.ledger.postings.length;
setDay(21); // paused day 1 -> age 20
out.age20Read = (await record('get_work_order_resume', { workOrderId })).data;
setDay(22); // paused day 1 -> age 21
out.age21Read = (await record('get_work_order_resume', { workOrderId })).data;
const ttlResume = await record('resume_work_order', {
  workOrderId,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});
out.age21Mutate = {
  code: ttlResume.code,
  data: ttlResume.data,
  statusAfter: session.run.state.workOrders.find((o) => o.id === workOrderId)
    ?.status,
  ledgerPostingsBefore: ledgerBefore,
  ledgerPostingsAfter: session.run.state.ledger.postings.length,
};

console.log(JSON.stringify(out, null, 2));
