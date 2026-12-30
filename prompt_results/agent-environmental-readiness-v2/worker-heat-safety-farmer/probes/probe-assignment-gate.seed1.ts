/**
 * Fixed-seed probe for the worker-heat-safety farmer lens (prompt 58):
 * stage 4 assignment gate and incident loss posting.
 * Run: bun prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/probes/probe-assignment-gate.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { evaluateWorkSafety, recordSafetyIncident } from '../../../../src/farmbench/engine/safety.ts';
import type { SafetyCertification, SafetyTask } from '../../../../src/farmbench/engine/safety.ts';

const seed = '1';
const run = await createRun({ seed });

// ---------- pure gate table ----------
const tasks: { task: SafetyTask; cdlRequired?: boolean }[] = [
  { task: 'spray' },
  { task: 'pesticide_handling' },
  { task: 'equipment_operation' },
  { task: 'truck_transport', cdlRequired: true },
  { task: 'truck_transport', cdlRequired: false },
];
const gateTable = tasks.map((entry) => {
  const uncertified = evaluateWorkSafety({ ...entry, certifications: [] });
  const certified = evaluateWorkSafety({
    ...entry,
    certifications: ['sprayer_applicator', 'cdl', 'equipment_training', 'wps_handler'] as readonly SafetyCertification[],
  });
  return {
    ...entry,
    uncertified: { code: uncertified.code, reasons: uncertified.reasons },
    certified: { code: certified.code, reasons: certified.reasons },
  };
});

// ---------- dispatcher flow ----------
const session = createSession(run);
await invokeTool(session, 'hire_worker', { role: 'operator', workerId: 'W-1', skill: 0.9 });
await invokeTool(session, 'set_worker_schedule', { workerId: 'W-1', shiftHours: 12 });
await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
const started = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const orderId = (started.data as any)?.id;

const activateUncertified = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  operatorId: 'W-1',
  machineId: 'row_crop_tractor_150',
});

// Forged flags: caller-declared certification / PPE.
const forgedCertArg = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  operatorId: 'W-1',
  machineId: 'row_crop_tractor_150',
  certifications: ['equipment_training'],
});
const forgedPpeArgUncertified = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  operatorId: 'W-1',
  machineId: 'row_crop_tractor_150',
  ppe: 'gloves',
});

// Earn the certification, then hit the PPE gate with a forged ppe arg.
for (let attempt = 0; attempt < 3; attempt++) {
  const worker = (session.run.state.labour?.workers ?? []).find((w) => w.id === 'W-1');
  if (worker?.certifications?.includes('equipment_training')) break;
  await invokeTool(session, 'manage_workforce', {
    action: 'certify',
    workerId: 'W-1',
    certification: 'equipment_training',
  });
}
const activateNoPpe = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  operatorId: 'W-1',
  machineId: 'row_crop_tractor_150',
  ppe: 'gloves',
});
await invokeTool(session, 'manage_workforce', {
  action: 'specialty',
  workerId: 'W-1',
  specialty: 'machine_operator',
});
const activateNoPpeAfterSpecialty = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  operatorId: 'W-1',
  machineId: 'row_crop_tractor_150',
  ppe: 'gloves',
});
await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 1 });
const activateWithPpe = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  operatorId: 'W-1',
  machineId: 'row_crop_tractor_150',
});

// ---------- incident loss posting (engine-level; no tool wraps it) ----------
const before = session.run.state;
const after = recordSafetyIncident(before, {
  category: 'heat_stress',
  detail: 'worker collapsed on a 38.4 C afternoon',
});
const incidentDelta = {
  incidentsBefore: before.safety?.incidents ?? 0,
  incidentsAfter: after.safety?.incidents ?? 0,
  cashBeforeCents: before.finance.cashCents,
  cashAfterCents: after.finance.cashCents,
  ledgerPostingsDelta: after.ledger.postings.length - before.ledger.postings.length,
  lastPosting: after.ledger.postings[after.ledger.postings.length - 1],
  lastNotice: after.notices[after.notices.length - 1],
};

// The incident count surfaces on get_safety_status.
const incidentSession = createSession({ ...run, state: after });
const safetyAfterIncident = await invokeTool(incidentSession, 'get_safety_status', {});

const out = {
  seed,
  gateTable,
  dispatcher: {
    orderId,
    activateUncertified: { code: activateUncertified.code, data: activateUncertified.data },
    forgedCertArg: { code: forgedCertArg.code, data: forgedCertArg.data },
    forgedPpeArgUncertified: { code: forgedPpeArgUncertified.code, data: forgedPpeArgUncertified.data },
    activateNoPpe: { code: activateNoPpe.code, data: activateNoPpe.data },
    activateNoPpeAfterSpecialty: {
      code: activateNoPpeAfterSpecialty.code,
      data: activateNoPpeAfterSpecialty.data,
    },
    activateWithPpe: { code: activateWithPpe.code, data: activateWithPpe.data },
  },
  incidentDelta,
  safetyAfterIncident: {
    code: safetyAfterIncident.code,
    hazards: (safetyAfterIncident.data as any)?.hazards,
    recentNotices: (safetyAfterIncident.data as any)?.recentNotices,
  },
};

console.log(JSON.stringify(out, null, 2));
