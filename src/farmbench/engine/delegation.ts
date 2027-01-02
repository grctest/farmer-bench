/**
 * Supervisor hierarchy and delegated-task lifecycle: the farm starts with only the
 * owner, and a hierarchy is built by hiring foremen. Standing reports live on the
 * worker seam; progress and review on task-assignment tickets.
 */

import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import {
  assertWithholdingReconciled,
  failedTaskWithholdingCents,
  HOURS_PER_ORDER_PHASE_TICK,
  workerAvailable,
  workerWithinDailyShiftCap,
} from './labor.ts';
import { appendOperationsLogEntry } from './operations-log.ts';
import {
  WORK_ORDER_OPERATIONS,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import type { TaskAssignmentState } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';
import {
  appendInstructionAudit,
  nextAuditId,
  retireSettledTaskAssignments,
  scoreTaskInstruction,
  TASK_KIND_SPECS,
  upsertWorkerSeam,
} from './task-assignments.ts';
import { recordVerificationOutcome } from './verification.ts';
import { performanceScore, taskReviewScore } from './worker-performance.ts';
import {
  advanceStandingDuties,
  delegatedJobCostCentsForOrder,
  withinSpendAuthority,
} from './workforce.ts';

/** Synthetic owner operator id used by the scheduler and labour night. */
export const ORG_OWNER_ID = 'W-owner';

// @lat: [[scheduler#Work scheduling#Supervisor hierarchy]]
/** Owner span matches the existing ten-worker headcount cap, so default flat crews stay valid. */
export const OWNER_SPAN_OF_CONTROL = 10;

// @lat: [[scheduler#Work scheduling#Crew capacity caveat]]
/** Number of direct reports one hired foreman can supervise. */
export const FOREMAN_SPAN_OF_CONTROL = 5;

/**
 * Review score a foreman must clear to override a failed critical ticket.
 * Matches the neutral hand score ([[DEFAULT_PERFORMANCE_SCORE]] = 0.85), so a
 * foreman with a clean review record can re-open a failed ticket held by a
 * freshly hired hand instead of the floor being unreachable until coaching.
 */
export const FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.85;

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
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/** True when the id is an employed supervisor: the owner or a hired foreman. */
export function canSupervise(state: FarmState, managerId: string): boolean {
  if (managerId === ORG_OWNER_ID) return true;
  return (
    state.labour?.workers.some(
      (worker) =>
        worker.id === managerId && worker.employed && worker.role === 'foreman',
    ) === true
  );
}

/** A foreman may only supervise while rested and uninjured; the owner is exempt. */
function supervisorAvailable(state: FarmState, managerId: string): boolean {
  if (managerId === ORG_OWNER_ID) return true;
  const manager = state.labour?.workers.find(
    (worker) => worker.id === managerId && worker.employed,
  );
  return manager !== undefined && workerAvailable(manager, manager.shiftHours);
}

/** Returns the standing manager for a worker; heals to the owner when the
 * recorded manager is no longer an employed supervisor. */
function managerFor(state: FarmState, workerId: string): string {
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

/** Agent-visible delegation summary shared by every status/read tool. */
export function delegationView(state: FarmState): {
  readonly supervisors: readonly string[];
  readonly tasks: readonly TaskAssignmentState[];
} {
  return {
    supervisors: orgChart(state)
      .filter((node) => node.role === 'owner' || node.directReports.length > 0)
      .map((node) => node.workerId),
    tasks: (state.taskAssignments ?? [])
      .filter((task) => task.status !== undefined)
      .slice(-50),
  };
}

/** Rejects duplicate owners, unknown managers, cycles, non-foreman supervisors and over-span. */
export function assertOrgHierarchy(state: FarmState): void {
  if (
    (state.labour?.workers ?? []).some((worker) => worker.id === ORG_OWNER_ID)
  ) {
    throw new TypeError(`duplicate owner worker id ${ORG_OWNER_ID}`);
  }
  // Validate the persisted seam before `managerFor` heals it, so a dangling,
  // self-referential or non-supervising manager is rejected instead of being
  // silently rewritten to the owner. A manager who simply left (still listed,
  // no longer employed) stays healable by design.
  const employed = new Set(
    (state.labour?.workers ?? [])
      .filter((worker) => worker.employed)
      .map((worker) => worker.id),
  );
  const known = new Set(
    (state.labour?.workers ?? []).map((worker) => worker.id),
  );
  const rawReports = new Map<string, string[]>();
  for (const seam of state.workerSeams ?? []) {
    const managerId = seam.managerId;
    if (managerId === undefined || !employed.has(seam.workerId)) continue;
    if (managerId === seam.workerId) {
      throw new TypeError(`worker ${seam.workerId} manages itself`);
    }
    if (managerId !== ORG_OWNER_ID && !known.has(managerId)) {
      throw new TypeError(
        `worker ${seam.workerId} has an unknown manager ${managerId}`,
      );
    }
    if (
      managerId !== ORG_OWNER_ID &&
      employed.has(managerId) &&
      !canSupervise(state, managerId)
    ) {
      throw new TypeError(`manager ${managerId} is not a supervisor`);
    }
    if (canSupervise(state, managerId)) {
      rawReports.set(managerId, [
        ...(rawReports.get(managerId) ?? []),
        seam.workerId,
      ]);
    }
  }
  for (const [managerId, reports] of rawReports) {
    const span = spanFor(state, managerId);
    if (reports.length > span) {
      throw new TypeError(
        `manager ${managerId} exceeds span of control (${reports.length} > ${span})`,
      );
    }
  }
  // Count the effective reports every employed worker produces under
  // `managerFor`, including workers with no seam (or a stale seam) that
  // implicitly report to the owner. Checking only the raw seam map let an
  // over-span forged hierarchy pass by omitting seams.
  const effectiveReports = new Map<string, string[]>();
  for (const worker of state.labour?.workers ?? []) {
    if (!worker.employed || worker.id === ORG_OWNER_ID) continue;
    const managerId = managerFor(state, worker.id);
    effectiveReports.set(managerId, [
      ...(effectiveReports.get(managerId) ?? []),
      worker.id,
    ]);
  }
  for (const [managerId, reports] of effectiveReports) {
    const span = spanFor(state, managerId);
    if (reports.length > span) {
      throw new TypeError(
        `manager ${managerId} exceeds span of control (${reports.length} > ${span})`,
      );
    }
  }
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
  if (!supervisorAvailable(state, managerId)) {
    return { ok: false, code: 'MANAGER_EXHAUSTED' };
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

/**
 * Shared foreman review gate for haul and lifecycle-task review: the reviewer
 * needs an explicit `autoVerify` grant and a subject score at or above its own
 * review floor. The owner is unconditional.
 */
function managerReviewAuthorised(
  state: FarmState,
  reviewerId: string,
  score: number,
): boolean {
  if (reviewerId === ORG_OWNER_ID) return true;
  const seam = state.workerSeams?.find(
    (entry) => entry.workerId === reviewerId,
  );
  if (seam === undefined || seam.autoVerify !== true) return false;
  return score >= (seam.reviewThreshold ?? 0);
}

/**
 * Marks a lifecycle task reviewed; legacy one-day tickets are left alone. Foreman
 * review obeys the same `set_autonomy_policy` grant as Night auto-verification, while
 * owner review is unconditional and may re-open a failed critical ticket.
 */
export function verifyTask(
  state: FarmState,
  taskId: string,
  outcome: 'ok' | 'bad',
  reviewerId: string,
): OrgResult {
  // Fail closed on an unrecognised verdict: a typo must not silently become an
  // approving review (LCF-02). The tool schema advertises the closed enum, but
  // the engine is the authority and rejects anything else at its boundary.
  if (outcome !== 'ok' && outcome !== 'bad') {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const task = (state.taskAssignments ?? []).find(
    (entry) => entry.id === taskId,
  );
  if (task === undefined || task.status === undefined) {
    // Work orders are not lifecycle tickets, so their ids never resolve in
    // `taskAssignments`. Any bound work order (haul, harvest, till, spray,
    // plant, irrigate_run, ...) records the manager's outcome on the
    // operator seam so the night quality pass can score it; chore tickets
    // keep their existing path.
    const order = state.workOrders.find((candidate) => candidate.id === taskId);
    if (order === undefined || order.operatorId === null) {
      return { ok: false, code: 'UNKNOWN_TASK' };
    }
    if (!canSupervise(state, reviewerId)) {
      return { ok: false, code: 'MANAGER_NOT_FOREMAN' };
    }
    if (!supervisorAvailable(state, reviewerId)) {
      return { ok: false, code: 'MANAGER_EXHAUSTED' };
    }
    // Review authority follows the org tree: only the operator's own standing
    // manager (or the owner) may stamp a haul review on that hand's record.
    if (
      reviewerId !== ORG_OWNER_ID &&
      managerFor(state, order.operatorId) !== reviewerId
    ) {
      return { ok: false, code: 'NOT_TASK_MANAGER' };
    }
    if (reviewerId !== ORG_OWNER_ID) {
      const operatorSeam = state.workerSeams?.find(
        (entry) => entry.workerId === order.operatorId,
      );
      if (
        !managerReviewAuthorised(
          state,
          reviewerId,
          performanceScore(operatorSeam),
        )
      ) {
        return { ok: false, code: 'AUTONOMY_POLICY_BLOCKED' };
      }
    }
    const reviewed = upsertWorkerSeam(state, {
      workerId: order.operatorId,
      haulReview: {
        orderId: order.id,
        outcome,
        reviewerId,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
      },
    });
    return {
      ok: true,
      state: recordVerificationOutcome(
        reviewed,
        'calibration_check',
        {
          finding: outcome === 'ok' ? 'PASS' : 'ISSUE_FOUND',
          reasons: [`delegated_review:${outcome}`],
          reworkHours: outcome === 'ok' ? 0 : 1,
        },
        order.id,
        undefined,
        'delegation',
      ),
    };
  }
  const failedCritical =
    task.status === 'failed' && TASK_KIND_SPECS[task.kind]?.critical === true;
  let foremanOverride = false;
  if (failedCritical && reviewerId !== ORG_OWNER_ID) {
    // Split the failure codes so a foreman is told which gate blocks the
    // re-open: wrong manager, exhausted manager, missing autonomy policy, or a
    // review record below the override floor. Collapsing all of these into
    // NOT_TASK_MANAGER left the agent with no enabling path.
    if (!canSupervise(state, reviewerId)) {
      return { ok: false, code: 'MANAGER_NOT_FOREMAN' };
    }
    if (reviewerId !== task.managerId) {
      return { ok: false, code: 'NOT_TASK_MANAGER' };
    }
    if (!supervisorAvailable(state, reviewerId)) {
      return { ok: false, code: 'MANAGER_EXHAUSTED' };
    }
    const reviewerSeam = state.workerSeams?.find(
      (entry) => entry.workerId === reviewerId,
    );
    if (reviewerSeam?.autoVerify !== true) {
      return { ok: false, code: 'FOREMAN_NOT_AUTHORISED' };
    }
    if (taskReviewScore(state, task) < FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE) {
      return { ok: false, code: 'AUTONOMY_POLICY_BLOCKED' };
    }
    foremanOverride = true;
  }
  const reopeningFailed = failedCritical;
  if (
    (task.status === 'done' ||
      task.status === 'verified' ||
      task.status === 'failed' ||
      task.status === 'refused') &&
    !reopeningFailed
  ) {
    return { ok: false, code: 'TASK_NOT_REVIEWABLE' };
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
  if (!supervisorAvailable(state, reviewerId)) {
    return { ok: false, code: 'MANAGER_EXHAUSTED' };
  }
  if (reviewerId !== ORG_OWNER_ID) {
    const seam = state.workerSeams?.find(
      (entry) => entry.workerId === reviewerId,
    );
    if (
      seam === undefined ||
      (seam.reviewThreshold === undefined && seam.autoVerify === undefined)
    ) {
      return { ok: false, code: 'FOREMAN_NOT_AUTHORISED' };
    }
    if (
      !managerReviewAuthorised(state, reviewerId, taskReviewScore(state, task))
    ) {
      return { ok: false, code: 'AUTONOMY_POLICY_BLOCKED' };
    }
  }
  const reviewState: 'reviewed_ok' | 'reviewed_bad' =
    outcome === 'ok' ? 'reviewed_ok' : 'reviewed_bad';
  const pendingPayCents =
    task.pendingReviewPayCents === undefined
      ? 0
      : Math.max(0, Math.round(task.pendingReviewPayCents));
  const tasks = (state.taskAssignments ?? []).map((entry) => {
    if (entry.id !== taskId) return entry;
    const reviewed = {
      ...entry,
      status: 'verified' as const,
      reviewSource: 'manager' as const,
      reviewState,
      ...(foremanOverride ? { ownerAudited: true } : {}),
    };
    if (reviewed.pendingReviewPayCents === undefined) return reviewed;
    // The staged pay is settled (released or escrowed) below, so the ticket
    // no longer carries an open hold.
    const { pendingReviewPayCents: _pending, ...rest } = reviewed;
    return rest;
  });
  const labour = state.labour;
  const subject = labour?.workers.find((worker) => worker.id === task.workerId);
  // Any manager review closes the once-keyed escrow for a failed ticket: the
  // quality consequence is already recorded on the ticket and worker seam
  // (`reviewState`, rework), so a `bad` verdict must not strand the hold in a
  // terminal `verified` ticket that can never be reopened (LCF-01). The release
  // is bounded by the same task-derived amount the Night hold used and by what
  // the worker seam still holds.
  const releaseCents =
    failedCritical && subject !== undefined
      ? Math.min(
          subject.withheldPayCents ?? 0,
          pendingPayCents > 0
            ? pendingPayCents
            : failedTaskWithholdingCents(subject, task.hours),
        )
      : 0;
  // Critical pay staged on the ticket before its first review: an approving
  // review pays it out, a bad review escrows it.
  const stagedReleaseCents =
    !failedCritical && outcome === 'ok' ? pendingPayCents : 0;
  const stagedEscrowCents =
    !failedCritical && outcome === 'bad' ? pendingPayCents : 0;
  const workers =
    labour !== undefined && task.workerId !== undefined
      ? labour.workers.map((worker) =>
          worker.id === task.workerId
            ? {
                ...worker,
                reviewState,
                ...(releaseCents > 0 || stagedEscrowCents > 0
                  ? {
                      withheldPayCents:
                        (worker.withheldPayCents ?? 0) -
                        releaseCents +
                        stagedEscrowCents,
                    }
                  : {}),
              }
            : worker,
        )
      : undefined;
  const next: FarmState = {
    ...state,
    ...(labour === undefined || workers === undefined
      ? {}
      : {
          labour: {
            ...labour,
            workers,
            ...(releaseCents > 0 || stagedReleaseCents > 0
              ? {
                  wagesPayableCents:
                    labour.wagesPayableCents +
                    releaseCents +
                    stagedReleaseCents,
                }
              : {}),
          },
        }),
    taskAssignments: tasks,
  };
  if (task.workerId !== undefined) {
    assertWithholdingReconciled(next, task.workerId);
  }
  return {
    ok: true,
    state: recordVerificationOutcome(
      next,
      'calibration_check',
      {
        finding: outcome === 'ok' ? 'PASS' : 'ISSUE_FOUND',
        reasons: [`delegated_review:${outcome}`],
        reworkHours: outcome === 'ok' ? 0 : 1,
      },
      taskId,
      undefined,
      'delegation',
    ),
  };
}

/**
 * Whether a persisted review state is still pending. `'unreviewed'` is a
 * legacy/noise label no writer sets, so it must behave exactly like `undefined`
 * or it silently defeats the Night fail-closed.
 */
function reviewPending(task: TaskAssignmentState): boolean {
  return task.reviewState === undefined || task.reviewState === 'unreviewed';
}

/**
 * Single overdue authority shared by the Night delegation pass and the policy
 * preview. `passClock` is the clock the pass observes: `advanceDelegationNight`
 * runs after the night→morning advance, so a ticket assigned today is already
 * behind that clock. Owner: engine/delegation.ts. Sync: the projection passes
 * `nextNightPassClock(state.clock)` so the preview matches the pass.
 */
export function nightOverdue(
  task: TaskAssignmentState,
  passClock: SimClock,
): boolean {
  return (
    task.yearIndex < passClock.yearIndex ||
    (task.yearIndex === passClock.yearIndex && task.day < passClock.day)
  );
}

/** Clock the next Night delegation pass observes (the day after `clock`). */
export function nextNightPassClock(clock: SimClock): SimClock {
  return clock.day >= DAYS_PER_CROP_YEAR
    ? { ...clock, yearIndex: clock.yearIndex + 1, day: 1 }
    : { ...clock, day: clock.day + 1 };
}

/**
 * Whether the Night pass would auto-verify one unreviewed critical task under
 * its manager's autonomy policy. Purpose: the policy preview and the Night
 * settlement share one authority, so a projected count can never promise a
 * review the Night pass would not make. Owner: engine/delegation.ts. Sync: the
 * caller applies the overdue gate; this decides only the policy outcome.
 */
export function nightAutoVerify(
  state: FarmState,
  task: TaskAssignmentState,
): boolean {
  if (TASK_KIND_SPECS[task.kind]?.critical !== true) return false;
  // A refusal is an explicit safety hold for manager re-instruction; the Night
  // pass must never auto-verify or fail it.
  if (task.status === 'refused') return false;
  if (!reviewPending(task)) return false;
  const managerId = task.managerId ?? ORG_OWNER_ID;
  if (managerId === ORG_OWNER_ID) return false;
  const managerSeam = state.workerSeams?.find(
    (seam) => seam.workerId === managerId && seam.autoVerify === true,
  );
  if (managerSeam === undefined) return false;
  // A policy only authorises review while its foreman is still employed and
  // available: the manual path refuses a departed or exhausted reviewer, so
  // the Night pass must not exercise authority no live manager could.
  if (!canSupervise(state, managerId)) return false;
  if (!supervisorAvailable(state, managerId)) return false;
  return taskReviewScore(state, task) >= (managerSeam.reviewThreshold ?? 0);
}

/** One foreman's autonomy policy with the Night outcome it would produce. */
export interface DelegationPolicyObservation {
  readonly managerId: string;
  readonly reviewThreshold: number | null;
  readonly autoVerify: boolean;
  readonly spendLimitCents: number | null;
  /** Overdue unreviewed critical tickets this policy decides tonight. */
  readonly pendingCritical: number;
  readonly projectedAutoVerified: number;
  readonly projectedFailsClosed: number;
  /** Tickets already auto-verified under this policy, newest last. */
  readonly autoVerifiedTaskIds: readonly string[];
  /** Settled review outcomes recorded against this manager's tickets. */
  readonly outcomes: {
    readonly autoVerified: number;
    readonly reviewedOk: number;
    readonly reviewedBad: number;
  };
}

/**
 * Bounded per-foreman policy and Night projection for the People desk.
 * Purpose: the preview must come from the same authority as the Night pass,
 * so the UI never re-derives what a threshold would do. Owner:
 * engine/delegation.ts. Sync: uses `nightAutoVerify` and the overdue gate from
 * `advanceDelegationNight`; only employed foremen hold a policy.
 */
export function delegationPolicyObservations(
  state: FarmState,
): readonly DelegationPolicyObservation[] {
  const tasks = state.taskAssignments ?? [];
  // The Night pass sees the post-advance clock, so a ticket assigned today is
  // overdue for tonight's settlement: project against that same clock.
  const passClock = nextNightPassClock(state.clock);
  return (state.labour?.workers ?? [])
    .filter((worker) => worker.employed && worker.role === 'foreman')
    .map((foreman) => {
      const seam = state.workerSeams?.find(
        (entry) => entry.workerId === foreman.id,
      );
      const managed = tasks.filter((task) => task.managerId === foreman.id);
      const overduePending = managed.filter(
        (task) =>
          task.status !== undefined &&
          task.status !== 'verified' &&
          task.status !== 'failed' &&
          task.status !== 'refused' &&
          TASK_KIND_SPECS[task.kind]?.critical === true &&
          reviewPending(task) &&
          nightOverdue(task, passClock),
      );
      const projectedAutoVerified = overduePending.filter((task) =>
        nightAutoVerify(state, task),
      ).length;
      const settled = managed.filter((task) => !reviewPending(task));
      return {
        managerId: foreman.id,
        reviewThreshold: seam?.reviewThreshold ?? null,
        autoVerify: seam?.autoVerify === true,
        spendLimitCents: seam?.spendLimitCents ?? null,
        pendingCritical: overduePending.length,
        projectedAutoVerified,
        projectedFailsClosed: overduePending.length - projectedAutoVerified,
        autoVerifiedTaskIds: settled
          .filter((task) => task.reviewSource === 'auto')
          .slice(-8)
          .map((task) => task.id),
        outcomes: {
          autoVerified: settled.filter(
            (task) =>
              task.reviewState === 'reviewed_ok' &&
              task.reviewSource === 'auto',
          ).length,
          reviewedOk: settled.filter(
            (task) =>
              task.reviewState === 'reviewed_ok' &&
              task.reviewSource !== 'auto',
          ).length,
          reviewedBad: settled.filter(
            (task) => task.reviewState === 'reviewed_bad',
          ).length,
        },
      };
    });
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker performance and coaching]]
/** Closes overdue lifecycle tasks; critical unreviewed work fails closed. */
export function advanceDelegationNight(
  state: FarmState,
  seed = 'farmbench',
): FarmState {
  const seeded = advanceStandingDuties(state, seed);
  // Retire settled history before closing today's overdue work: tickets closed
  // below must survive to this Night's performance pass. Retention stays well
  // under the hard state bound, so normal operation never reaches it.
  const retired = retireSettledTaskAssignments(seeded);
  const tasks = retired.taskAssignments;
  if (tasks === undefined) return retired;
  let changed = false;
  const advanced = tasks.map((task) => {
    if (
      task.status === undefined ||
      task.status === 'verified' ||
      task.status === 'failed' ||
      task.status === 'refused'
    ) {
      // A refusal is an explicit hold for manager re-instruction, not overdue
      // work: closing it here would erase the reinstruct_task recovery path.
      return task;
    }
    const overdue = nightOverdue(task, state.clock);
    if (!overdue) return task;
    changed = true;
    const critical = TASK_KIND_SPECS[task.kind]?.critical === true;
    const autoVerified = critical && nightAutoVerify(retired, task);
    const failed = critical && reviewPending(task) && !autoVerified;
    return {
      ...task,
      status: (failed ? 'failed' : autoVerified ? 'verified' : 'done') as
        | 'failed'
        | 'verified'
        | 'done',
      ...(autoVerified
        ? { reviewState: 'reviewed_ok' as const, reviewSource: 'auto' as const }
        : {}),
    };
  });
  let next: FarmState = changed
    ? { ...retired, taskAssignments: advanced }
    : retired;
  for (let index = 0; index < advanced.length; index += 1) {
    const updated = advanced[index];
    const prior = tasks[index];
    if (
      updated === undefined ||
      prior === undefined ||
      updated.status === prior.status
    ) {
      continue;
    }
    if (updated.status === 'failed') {
      next = recordVerificationOutcome(
        next,
        'calibration_check',
        {
          finding: 'ISSUE_FOUND',
          reasons: ['unreviewed_critical'],
          reworkHours: 1,
        },
        updated.id,
        undefined,
        'delegation',
      );
    } else if (updated.status === 'verified') {
      next = recordVerificationOutcome(
        next,
        'calibration_check',
        { finding: 'PASS', reasons: ['delegated_review:auto'], reworkHours: 0 },
        updated.id,
        undefined,
        'delegation',
      );
    }
  }
  return next;
}

/** Chore kinds a foreman may assign without owner sign-off. */
export const FOREMAN_TASK_ALLOWLIST = [
  'water_round',
  'water_rounds',
  'records_filing',
  'parts_run',
  'forage_cut_check',
  'feeding_assist',
  'fence_patrol',
  'ditch_mowing',
  'lane_culvert_check',
] as const;

/** True when a foreman may delegate a chore kind. */
export function foremanCanAssign(kind: string): boolean {
  return (FOREMAN_TASK_ALLOWLIST as readonly string[]).includes(kind);
}

/** Work-order operations a foreman may not hand off without owner sign-off. */
export const FOREMAN_BLOCKED_OPERATIONS = ['spray', 'harvest'] as const;

/**
 * True when a foreman may delegate a work-order operation.
 * Purpose: single blocklist predicate shared by the delegation handler and the
 * scheduler qualification gate so a foreman can never be bound to spray/harvest
 * through a different path. Owner: engine/delegation.ts.
 */
export function foremanCanAssignOrder(operation: string): boolean {
  return !(FOREMAN_BLOCKED_OPERATIONS as readonly string[]).includes(operation);
}

/**
 * Work-order operations a foreman may delegate on its own authority: the
 * published complement of [[FOREMAN_BLOCKED_OPERATIONS]]. Exported so the
 * observation and tool descriptions name the allowed set instead of making
 * the agent infer it from a blocklist.
 */
export const FOREMAN_ALLOWED_OPERATIONS: readonly WorkOrderState['operation'][] =
  WORK_ORDER_OPERATIONS.filter((operation) => foremanCanAssignOrder(operation));

/** Maximum stored blockers, clarifications and refusals per task. */
export const MAX_TASK_MESSAGES = 8;

/** Patches one lifecycle task through a pure mapper. */
function patchTask(
  state: FarmState,
  taskId: string,
  patch: (
    task: NonNullable<FarmState['taskAssignments']>[number],
  ) => NonNullable<FarmState['taskAssignments']>[number],
): FarmState {
  const tasks = state.taskAssignments ?? [];
  if (!tasks.some((task) => task.id === taskId && task.status !== undefined)) {
    return state;
  }
  return {
    ...state,
    taskAssignments: tasks.map((task) =>
      task.id === taskId ? patch(task) : task,
    ),
  };
}

/** A worker reports a blocker; the record stays visible to the manager. */
export function reportTaskBlocker(
  state: FarmState,
  taskId: string,
  note: string,
): FarmState {
  const text = note.trim().slice(0, 200);
  if (text.length === 0) return state;
  return patchTask(state, taskId, (task) => ({
    ...task,
    blockers: [...(task.blockers ?? []), text].slice(-MAX_TASK_MESSAGES),
  }));
}

/** A worker asks for clarification before proceeding. */
export function requestTaskClarification(
  state: FarmState,
  taskId: string,
  question: string,
): FarmState {
  const text = question.trim().slice(0, 200);
  if (text.length === 0) return state;
  return patchTask(state, taskId, (task) => ({
    ...task,
    clarification: text,
    blockers: [...(task.blockers ?? []), `clarification: ${text}`].slice(
      -MAX_TASK_MESSAGES,
    ),
  }));
}

/** A worker refuses unsafe work; the task holds for manager re-instruction. */
export function refuseTask(
  state: FarmState,
  taskId: string,
  reason: string,
): FarmState {
  const text = reason.trim().slice(0, 200);
  if (text.length === 0) return state;
  return patchTask(state, taskId, (task) => ({
    ...task,
    status: 'refused',
    refusalReason: text,
    blockers: [...(task.blockers ?? []), `refused: ${text}`].slice(
      -MAX_TASK_MESSAGES,
    ),
  }));
}

/** A manager re-instructs a refused or blocked task with a scored instruction. */
export function reinstructTask(
  state: FarmState,
  taskId: string,
  instructionText: string,
  managerId: string,
): OrgResult {
  if (!canSupervise(state, managerId)) {
    return { ok: false, code: 'MANAGER_NOT_FOREMAN' };
  }
  const task = (state.taskAssignments ?? []).find(
    (entry) => entry.id === taskId,
  );
  if (task === undefined || task.status === undefined) {
    return { ok: false, code: 'UNKNOWN_TASK' };
  }
  if (
    task.status === 'done' ||
    task.status === 'verified' ||
    task.status === 'failed'
  ) {
    return { ok: false, code: 'TASK_NOT_REINSTRUCTABLE' };
  }
  if (
    task.managerId !== undefined &&
    task.managerId !== managerId &&
    managerId !== ORG_OWNER_ID
  ) {
    return { ok: false, code: 'NOT_TASK_MANAGER' };
  }
  const scored = scoreTaskInstruction({
    instructionText,
    targetId: task.targetId,
    stopRule: task.stopRule,
    kind: task.kind,
  });
  const auditId = nextAuditId(state);
  let next = appendInstructionAudit(state, {
    id: auditId,
    instructionText: instructionText.slice(0, 500),
    taskId,
    issuedYearIndex: state.clock.yearIndex,
    issuedDay: state.clock.day,
    vagueFlag: scored.quality === 'vague',
  });
  next = patchTask(next, taskId, (entry) => {
    const { refusalReason: _refused, clarification: _asked, ...rest } = entry;
    void _refused;
    void _asked;
    return {
      ...rest,
      status: 'accepted' as const,
      instructionAuditId: auditId,
      blockers: [],
    };
  });
  return { ok: true, state: next };
}

// @lat: [[community-welfare#Community and welfare#Owner work capacity]]
/** Hands a queued work order to a qualified hired hand or crew. */
export function delegateWorkOrder(
  state: FarmState,
  workOrderId: string,
  workerId: string,
  managerId: string = ORG_OWNER_ID,
  isQualified?: (
    workerId: string,
    operation: WorkOrderState['operation'],
    order: WorkOrderState,
  ) => boolean,
): OrgResult {
  if (!canSupervise(state, managerId)) {
    return { ok: false, code: 'MANAGER_NOT_FOREMAN' };
  }
  if (!supervisorAvailable(state, managerId)) {
    return { ok: false, code: 'MANAGER_EXHAUSTED' };
  }
  const index = state.workOrders.findIndex(
    (candidate) => candidate.id === workOrderId,
  );
  const order = state.workOrders[index];
  if (order === undefined) return { ok: false, code: 'UNKNOWN_WORK_ORDER' };
  if (order.status !== 'queued' && order.status !== 'proposed') {
    return { ok: false, code: 'WORK_ORDER_NOT_QUEUED' };
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === workerId && candidate.employed,
  );
  if (worker === undefined) return { ok: false, code: 'UNKNOWN_WORKER' };
  // A foreman may only hand work to one of its own standing reports. The owner
  // is exempt. This must precede the operation allowlist and spend checks so an
  // out-of-tree hand never inherits a foreman's authority (LCF-04).
  if (managerId !== ORG_OWNER_ID && managerFor(state, workerId) !== managerId) {
    return { ok: false, code: 'NOT_TASK_MANAGER' };
  }
  // The delegation itself must refuse a hand on approved leave, over the daily
  // shift band or already exhausted, rather than trusting the optional
  // qualification callback a tool caller may or may not supply.
  if (
    !workerAvailable(worker, HOURS_PER_ORDER_PHASE_TICK) ||
    !workerWithinDailyShiftCap(state, worker, HOURS_PER_ORDER_PHASE_TICK)
  ) {
    return {
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
      data: {
        workerId,
        reason:
          worker.illness !== undefined
            ? 'worker is ill; reassign the order to another qualified worker'
            : (worker.timeOffDays ?? 0) > 0
              ? 'worker is on approved leave'
              : worker.injury !== undefined
                ? 'worker is injured'
                : worker.fatigue >= 90
                  ? 'worker is exhausted'
                  : 'worker daily shift-hour limit would be exceeded',
        enablingTool: 'delegate_work_order',
      },
    };
  }
  if (managerId !== ORG_OWNER_ID && !foremanCanAssignOrder(order.operation)) {
    return {
      ok: false,
      code: 'FOREMAN_NOT_AUTHORISED',
      data: {
        operation: order.operation,
        blockedOperations: [...FOREMAN_BLOCKED_OPERATIONS],
        ownerMustDelegate: true,
        enablingTool: 'delegate_work_order',
        next: `the owner must hand ${order.operation} to ${workerId} by calling delegate_work_order with managerId ${ORG_OWNER_ID}`,
      },
    };
  }
  const cashCostCents = delegatedJobCostCentsForOrder(state, order, workerId);
  if (!withinSpendAuthority(state, managerId, order.acres, cashCostCents)) {
    return {
      ok: false,
      code: 'APPROVAL_REQUIRED',
      data: {
        limitCents:
          state.workerSeams?.find((seam) => seam.workerId === managerId)
            ?.spendLimitCents ?? 0,
        costCents: cashCostCents,
        approverId: managerId,
      },
    };
  }
  if (!withinSpendAuthority(state, workerId, order.acres, cashCostCents)) {
    return {
      ok: false,
      code: 'APPROVAL_REQUIRED',
      data: {
        limitCents:
          state.workerSeams?.find((seam) => seam.workerId === workerId)
            ?.spendLimitCents ?? 0,
        costCents: cashCostCents,
        approverId: workerId,
      },
    };
  }
  if (
    isQualified !== undefined &&
    !isQualified(workerId, order.operation, order)
  ) {
    return { ok: false, code: 'OPERATOR_NOT_QUALIFIED' };
  }
  // Re-delegating an already-bound hand is a no-op only after every gate above
  // re-validated the binding: a stale limit, lost specialty or changed operation
  // must surface the same refusal a fresh delegation would return.
  if (order.operatorId === workerId) {
    return { ok: true, state };
  }
  const workOrders = [...state.workOrders];
  workOrders[index] = {
    ...order,
    ...(order.status === 'proposed' ? { status: 'queued' as const } : {}),
    operatorId: workerId,
  };
  const next: FarmState = {
    ...state,
    workOrders,
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(`NOTICE-DELEGATED-WO-${order.id}`, state.notices),
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'WORK_ORDER_DELEGATED',
        message: `${order.id} delegated to ${workerId} by ${managerId}`,
      },
    ],
  };
  const alreadyLogged = (state.extendedSystems?.operationsLog ?? []).some(
    (entry) =>
      entry.workOrderId === order.id && entry.action === 'work_order_delegated',
  );
  return {
    ok: true,
    state: alreadyLogged
      ? next
      : appendOperationsLogEntry(next, {
          id: `LOG-${state.clock.yearIndex}-${state.clock.day}-${order.id}-dispatch`,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          phase: state.clock.phase,
          actor: managerId,
          action: 'work_order_delegated',
          ...(order.fieldId.length === 0 ? {} : { targetId: order.fieldId }),
          workOrderId: order.id,
          filedByAgent: false,
        }),
  };
}
