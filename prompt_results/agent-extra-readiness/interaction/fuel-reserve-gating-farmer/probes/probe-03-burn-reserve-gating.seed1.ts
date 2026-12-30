/**
 * Fixed-seed (seed=1) probe: real per-operation tank draw, reserve floor,
 * pre-flight fuel gate and the dry-tank work-order pause.
 *
 * State injections are disclosed in each scenario: tank litres and condition
 * are set so a single phase reaches the gate under test, and every reading
 * comes from a public tool call.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/probes/probe-03-burn-reserve-gating.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const TRACTOR = 'row_crop_tractor_150';
const ATTACH = 'field_cultivator_15ft';
const FIELD = 'F-001';

function sessionWithTank(tankL: number, condition = 100) {
  const st = structuredClone(base.state);
  st.machinery = {
    machines: st.machinery.machines.map((m) =>
      m.machineId === TRACTOR ? { ...m, fuelTankL: tankL, condition } : m,
    ),
  };
  return createSession({ ...base, state: st });
}

async function startAndActivate(session: Awaited<ReturnType<typeof createSession>>) {
  const start = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: FIELD,
    acres: 40,
  });
  const id = (start.data as Record<string, unknown>)['id'] as string;
  const activate = await invokeTool(session, 'activate_work_order', {
    id,
    machineId: TRACTOR,
    attachmentId: ATTACH,
    operatorId: 'W-owner',
  });
  return { id, start, activate };
}

function tankOf(session: Awaited<ReturnType<typeof createSession>>) {
  return session.run.state.machinery.machines.find(
    (m) => m.machineId === TRACTOR,
  )?.fuelTankL;
}

// ---- A. Dry tank: activation is refused with FUEL_EMPTY, then refuel lifts it
const dry = sessionWithTank(0);
const dryStart = await startAndActivate(dry);
const dryRefuel = await invokeTool(dry, 'refuel', {
  machineId: TRACTOR,
  litres: 100,
  source: 'yard',
});
const dryActivateAfterRefuel = await invokeTool(dry, 'activate_work_order', {
  id: dryStart.id,
  machineId: TRACTOR,
  attachmentId: ATTACH,
  operatorId: 'W-owner',
});

// ---- B. Pre-flight gate: tank above reserve but below first-session burn
const thin = sessionWithTank(6);
const thinStart = await startAndActivate(thin);

// ---- C. Mid-order dry: tank covers the first session, runs to the 5 L floor
const run = sessionWithTank(25);
const runStart = await startAndActivate(run);
const runEnd = await invokeTool(run, 'end_phase', {});
const runOrder = run.run.state.workOrders.find((o) => o.id === runStart.id);
const runTank = tankOf(run);
const runNotices = run.run.state.notices
  .filter((n) => /FUEL/.test(String(n.code ?? '')))
  .map((n) => ({ code: n.code, message: n.message }));
const resumeView = await invokeTool(run, 'get_work_order_resume', {
  workOrderId: runStart.id,
});
const reActivate = await invokeTool(run, 'activate_work_order', {
  id: runStart.id,
  machineId: TRACTOR,
  attachmentId: ATTACH,
  operatorId: 'W-owner',
});
const resumeWorkOrder = await invokeTool(run, 'resume_work_order', {
  workOrderId: runStart.id,
  machineId: TRACTOR,
  operatorId: 'W-owner',
});
const statusAfterResume = run.run.state.workOrders.find(
  (o) => o.id === runStart.id,
)?.status;
const endAfterResume = await invokeTool(run, 'end_phase', {});
const orderAfterResumeTick = run.run.state.workOrders.find(
  (o) => o.id === runStart.id,
);

// ---- D. Real burn rate: measure litres drawn against machineFuelBurnL inputs
const burn = sessionWithTank(250);
const burnStart = await startAndActivate(burn);
await invokeTool(burn, 'end_phase', {});
const burnOrder = burn.run.state.workOrders.find((o) => o.id === burnStart.id);
const burnTank = tankOf(burn);
const burnHours = burnOrder?.lastProgressHours ?? 0;
const burnLitres = 250 - (burnTank ?? 250);
const catalogRow = catalog.equipment.machines.find((m) => m.id === TRACTOR);
const rateLPerHour = catalogRow?.fuel_l_per_hour ?? null;
const impliedUplift =
  rateLPerHour === null || burnHours <= 0
    ? null
    : Math.round(((burnLitres / (burnHours * rateLPerHour)) - 1) * 10000) / 10000;

console.log(
  JSON.stringify(
    {
      seed,
      dryTankActivation: {
        startCode: dryStart.start.code,
        activateCode: dryStart.activate.code,
        activateData: dryStart.activate.data,
        refuelCode: dryRefuel.code,
        refuelData: dryRefuel.data,
        activateAfterRefuelCode: dryActivateAfterRefuel.code,
      },
      preflightReserveGate: {
        activateCode: thinStart.activate.code,
        activateData: thinStart.activate.data,
      },
      midOrderDry: {
        activateCode: runStart.activate.code,
        endPhaseCode: runEnd.code,
        orderStatus: runOrder?.status,
        pausedReason: runOrder?.pausedReason,
        progressPct: runOrder?.progressPct,
        tankAfter: runTank,
        notices: runNotices,
        resumeView: { code: resumeView.code, data: resumeView.data },
        reActivateCode: reActivate.code,
        reActivateData: reActivate.data,
        resumeWorkOrderCode: resumeWorkOrder.code,
        statusAfterResumeWorkOrder: statusAfterResume,
        endPhaseAfterResumeCode: endAfterResume.code,
        statusAfterResumeTick: orderAfterResumeTick?.status,
        pausedReasonAfterResumeTick: orderAfterResumeTick?.pausedReason,
      },
      burnMeasurement: {
        activateCode: burnStart.activate.code,
        orderStatus: burnOrder?.status,
        progressPct: burnOrder?.progressPct,
        lastProgressHours: burnHours,
        tankBefore: 250,
        tankAfter: burnTank,
        litresBurned: Math.round(burnLitres * 100) / 100,
        catalogFuelRateLPerHour: rateLPerHour,
        impliedUpliftOverHoursTimesRate: impliedUplift,
      },
    },
    null,
    2,
  ),
);
