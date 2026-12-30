/**
 * Fixed-seed (--seed 1) read-path probe for the paused-order TTL across the
 * crop-year boundary.
 *
 * Run:
 *   bun prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-resume-read.seed1.ts
 *
 * Uses a disclosed clock fixture (year 0 day 360 -> year 1 day 16) and the
 * public scheduler read/write tools only; no day is simulated.
 */
import { writeFileSync } from 'node:fs';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../../../src/farmbench/engine/scheduler/capacity.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const session = createSession(run, DEFAULT_CAPACITY_RESOURCES);

function clock() {
  const c = session.run.state.clock;
  return { yearIndex: c.yearIndex, day: c.day, phase: c.phase };
}

// Fixture: day 360 of year 0.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { yearIndex: 0, day: 360, phase: 'morning', ticks: 1436 },
  },
};

await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
const started = await invokeTool(session, 'start_work_order', {
  field_id: 'F-001',
  operation: 'till',
  acres: 1,
});
const orderId = String((started.data as Record<string, unknown>)['id']);
await invokeTool(session, 'activate_work_order', {
  work_order_id: orderId,
  machine_id: 'row_crop_tractor_150',
  operator_id: 'W-owner',
});
const paused = await invokeTool(session, 'pause_work_order', {
  work_order_id: orderId,
  reason: 'operator',
});
const pausedOrder = session.run.state.workOrders.find((o) => o.id === orderId);

// Fixture: jump to year 1 day 16 (21 days after the day-360 pause).
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { yearIndex: 1, day: 16, phase: 'evening', ticks: 1522 },
  },
};

const readBack = await invokeTool(session, 'get_work_order_resume', {
  work_order_id: orderId,
});
const nightPlan = await invokeTool(session, 'get_night_resume_plan', {});
const resume = await invokeTool(session, 'resume_work_order', {
  work_order_id: orderId,
  machine_id: 'row_crop_tractor_150',
  operator_id: 'W-owner',
});
const afterResume = session.run.state.workOrders.find((o) => o.id === orderId);

out.orientation = {
  pauseCode: paused.code,
  pausedOrder: {
    id: pausedOrder?.id,
    status: pausedOrder?.status,
    pausedDay: pausedOrder?.pausedDay,
    pausedYearIndex: pausedOrder?.pausedYearIndex,
    machineId: pausedOrder?.machineId,
  },
  clockAfterJump: clock(),
};
out.readBack = readBack.data;
out.nightPlan = nightPlan.data;
out.resumeAttempt = {
  code: resume.code,
  data: resume.data,
  orderStatus: afterResume?.status,
  orderPausedReason: afterResume?.pausedReason,
  orderMachineId: afterResume?.machineId,
};

const outputPath =
  '/workspace/farmer-bench/prompt_results/agent-extra-readiness/integrity/year-boundary-carryover/probes/probe-resume-read.seed1.out';
writeFileSync(outputPath, `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out, null, 2));
