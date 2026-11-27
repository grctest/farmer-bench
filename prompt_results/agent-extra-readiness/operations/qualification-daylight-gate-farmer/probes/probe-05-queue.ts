/**
 * Probe 5 — Queue selection. Fixed --seed 1.
 * Direct contract check of selectNextQueuedOrder plus a live dispatcher tick
 * where a higher-priority unqualified order must not block/skip the next
 * eligible order.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { selectNextQueuedOrder } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { operatorQualifiedForOperation } from '../../../../src/farmbench/engine/scheduler/index.ts';

const out: Record<string, unknown> = {};
const mk = (id: string, priority: number, createdTick: number, fieldId: string) => ({
  id, operation: 'till' as const, fieldId, acres: 1, createdTick,
  enterpriseId: fieldId, domain: 'crop' as const, machineId: null, operatorId: null,
  priority, dueDay: null, status: 'queued' as const, progressPct: 0,
  totalDistanceKm: 0, remainingDistanceKm: 0, areaRateAcH: 1,
  startedTick: null, lastProgressTick: null, lastProgressHours: 0,
  pausedReason: null, pausedDay: null, pausedYearIndex: null,
});

// Direct: priority wins, then longest wait within the top priority class
const set = [mk('A-P1-old', 1, 5, 'F-001'), mk('B-P2', 2, 9, 'F-001'), mk('C-P1-new', 1, 20, 'F-002')];
const first = selectNextQueuedOrder(set, 100);
const afterFirst = set.filter((o) => o.id !== first?.id);
const second = selectNextQueuedOrder(afterFirst, 100);
const third = selectNextQueuedOrder(afterFirst.filter((o) => o.id !== second?.id), 100);
out.selectionOrder = [first?.id, second?.id, third?.id];

// Live: staged queued spray (P2, no qualified operator) + queued till (P1, eligible)
const run = await createRun({ seed: '1' });
const s0 = createSession(run);
const hired = await invokeTool(s0, 'hire_worker', {
  role: 'field', skill: 1, shiftHours: 8, certifications: [], hourlyWageCents: 1600,
});
const workerId = (s0.run.state.labour?.workers ?? []).find((x: any) => x.employed)?.id ?? 'W-1';
out.hire = { ok: hired.ok, workerId };

const machine = s0.run.state.machinery.machines.find((m: any) =>
  (m.capabilities ?? []).includes('till') && m.condition > 0 && !m.outOfService,
) ?? s0.run.state.machinery.machines[0];
const f1 = s0.run.state.fields[0]?.id ?? 'F-001';
const f2 = s0.run.state.fields[1]?.id ?? f1;

const sprayQueued = {
  ...mk('WO-Q-SPRAY', 2, 0, f1), operation: 'spray' as const,
  effectData: { kind: 'spray_crop', productId: 'crop_protection_generic', rateLPerAcre: 1 },
};
const tillQueued = mk('WO-Q-TILL', 1, 1, f2);
const staged = {
  ...s0.run.state,
  workOrders: [...s0.run.state.workOrders, sprayQueued, tillQueued],
};
const s = createSession({ ...run, state: staged });
const before = s.run.state.workOrders
  .filter((o: any) => o.id === 'WO-Q-SPRAY' || o.id === 'WO-Q-TILL')
  .map((o: any) => ({ id: o.id, status: o.status, priority: o.priority, operatorId: o.operatorId }));
const tick = await invokeTool(s, 'end_phase', {});
const after = s.run.state.workOrders
  .filter((o: any) => o.id === 'WO-Q-SPRAY' || o.id === 'WO-Q-TILL')
  .map((o: any) => ({ id: o.id, status: o.status, priority: o.priority, operatorId: o.operatorId }));
out.liveDispatch = {
  endPhase: { ok: tick.ok, code: tick.code },
  before, after,
  notices: s.run.state.notices
    .filter((n: any) => n.code === 'WORK_ORDER_REASSIGNED' || n.code === 'WORK_ORDER_PAUSED')
    .slice(-3)
    .map((n: any) => ({ code: n.code, message: n.message })),
};

// Owner bypasses the certification gate entirely in operatorQualifiedForOperation
out.ownerQualification = {
  spray: operatorQualifiedForOperation(s0.run.state, 'W-owner', 'spray'),
  haul: operatorQualifiedForOperation(s0.run.state, 'W-owner', 'haul'),
  till: operatorQualifiedForOperation(s0.run.state, 'W-owner', 'till'),
};

// Blocked high-priority order: injure the owner so no hand is spray-certified;
// the next lower-priority eligible order must still dispatch.
const injured = {
  ...staged,
  extendedSystems: {
    ...(staged.extendedSystems ?? {}),
    ownerInjury: {
      unavailable: true, sinceDay: 1, sinceYearIndex: 0, waitingDays: 0,
      disabilityEnrolled: false, waitingPeriodDays: 7, sickPayCentsPerDay: 0,
    },
  },
};
const sBlocked = createSession({ ...run, state: injured });
const tBlock = await invokeTool(sBlocked, 'end_phase', {});
out.blockedHighPriority = {
  endPhase: { ok: tBlock.ok, code: tBlock.code },
  sprayQualifiedOwner: operatorQualifiedForOperation(injured, 'W-owner', 'spray'),
  after: sBlocked.run.state.workOrders
    .filter((o: any) => o.id === 'WO-Q-SPRAY' || o.id === 'WO-Q-TILL')
    .map((o: any) => ({ id: o.id, status: o.status, operatorId: o.operatorId })),
};

console.log(JSON.stringify(out, null, 2));
