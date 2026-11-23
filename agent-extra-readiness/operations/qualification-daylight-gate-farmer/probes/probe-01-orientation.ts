/**
 * Probe 1 — Orientation. Fixed --seed 1. Public dispatcher tool surface only
 * for state changes; direct engine imports are READ-ONLY contract checks.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { listTools, providerVisibleTools } from '../../../../src/farmbench/tools/registry.ts';
import { WORK_ORDER_OPERATIONS } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { operatorQualifiedForOperation } from '../../../../src/farmbench/engine/scheduler/index.ts';
import { WORKER_SPECIALTIES } from '../../../../src/farmbench/engine/workforce.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

const obs = await invokeTool(session, 'get_observation', {});
const data = obs.ok ? (obs.data as any) : {};

const hired = await invokeTool(session, 'hire_worker', {
  role: 'field', skill: 0.3, shiftHours: 8,
  certifications: [], hourlyWageCents: 1600,
});
const w = (st().labour?.workers ?? []).find((x: any) => x.employed);
const workerId = w?.id ?? null;

const obs2 = await invokeTool(session, 'get_observation', {});
const crew = obs2.ok ? ((obs2.data as any)['readiness']?.crew ?? null) : null;
const crewForHire = Array.isArray(crew)
  ? crew.find((c: any) => c.workerId === workerId) ?? null
  : null;

const visible = providerVisibleTools(st());
const toolNames = Array.isArray(visible) ? visible.map((t: any) => t.name ?? t) : [];

console.log(JSON.stringify({
  seed: '1',
  hire: { ok: hired.ok, code: hired.code, workerId },
  observationKeys: obs.ok ? Object.keys(data).sort() : [],
  dateView: obs.ok ? data['date'] ?? null : null,
  crewReadinessPresent: Array.isArray(crew),
  hiredCrewView: crewForHire,
  workOrderViewSample: obs.ok && Array.isArray(data['workOrders']) ? data['workOrders'].slice(0, 1) : null,
  toolExposure: {
    totalRegistered: listTools().length,
    providerVisible: toolNames.length,
    gateTools: [
      'hire_worker', 'manage_workforce', 'delegate_work_order',
      'activate_work_order', 'start_work_order', 'get_work_orders',
      'get_observation', 'end_phase', 'assign_task',
    ].filter((n) => toolNames.includes(n)),
  },
  directQualificationOfLowSkillNoCertWorker: {
    workerId,
    skill: workerId ? (st().labour?.workers ?? []).find((x: any) => x.id === workerId)?.skill : null,
    fatigue: workerId ? (st().labour?.workers ?? []).find((x: any) => x.id === workerId)?.fatigue : null,
    certifications: workerId ? (st().labour?.workers ?? []).find((x: any) => x.id === workerId)?.certifications : null,
    qualifiedOperations: WORK_ORDER_OPERATIONS.filter((op) =>
      workerId ? operatorQualifiedForOperation(st(), workerId, op) : false,
    ),
    specialtyFloors: WORKER_SPECIALTIES,
  },
}, null, 2));
