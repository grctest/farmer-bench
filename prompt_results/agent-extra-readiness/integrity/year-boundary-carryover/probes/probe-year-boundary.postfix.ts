/**
 * Post-fix fixed-seed (--seed 1) year-boundary carryover probe.
 *
 * Run:
 *   bun prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-year-boundary.postfix.ts
 *
 * Re-runs the audit's seed-1 boundary scenario against the fixed tree, using
 * an explicit `paused_kind: 'operator'` so the order stays paused across the
 * boundary (a reason-derived weather pause is auto-resumable after F3). The
 * output goes to /tmp so the original audit evidence under probes/*.seed1.out
 * is not rewritten.
 */
import { writeFileSync } from 'node:fs';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';
import { TOOL_REGISTRY } from '../../../../../src/farmbench/tools/registry.ts';
import {
  MACHINE_HOLD_DAYS,
  AUTO_CANCEL_PAUSED_DAYS,
  OVERDUE_BUMP_CAP,
  OVERDUE_AUTO_CANCEL_DAYS,
  pausedDays,
} from '../../../../../src/farmbench/engine/scheduler/carry-over.ts';

const seed = '1';
const out: Record<string, unknown> = { seed, fixtureDisclosure: [] as string[] };
function disclose(message: string): void {
  (out.fixtureDisclosure as string[]).push(message);
}

function clockOf(session: ReturnType<typeof createSession>) {
  const c = session.run.state.clock;
  return { yearIndex: c.yearIndex, day: c.day, phase: c.phase, ticks: c.ticks };
}

function orderSnapshot(
  session: ReturnType<typeof createSession>,
  id: string,
) {
  const order = session.run.state.workOrders.find((entry) => entry.id === id);
  if (order === undefined) return null;
  return {
    id: order.id,
    operation: order.operation,
    status: order.status,
    priority: order.priority,
    overdueBumps: order.overdueBumps ?? 0,
    dueDay: order.dueDay,
    dueYearIndex: order.dueYearIndex ?? null,
    pausedDay: order.pausedDay,
    pausedYearIndex: order.pausedYearIndex,
    pausedReason: order.pausedReason,
    machineId: order.machineId,
    operatorId: order.operatorId,
    stale: order.stale ?? false,
  };
}

function pauseObservation(
  observationData: Record<string, unknown>,
  id: string,
) {
  const carryover = observationData['carryover'] as
    | { orders?: readonly Record<string, unknown>[] }
    | undefined;
  return (
    carryover?.orders?.find((entry) => entry['id'] === id) ?? null
  );
}

function optionSnapshot(session: ReturnType<typeof createSession>) {
  const list = session.run.state.options?.positions ?? [];
  return list.map((entry) => ({
    id: entry.id,
    status: entry.status,
    expiresYearIndex: entry.expiresYearIndex,
    expiresDay: entry.expiresDay,
  }));
}

const run = await createRun({ seed });
const session = createSession(run, DEFAULT_CAPACITY_RESOURCES);

// ---- 1. Orientation -------------------------------------------------------
const toolNames = TOOL_REGISTRY.map((tool) => tool.name);
out.orientation = {
  seed,
  toolCount: toolNames.length,
  relevantTools: toolNames
    .filter((name) =>
      /(pause|resume|work_order|end_phase|observation)/i.test(name),
    )
    .sort(),
  constants: {
    MACHINE_HOLD_DAYS,
    AUTO_CANCEL_PAUSED_DAYS,
    OVERDUE_BUMP_CAP,
    OVERDUE_AUTO_CANCEL_DAYS,
  },
  initialClock: clockOf(session),
};

// ---- Fixture: place the clock at day 360 (year 0) -------------------------
// A full 355-day live run is impractical, so the clock is placed directly.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { yearIndex: 0, day: 360, phase: 'morning', ticks: 1436 },
  },
};
disclose(
  'clock fixture: state.clock set to yearIndex 0 / day 360 / morning before pausing',
);

// ---- 2. Pause a work order through the public tools ----------------------
const configure = await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
const startA = await invokeTool(session, 'start_work_order', {
  field_id: 'F-001',
  operation: 'till',
  acres: 1,
});
const orderAId = String((startA.data as Record<string, unknown>)['id']);
const activateA = await invokeTool(session, 'activate_work_order', {
  work_order_id: orderAId,
  machine_id: 'row_crop_tractor_150',
  operator_id: 'W-owner',
});
const pauseA = await invokeTool(session, 'pause_work_order', {
  work_order_id: orderAId,
  reason: 'weather',
  paused_kind: 'operator',
});

// ---- 3. Overdue order with a due date fixture ----------------------------
const startB = await invokeTool(session, 'start_work_order', {
  field_id: 'F-001',
  operation: 'till',
  acres: 1,
});
const orderBId = String((startB.data as Record<string, unknown>)['id']);
// start_work_order exposes no due_day argument, so the due date is stamped
// directly on the created order (due absolute day 357 = year 0 day 358).
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    workOrders: session.run.state.workOrders.map((order) =>
      order.id === orderBId
        ? { ...order, dueDay: 358, dueYearIndex: 0 }
        : order,
    ),
  },
};
disclose(
  'due-date fixture: WO-002 dueDay=358 dueYearIndex=0 set directly because start_work_order exposes no due_day argument',
);

// ---- 4. Lifecycle record fixture (option expiring in crop year 1) ---------
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    options: {
      ...(session.run.state.options ?? {}),
      positions: [
        {
          id: 'OPT-PROBE-1',
          underlyingCropId: 'corn',
          kind: 'call',
          side: 'long',
          quantity: 1,
          unit: 'bu',
          strikeCentsPerUnit: 500,
          premiumCentsPerUnit: 20,
          openedYearIndex: 0,
          openedDay: 360,
          expiresYearIndex: 1,
          expiresDay: 5,
          status: 'open',
        },
      ],
    },
  },
};
disclose(
  'lifecycle fixture: open long-call option OPT-PROBE-1 opened year 0 day 360, expiresYearIndex 1 / expiresDay 5 inserted into options.positions (settles at the year 1 day 5 Night pass if calendar-keyed ageing survives the boundary)',
);

out.setup = {
  configureCode: configure.code,
  startA: { code: startA.code, id: orderAId },
  activateA: activateA.code,
  pauseA: { code: pauseA.code },
  pausedOrderA: orderSnapshot(session, orderAId),
  overdueOrderB: orderSnapshot(session, orderBId),
  options: optionSnapshot(session),
};

// ---- 5. Cross the boundary with a 7-day sleep ----------------------------
const sleep1 = await invokeTool(session, 'end_phase', {
  wake_in_days: 7,
  interrupt: 'none',
});
const obs1 = await invokeTool(session, 'get_observation', {});
const obs1Data = (obs1.data ?? {}) as Record<string, unknown>;
const resumeA1 = await invokeTool(session, 'get_work_order_resume', {
  work_order_id: orderAId,
});
out.afterBoundary7Days = {
  sleepCode: sleep1.code,
  sleep: (sleep1.data as Record<string, unknown>)['sleep'] ?? null,
  clock: clockOf(session),
  orderA: orderSnapshot(session, orderAId),
  orderB: orderSnapshot(session, orderBId),
  observationOrderA: pauseObservation(obs1Data, orderAId),
  observationOrderB: pauseObservation(obs1Data, orderBId),
  resumeDecisionA: resumeA1.data,
  options: optionSnapshot(session),
  overdueNoticeCount: session.run.state.notices.filter(
    (notice) => notice.code === 'OVERDUE_ORDER',
  ).length,
};

// ---- 6. 14 more days: bumps stay capped, lifecycle expires ---------------
const sleep2 = await invokeTool(session, 'end_phase', {
  wake_in_days: 14,
  interrupt: 'none',
});
const obs2 = await invokeTool(session, 'get_observation', {});
const obs2Data = (obs2.data ?? {}) as Record<string, unknown>;
out.after14MoreDays = {
  sleepCode: sleep2.code,
  sleep: (sleep2.data as Record<string, unknown>)['sleep'] ?? null,
  clock: clockOf(session),
  orderA: orderSnapshot(session, orderAId),
  orderB: orderSnapshot(session, orderBId),
  observationOrderA: pauseObservation(obs2Data, orderAId),
  observationOrderB: pauseObservation(obs2Data, orderBId),
  options: optionSnapshot(session),
  optionNotices: session.run.state.notices
    .filter((notice) => notice.message.includes('OPT-PROBE-1'))
    .map((notice) => ({ code: notice.code, message: notice.message })),
};

// ---- 7. Past the 21-day TTL: paused order auto-cancels -------------------
const sleep3 = await invokeTool(session, 'end_phase', {
  wake_in_days: 2,
  interrupt: 'none',
});
const obs3 = await invokeTool(session, 'get_observation', {});
const obs3Data = (obs3.data ?? {}) as Record<string, unknown>;
out.afterTtlExpiry = {
  sleepCode: sleep3.code,
  sleep: (sleep3.data as Record<string, unknown>)['sleep'] ?? null,
  clock: clockOf(session),
  orderA: orderSnapshot(session, orderAId),
  orderB: orderSnapshot(session, orderBId),
  observationOrderA: pauseObservation(obs3Data, orderAId),
  observationOrderB: pauseObservation(obs3Data, orderBId),
  stalePausedNotices: session.run.state.notices
    .filter((notice) => notice.code === 'STALE_PAUSED_ORDER')
    .map((notice) => notice.message),
  overdueAutoCancelNotices: session.run.state.notices
    .filter(
      (notice) =>
        notice.code === 'OVERDUE_ORDER' && notice.message.includes('auto-cancelled'),
    )
    .map((notice) => notice.message),
  resumeAOnCancelled: (
    await invokeTool(session, 'get_work_order_resume', {
      work_order_id: orderAId,
    })
  ).data,
};

// ---- 8. Legacy/restored order without pausedYearIndex --------------------
// A restored order that carries pausedDay but no pausedYearIndex falls back to
// same-crop-year subtraction, which underflows after the boundary.
const legacyOrder = {
  id: 'WO-LEGACY',
  pausedDay: 360,
  pausedYearIndex: null,
};
out.legacyFallback = {
  atBoundaryYear1Day2: pausedDays(
    legacyOrder as never,
    2,
    1,
  ),
  withYearIndexSet: pausedDays(
    { ...legacyOrder, pausedYearIndex: 0 } as never,
    2,
    1,
  ),
};

const outputPath =
  '/workspace/farmer-bench/prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-year-boundary.postfix.out';
writeFileSync(outputPath, `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out, null, 2));
