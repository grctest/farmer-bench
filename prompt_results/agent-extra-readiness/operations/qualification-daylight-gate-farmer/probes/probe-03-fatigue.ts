/**
 * Probe 3 — Fatigue gate. Fixed --seed 1.
 * Stages worker fatigue=95 (via published engine shapes) then exercises the
 * public dispatcher: activate_work_order, delegate_work_order, end_phase tick.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { operatorQualifiedForOperation } from '../../../../src/farmbench/engine/scheduler/index.ts';
import { workerAvailable } from '../../../../src/farmbench/engine/labor.ts';
import { createWorkOrder } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const compact = (r: any) => ({ ok: r.ok, code: r.code, data: r.data });

const hired = await invokeTool(session, 'hire_worker', {
  role: 'field', skill: 1, shiftHours: 8, certifications: [], hourlyWageCents: 1600,
});
const workerId = (st().labour?.workers ?? []).find((x: any) => x.employed)?.id ?? 'W-1';
out.hire = { ok: hired.ok, workerId };
const machine = st().machinery.machines.find((m: any) =>
  (m.capabilities ?? []).includes('till') && m.condition > 0 && !m.outOfService,
) ?? st().machinery.machines[0];
const machineId = machine?.machineId ?? null;
const fieldId = st().fields[0]?.id ?? 'F-001';

const fatiguedWorkers = (st().labour?.workers ?? []).map((w: any) =>
  w.id === workerId ? { ...w, fatigue: 95 } : w,
);
const baseStaged = { ...st(), labour: { ...(st().labour as any), workers: fatiguedWorkers } };

// (A) Booking gate via public activate_work_order on a fatigued operator
const proposed = createWorkOrder({
  id: 'WO-FAT-ACT', operation: 'till', fieldId, acres: 10, createdTick: st().clock.ticks,
  plan: { distanceKm: 0, areaRateAcH: 5 },
});
const s1 = createSession({ ...run, state: { ...baseStaged, workOrders: [...baseStaged.workOrders, proposed] } });
const activated = await invokeTool(s1, 'activate_work_order', {
  id: 'WO-FAT-ACT', machine_id: machineId, operator: workerId,
});
out.fatiguedBooking = { activate: compact(activated) };

// (B) Direct contract divergence: workerAvailable vs operatorQualifiedForOperation
out.fatiguedDirectContracts = {
  workerAvailableAt8h: workerAvailable(fatiguedWorkers.find((w: any) => w.id === workerId)!, 8),
  operatorQualifiedForTill: operatorQualifiedForOperation(baseStaged, workerId, 'till'),
  operatorQualifiedForHarvest: operatorQualifiedForOperation(baseStaged, workerId, 'harvest'),
};

// (C) delegate_work_order with the same fatigued operator (no fatigue gate there)
const queued = {
  ...createWorkOrder({
    id: 'WO-FAT-DELEG', operation: 'till', fieldId, acres: 10, createdTick: st().clock.ticks,
    plan: { distanceKm: 0, areaRateAcH: 5 },
  }),
  status: 'queued' as const,
};
const s2 = createSession({ ...run, state: { ...baseStaged, workOrders: [...baseStaged.workOrders, queued] } });
const delegated = await invokeTool(s2, 'delegate_work_order', {
  workOrderId: 'WO-FAT-DELEG', workerId, managerId: 'W-owner',
});
const afterDeleg = s2.run.state.workOrders.find((o: any) => o.id === 'WO-FAT-DELEG');
out.fatiguedDelegation = {
  delegate: compact(delegated),
  orderAfter: afterDeleg ? { status: afterDeleg.status, operatorId: afterDeleg.operatorId } : null,
};

// (D) ALREADY-BOUND active order with a fatigued operator keeps progressing
const active = {
  ...createWorkOrder({
    id: 'WO-FAT-ACTIVE', operation: 'till', fieldId, acres: 10, createdTick: st().clock.ticks,
    plan: { distanceKm: 0, areaRateAcH: 5 },
  }),
  status: 'active' as const,
  machineId,
  operatorId: workerId,
  startedTick: st().clock.ticks,
};
const s3 = createSession({ ...run, state: { ...baseStaged, workOrders: [...baseStaged.workOrders, active] } });
const before = s3.run.state.workOrders.find((o: any) => o.id === 'WO-FAT-ACTIVE')?.progressPct ?? null;
const tick = await invokeTool(s3, 'end_phase', {});
const afterOrder = s3.run.state.workOrders.find((o: any) => o.id === 'WO-FAT-ACTIVE');
out.fatiguedActiveProgress = {
  endPhase: compact(tick),
  progressBefore: before,
  progressAfter: afterOrder?.progressPct ?? null,
  statusAfter: afterOrder?.status ?? null,
  operatorFatigueAfter: (s3.run.state.labour?.workers ?? []).find((w: any) => w.id === workerId)?.fatigue ?? null,
};

console.log(JSON.stringify(out, null, 2));
