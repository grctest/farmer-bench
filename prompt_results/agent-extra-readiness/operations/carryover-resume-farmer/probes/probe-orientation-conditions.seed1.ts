/** Seed-1 dispatcher probe: orientation, resume conditions, gate check and manual resume. */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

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

// 1. Create an active order on the public surface (haul binds the grain truck).
const started = await record('start_work_order', {
  operation: 'haul',
  fieldId: 'F-001',
  acres: 20,
});
const wo = (started.data as Rec).id as string;

await record('activate_work_order', {
  workOrderId: wo,
  machineId: 'grain_truck_25t',
  operatorId: 'W-owner',
});

// 2. Pause the active order with a weather reason and inspect the pause kind.
const paused = await record('pause_work_order', {
  workOrderId: wo,
  reason: 'storm warning',
});
out.pausedStatusAfterWeatherReason = (paused.data as Rec).status;
out.pausedReason = (paused.data as Rec).pausedReason;

// 3. Attach an impossible resume gate.
const setGate = await record('set_resume_conditions', {
  workOrderId: wo,
  conditions: { min_soil_temp: 50, wind_below: 0.5 },
});
out.gateEcho = (setGate.data as Rec).resumeConditions;

// 4. Orientation: work-order read and observation carry-over view.
const listed = await record('get_work_orders', {});
const orderView = (listed.data as Rec[]).find((o) => o.id === wo);
out.workOrderOrientation = orderView;

const obs = await record('get_observation', {});
const carry = (obs.data as Rec).carryover;
out.carryoverObservation = carry;
out.carryoverHasResumeConditions =
  carry !== undefined && JSON.stringify(carry).includes('resumeConditions');

// 5. Condition check: unmet gate must hold.
const gateCheck = await record('get_work_order_resume', { workOrderId: wo });
out.gateDecision = gateCheck.data;

// 6. Manual resume with unmet gate must not bind.
const resumeBlocked = await record('resume_work_order', {
  workOrderId: wo,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});
out.resumeWithUnmetGate = {
  code: resumeBlocked.code,
  data: resumeBlocked.data,
};

// 7. Clear the gate and re-check: it should now be eligible to resume.
await record('set_resume_conditions', { workOrderId: wo, action: 'clear' });
const cleared = await record('get_work_order_resume', { workOrderId: wo });
out.gateDecisionAfterClear = cleared.data;

// 8. Manual resume now succeeds and is counted in telemetry.
const resumed = await record('resume_work_order', {
  workOrderId: wo,
  operatorId: 'W-owner',
  machineId: 'grain_truck_25t',
});
out.resumeAfterClear = { code: resumed.code };
out.resumeTelemetry =
  (session.run.state.extendedSystems as Rec | undefined)?.resumeTelemetry ?? null;
out.finalStatus = session.run.state.workOrders.find((o) => o.id === wo)?.status;

console.log(JSON.stringify(out, null, 2));
