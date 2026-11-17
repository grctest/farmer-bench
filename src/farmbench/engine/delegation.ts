/**
 * Supervisor hierarchy and delegated-task lifecycle.
 *
 * The farm starts with only the owner (`W-owner`). A hierarchy is built by
 * hiring foremen and placing hands beneath them; nothing is default. Standing
 * reports live on the worker seam, while task progress and review live on the
 * existing task-assignment tickets so one-day legacy tickets stay byte-stable.
 */
import type { FarmState } from './state/types.ts';
import { TASK_KIND_SPECS, upsertWorkerSeam } from './task-assignments.ts';

/** Synthetic owner operator id used by the scheduler and labour night. */
export const ORG_OWNER_ID = 'W-owner';

/** Owner span matches the existing ten-worker headcount cap, so default flat crews stay valid. */
export const OWNER_SPAN_OF_CONTROL = 10;

/** Number of direct reports one hired foreman can supervise. */
export const FOREMAN_SPAN_OF_CONTROL = 5;

/** One node in the agent-visible org chart. */
export interface OrgChartNode {
  readonly workerId: string;
  readonly role: string;
  readonly managerId: string;
  readonly directReports: readonly string[];
}

/** Result of a hierarchy mutation. */
export type OrgResult =
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string };

/** True when the id is an employed supervisor: the owner or a hired foreman. */
function canSupervise(state: FarmState, managerId: string): boolean {
  if (managerId === ORG_OWNER_ID) return true;
  return (
    state.labour?.workers.some(
      (worker) =>
        worker.id === managerId && worker.employed && worker.role === 'foreman',
    ) === true
  );
}

/** Returns the standing manager for a worker; heals to the owner when the
 * recorded manager is no longer an employed supervisor. */
export function managerFor(state: FarmState, workerId: string): string {
  if (workerId === ORG_OWNER_ID) return ORG_OWNER_ID;
  const stored = (state.workerSeams ?? []).find(
    (seam) => seam.workerId === workerId,
  )?.managerId;
  if (stored === undefined || stored === workerId) return ORG_OWNER_ID;
  return canSupervise(state, stored) ? stored : ORG_OWNER_ID;
}

/** Maximum direct reports for a manager; zero for a non-supervisor. */
function spanFor(state: FarmState, managerId: string): number {
  if (managerId === ORG_OWNER_ID) return OWNER_SPAN_OF_CONTROL;
  return canSupervise(state, managerId) ? FOREMAN_SPAN_OF_CONTROL : 0;
}

/** Workers whose standing manager is the given id. */
function directReports(state: FarmState, managerId: string): string[] {
  return (state.labour?.workers ?? [])
    .filter(
      (worker) =>
        worker.employed &&
        worker.id !== ORG_OWNER_ID &&
        managerFor(state, worker.id) === managerId,
    )
    .map((worker) => worker.id)
    .sort();
}

/** Builds the bounded, agent-visible org chart. */
// @lat: [[scheduler#Work scheduling#Scheduling loop]]
export function orgChart(state: FarmState): readonly OrgChartNode[] {
  const nodes: OrgChartNode[] = [
    {
      workerId: ORG_OWNER_ID,
      role: 'owner',
      managerId: ORG_OWNER_ID,
      directReports: directReports(state, ORG_OWNER_ID),
    },
  ];
  for (const worker of state.labour?.workers ?? []) {
    if (!worker.employed) continue;
    nodes.push({
      workerId: worker.id,
      role: worker.role,
      managerId: managerFor(state, worker.id),
      directReports: directReports(state, worker.id),
    });
  }
  return nodes;
}

/** Rejects unknown managers, cycles, non-foreman supervisors and over-span. */
export function assertOrgHierarchy(state: FarmState): void {
  const nodes = orgChart(state);
  for (const node of nodes) {
    if (node.workerId === ORG_OWNER_ID) continue;
    if (node.managerId === node.workerId) {
      throw new TypeError(`worker ${node.workerId} manages itself`);
    }
    if (!nodes.some((candidate) => candidate.workerId === node.managerId)) {
      throw new TypeError(`worker ${node.workerId} has an unknown manager`);
    }
    if (spanFor(state, node.managerId) === 0) {
      throw new TypeError(`manager ${node.managerId} is not a supervisor`);
    }
    if (node.directReports.length > spanFor(state, node.managerId)) {
      throw new TypeError(`manager ${node.managerId} exceeds span of control`);
    }
  }
  for (const node of nodes) {
    let cursor = node.managerId;
    const seen = new Set<string>([node.workerId]);
    while (cursor !== ORG_OWNER_ID) {
      if (seen.has(cursor)) {
        throw new TypeError('delegation hierarchy contains a cycle');
      }
      seen.add(cursor);
      cursor = managerFor(state, cursor);
    }
  }
}

/** Places one hand beneath a foreman (or back beneath the owner). */
export function assignReport(
  state: FarmState,
  workerId: string,
  managerId: string,
): OrgResult {
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === workerId && candidate.employed,
  );
  if (worker === undefined) return { ok: false, code: 'UNKNOWN_WORKER' };
  if (workerId === ORG_OWNER_ID) return { ok: false, code: 'INVALID_REPORT' };
  if (!canSupervise(state, managerId)) {
    return { ok: false, code: 'MANAGER_NOT_FOREMAN' };
  }
  const current = managerFor(state, workerId);
  if (
    current !== managerId &&
    directReports(state, managerId).length >= spanFor(state, managerId)
  ) {
    return { ok: false, code: 'SPAN_EXCEEDED' };
  }
  const next = upsertWorkerSeam(state, { workerId, managerId });
  try {
    assertOrgHierarchy(next);
  } catch {
    return { ok: false, code: 'HIERARCHY_INVALID' };
  }
  return { ok: true, state: next };
}

/** Marks a lifecycle task reviewed; legacy one-day tickets are left alone. */
export function verifyTask(
  state: FarmState,
  taskId: string,
  outcome: 'ok' | 'bad',
  reviewerId: string,
): OrgResult {
  const task = (state.taskAssignments ?? []).find(
    (entry) => entry.id === taskId,
  );
  if (task === undefined || task.status === undefined) {
    return { ok: false, code: 'UNKNOWN_TASK' };
  }
  if (!canSupervise(state, reviewerId)) {
    return { ok: false, code: 'MANAGER_NOT_FOREMAN' };
  }
  if (
    task.managerId !== undefined &&
    task.managerId !== reviewerId &&
    reviewerId !== ORG_OWNER_ID
  ) {
    return { ok: false, code: 'NOT_TASK_MANAGER' };
  }
  const tasks = (state.taskAssignments ?? []).map((entry) =>
    entry.id === taskId
      ? {
          ...entry,
          status: 'verified' as const,
          reviewState: (outcome === 'ok' ? 'reviewed_ok' : 'reviewed_bad') as
            | 'reviewed_ok'
            | 'reviewed_bad',
        }
      : entry,
  );
  return { ok: true, state: { ...state, taskAssignments: tasks } };
}

/** Closes overdue lifecycle tasks; critical unreviewed work fails closed. */
export function advanceDelegationNight(state: FarmState): FarmState {
  const tasks = state.taskAssignments;
  if (tasks === undefined) return state;
  let changed = false;
  const advanced = tasks.map((task) => {
    if (
      task.status === undefined ||
      task.status === 'verified' ||
      task.status === 'failed'
    ) {
      return task;
    }
    const overdue =
      task.yearIndex < state.clock.yearIndex ||
      (task.yearIndex === state.clock.yearIndex && task.day < state.clock.day);
    if (!overdue) return task;
    changed = true;
    const critical = TASK_KIND_SPECS[task.kind]?.critical === true;
    const failed = critical && task.reviewState === undefined;
    return {
      ...task,
      status: (failed ? 'failed' : 'done') as 'failed' | 'done',
    };
  });
  return changed ? { ...state, taskAssignments: advanced } : state;
}
