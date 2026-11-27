/**
 * Probe 2 — Qualification gate. Fixed --seed 1.
 * State changes via public dispatcher tools; staged proposed orders use the
 * published createWorkOrder helper so activation still runs through invokeTool.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createWorkOrder } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { operatorQualifiedForOperation } from '../../../../src/farmbench/engine/scheduler/index.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const compact = (r: any) => ({ ok: r.ok, code: r.code, data: r.data });

const hired = await invokeTool(session, 'hire_worker', {
  role: 'field', skill: 0.3, shiftHours: 8, certifications: [], hourlyWageCents: 1600,
});
const workerId = (st().labour?.workers ?? []).find((x: any) => x.employed)?.id ?? 'W-1';
out.hire = { ok: hired.ok, workerId };
const machine = st().machinery.machines.find((m: any) =>
  (m.capabilities ?? []).includes('till') && m.condition > 0 && !m.outOfService,
) ?? st().machinery.machines.find((m: any) => m.condition > 0 && !m.outOfService);
const machineId = machine?.machineId ?? null;
out.machineUsed = machineId;
const fieldId = st().fields[0]?.id ?? 'F-001';

// (A) TILL — no skill floor / no specialty gate in operatorQualifiedForOperation
const till = await invokeTool(session, 'start_work_order', {
  operation: 'till', field_id: fieldId, acres: 10,
});
out.tillCreate = compact(till);
const tillId = st().workOrders.at(-1)?.id ?? null;
out.tillQualifiedDirect = operatorQualifiedForOperation(st(), workerId, 'till');
const tillActivate = await invokeTool(session, 'activate_work_order', {
  id: tillId, machine_id: machineId, operator: workerId,
});
out.tillActivate = compact(tillActivate);
const tillOrder = st().workOrders.find((o: any) => o.id === tillId);
out.tillOrderAfter = tillOrder
  ? { id: tillOrder.id, status: tillOrder.status, operatorId: tillOrder.operatorId, machineId: tillOrder.machineId }
  : null;

// (B) SPRAY — stage a proposed spray order; activation must require certs
const sprayOrder = createWorkOrder({
  id: 'WO-SPRAY', operation: 'spray', fieldId, acres: 10, createdTick: st().clock.ticks,
  plan: { distanceKm: 0, areaRateAcH: 5 },
  effectData: { kind: 'spray_crop', productId: 'crop_protection_generic', rateLPerAcre: 1 },
});
const stagedSpray = {
  ...st(), workOrders: [...st().workOrders, sprayOrder],
};
const spraySession = createSession({ ...run, state: stagedSpray });
const sprayQualifiedDirect = operatorQualifiedForOperation(stagedSpray, workerId, 'spray');
const sprayActivate = await invokeTool(spraySession, 'activate_work_order', {
  id: 'WO-SPRAY', machine_id: machineId, operator: workerId,
});
out.spray = {
  qualifiedDirect: sprayQualifiedDirect,
  activate: compact(sprayActivate),
};

// (C) HAUL — skill floor 0.5 must gate activation of a skill-0.3 worker
const haulOrder = createWorkOrder({
  id: 'WO-HAUL', operation: 'haul', fieldId, acres: 10, createdTick: st().clock.ticks,
  plan: { distanceKm: 0, areaRateAcH: 5 },
});
const stagedHaul = { ...st(), workOrders: [...st().workOrders, haulOrder] };
const haulSession = createSession({ ...run, state: stagedHaul });
const haulQualifiedDirect = operatorQualifiedForOperation(stagedHaul, workerId, 'haul');
const haulActivate = await invokeTool(haulSession, 'activate_work_order', {
  id: 'WO-HAUL', machine_id: machineId, operator: workerId,
});
out.haul = {
  qualifiedDirect: haulQualifiedDirect,
  activate: compact(haulActivate),
};

// (D) AUTHORITY — spend limit is checked only in delegate_work_order, on the manager
const queued = createWorkOrder({
  id: 'WO-DELEG', operation: 'till', fieldId, acres: 10, createdTick: st().clock.ticks,
  plan: { distanceKm: 0, areaRateAcH: 5 },
});
const delegStaged = { ...st(), workOrders: [...st().workOrders, { ...queued, status: 'queued' }] };
const delegSession = createSession({ ...run, state: delegStaged });
const delegate = await invokeTool(delegSession, 'delegate_work_order', {
  workOrderId: 'WO-DELEG', workerId, managerId: 'W-owner',
});
out.authority = {
  workerSpendLimitCents: (delegStaged.workerSeams ?? []).find((s: any) => s.workerId === workerId)?.spendLimitCents ?? null,
  delegate: compact(delegate),
  operatorQualifiedDirect: operatorQualifiedForOperation(delegStaged, workerId, 'till'),
};

console.log(JSON.stringify(out, null, 2));
