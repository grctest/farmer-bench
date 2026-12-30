/**
 * Fixed-seed job-wiring probe (prompt 53 stage 5): does the stop rule pause a
 * real dispatcher-booked spray order inside the scheduler, does resume
 * re-pause while the cutoff is still exceeded, and is the completion path
 * wired to settle a breach?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-job-wiring.seed1.ts
 */
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { runScheduler } from '../../../../src/farmbench/engine/scheduler/index.ts';
import {
  SEED,
  buildPlantedSession,
  withClock,
} from './spray-probe-helpers.ts';

const out: Record<string, unknown> = { seed: SEED };
const { run, session, fieldId } = await buildPlantedSession();

const day111 = withClock(session.run.state, 111);
const active = createSession({ ...run, state: day111 });
const created = await invokeTool(active, 'spray_field', {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
  mapRef: 'MAP-1',
  bufferM: 10,
  rateCardId: 'RC-1',
  readBack: { confirmed: true },
  stopRule: { windKphMax: 10, rainRisk: 0 },
  strict: true,
});
const booked = active.run.state;
const sprayOrder = booked.workOrders.find(
  (order) => order.operation === 'spray',
);
if (sprayOrder === undefined) throw new Error('spray order missing');

const firstPass = runScheduler(
  booked,
  4,
  booked.clock,
  undefined,
  run.catalog.crops,
  SEED,
  run.catalog.equipment,
);
const paused = firstPass.state.workOrders.find(
  (order) => order.id === sprayOrder.id,
);

out.schedulerPause = {
  createCode: created.code,
  queueReason: (created.data as Record<string, unknown>)?.queuedReason ?? null,
  status: paused?.status,
  pausedReason: paused?.pausedReason,
  stopRule: (paused?.effectData as { stopRule?: unknown } | undefined)
    ?.stopRule,
  effectCodes: firstPass.effects
    .filter((effect) => 'code' in effect)
    .map((effect) => (effect as { code: string }).code),
};

// Try to resume while the cutoff is still exceeded, then re-run the scheduler.
const resumeSession = createSession({ ...run, state: firstPass.state });
const resumed = await invokeTool(resumeSession, 'resume_work_order', {
  workOrderId: sprayOrder.id,
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-owner',
});
const afterResume = resumeSession.run.state;
const secondPass = runScheduler(
  afterResume,
  4,
  afterResume.clock,
  undefined,
  run.catalog.crops,
  SEED,
  run.catalog.equipment,
);
const repaused = secondPass.state.workOrders.find(
  (order) => order.id === sprayOrder.id,
);
out.resumeWhileBreached = {
  resumeCode: resumed.code,
  statusAfterResume:
    afterResume.workOrders.find((order) => order.id === sprayOrder.id)?.status ??
    null,
  pausedReasonAfterResume:
    afterResume.workOrders.find((order) => order.id === sprayOrder.id)
      ?.pausedReason ?? null,
  rePausedStatus: repaused?.status,
  rePausedReason: repaused?.pausedReason ?? null,
  secondPassStopEffects: secondPass.effects.filter(
    (effect) => 'code' in effect && effect.code === 'STOP_RULE_BREACHED',
  ).length,
};

console.log(JSON.stringify(out, null, 2));
