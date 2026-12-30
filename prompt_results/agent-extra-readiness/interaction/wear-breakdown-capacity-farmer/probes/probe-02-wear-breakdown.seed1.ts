/**
 * Fixed-seed (seed=1) probe 02: wear, breakdown, grounding and capacity rebinding.
 *
 * Uses only the public dispatcher tools for testimony, with a deterministic
 * state injection (readyTick/condition) to reach the end-state without waiting
 * full calendar days (documented in verification.md).
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-02-wear-breakdown.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const base = await createRun({ seed: '1', catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

function cap(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const d = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    code: envelope.code,
    machines: d.machines,
    schedulableMachines: d.schedulableMachines,
    boundMachines: d.boundMachines,
  };
}
function repairsDebits(state: typeof session.run.state) {
  let total = 0;
  const rows: Array<{ memo: string; cents: number }> = [];
  for (const p of state.ledger.postings) {
    let cents = 0;
    for (const e of p.entries) {
      if (e.accountId === 'repairs' && e.direction === 'debit') cents += e.amountCents;
    }
    if (cents > 0) {
      total += cents;
      rows.push({ memo: p.memo, cents });
    }
  }
  return { total, rows };
}
const machineRow = (state: typeof session.run.state, id: string) => {
  const m = state.machinery.machines.find((x) => x.machineId === id);
  return m === undefined
    ? null
    : {
        condition: m.condition,
        engineHours: m.engineHours ?? null,
        outOfService: m.outOfService === true,
        readyTick: m.readyTick ?? null,
        repairTimeDays: m.repairTimeDays ?? null,
        partsStatus: m.partsStatus ?? null,
        repairVendor: m.repairVendor ?? null,
        repairResumeWorkOrderIds: m.repairResumeWorkOrderIds ?? [],
        grounded: m.condition < 40,
        laidUp: m.laidUp === true,
      };
};

const out: Record<string, unknown> = { seed: '1' };

out.baseline = {
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  machines: session.run.state.machinery.machines
    .filter((m) => m.machineId === 'row_crop_tractor_150' || m.machineId === 'utility_tractor_75')
    .map((m) => machineRow(session.run.state, m.machineId)),
};

// 1. Real work through end_phase: till 40 ac with the 150 hp tractor.
const start = await invokeTool(session, 'start_work_order', {
  fieldId: 'F-001',
  operation: 'till',
});
const woId = (start.data as Record<string, unknown>).id as string;
const activate = await invokeTool(session, 'activate_work_order', {
  workOrderId: woId,
  machineId: 'row_crop_tractor_150',
  attachmentId: 'field_cultivator_15ft',
  operatorId: 'W-owner',
});
const repairsBefore = repairsDebits(session.run.state);
await invokeTool(session, 'end_phase', {});
const afterTick = session.run.state;
const orderAfter = afterTick.workOrders.find((o) => o.id === woId);
const repairsAfter = repairsDebits(afterTick);

out.afterWorkTick = {
  clock: afterTick.clock,
  activate: { code: activate.code },
  order: orderAfter === undefined
    ? null
    : {
        status: orderAfter.status,
        pausedReason: orderAfter.pausedReason ?? null,
        progressPct: orderAfter.progressPct,
        lastProgressHours: orderAfter.lastProgressHours ?? null,
      },
  tractor: machineRow(afterTick, 'row_crop_tractor_150'),
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  repairsDebitDeltaCents: repairsAfter.total - repairsBefore.total,
  repairsDebitMemoDelta: repairsAfter.rows.slice(repairsBefore.rows.length),
  notices: afterTick.notices.map((n) => n.code),
  breakdownNoticePresent: afterTick.notices.some((n) =>
    /breakdown|ground/i.test(n.code),
  ),
};

// 2. Repair downtime binds the slot until readyTick. Shorten the ready tick
//    by state injection so one more phase proves the completion pass.
const shortened = {
  ...session.run.state,
  machinery: {
    machines: session.run.state.machinery.machines.map((m) =>
      m.machineId === 'row_crop_tractor_150' && m.outOfService === true
        ? { ...m, readyTick: session.run.state.clock.ticks }
        : m,
    ),
  },
};
session.run = { ...session.run, state: shortened };
await invokeTool(session, 'end_phase', {});
const afterRepair = session.run.state;
const orderAfterRepair = afterRepair.workOrders.find((o) => o.id === woId);
const repairsAfterRepair = repairsDebits(afterRepair);
out.afterRepairComplete = {
  clock: afterRepair.clock,
  tractor: machineRow(afterRepair, 'row_crop_tractor_150'),
  order: orderAfterRepair === undefined
    ? null
    : { status: orderAfterRepair.status, pausedReason: orderAfterRepair.pausedReason ?? null },
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  repairsDebitDeltaCents: repairsAfterRepair.total - repairsAfter.total,
  noticeCodes: afterRepair.notices.map((n) => n.code).filter((c) =>
    /REPAIR|GROUND|BREAK/i.test(c),
  ),
};

// 3. Grounding: a machine below 40 condition drops out of machine slots.
const grounded = {
  ...session.run.state,
  machinery: {
    machines: session.run.state.machinery.machines.map((m) =>
      m.machineId === 'utility_tractor_75' ? { ...m, condition: 30 } : m,
    ),
  },
};
session.run = { ...session.run, state: grounded };
const groundedCap = await invokeTool(session, 'get_action_capacity', {});
const groundedStatus = await invokeTool(session, 'get_machinery_status', {});
const statusRow = ((groundedStatus.data ?? {}) as Record<string, unknown>).machines as
  | Array<Record<string, unknown>>
  | undefined;
const groundedObs = await invokeTool(session, 'get_observation', {});
const obsInf = ((groundedObs.data ?? {}) as Record<string, unknown>).infrastructure as
  | Record<string, unknown>
  | undefined;
const obsMachine = (obsInf?.machines as Array<Record<string, unknown>> | undefined)?.find(
  (m) => m.machineId === 'utility_tractor_75',
);
out.groundedMachine = {
  capacity: cap(groundedCap),
  status: statusRow?.find((m) => m.machineId === 'utility_tractor_75') ?? null,
  observation: obsMachine ?? null,
};

// 4. Attempt to activate a till order bound to a grounded machine.
const startGround = await invokeTool(session, 'start_work_order', {
  fieldId: 'F-001',
  operation: 'till',
});
const woGroundId = (startGround.data as Record<string, unknown>).id as string;
const activateGround = await invokeTool(session, 'activate_work_order', {
  workOrderId: woGroundId,
  machineId: 'utility_tractor_75',
  attachmentId: 'field_cultivator_15ft',
  operatorId: 'W-owner',
});
out.groundedActivation = {
  code: activateGround.code,
  data: activateGround.data,
};

console.log(JSON.stringify(out, null, 2));
