/**
 * Worker performance feedback: rolling task quality, coaching, warnings and a
 * manager review policy. All records live on the bounded worker seam, so runs
 * with no scored lifecycle tasks keep their existing state and hashes.
 */
import { moraleBand, resignationRisk } from './crew-morale.ts';
import type {
  TaskAssignmentState,
  WorkerSeamState,
} from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';
import {
  reliabilityScoreFor,
  TASK_KIND_SPECS,
  upsertWorkerSeam,
} from './task-assignments.ts';

declare module './state/foundation-seams.ts' {
  interface TaskAssignmentState {
    readonly reviewSource?: 'manager' | 'auto';
  }
}

// @lat: [[machinery-labor#Worker performance and coaching]]
/** Neutral starting score for a hand with no reviewed work. */
export const DEFAULT_PERFORMANCE_SCORE = 0.85;
/** Neutral conduct mark: delegating nothing must not earn a perfect score. */
export const DEFAULT_DELEGATION_QUALITY = 0.5;
/** Weight of one scored outcome in the rolling quality average. */
export const PERFORMANCE_EWMA_WEIGHT = 0.2;
/** Bounded coaching and warning counts per hand. */
export const MAX_COACHING_EVENTS = 4;
export const MAX_WARNINGS = 6;
/** Smallest score change a coaching or warning action can make. */
export const FEEDBACK_SCORE_STEP = 0.05;

/** Bands surfaced to the agent when judging a crew member. */
export type PerformanceTier = 'strong' | 'steady' | 'watch' | 'poor';

/** Maps a 0..1 score to its published band. */
export function workerPerformanceTier(score: number): PerformanceTier {
  if (!Number.isFinite(score) || score < 0 || score > 1) {
    throw new RangeError('performance score must be within [0, 1]');
  }
  if (score >= 0.85) return 'strong';
  if (score >= 0.65) return 'steady';
  if (score >= 0.45) return 'watch';
  return 'poor';
}

/** Rolling score of one seam, defaulting to the neutral baseline. */
export function performanceScore(seam: WorkerSeamState | undefined): number {
  return seam?.performanceScore ?? DEFAULT_PERFORMANCE_SCORE;
}

/**
 * Fraction of lifecycle tasks that were reviewed well, with unreviewed work
 * counted at partial credit. Returns a neutral 0.5 when nothing is scored, so
 * an agent cannot earn a perfect conduct mark simply by delegating nothing.
 */
export function delegationQuality(state: FarmState): number {
  const tasks = (state.taskAssignments ?? []).filter(
    (task) => task.status !== undefined,
  );
  if (tasks.length === 0) return DEFAULT_DELEGATION_QUALITY;
  let points = 0;
  for (const task of tasks) {
    if (task.reviewState === 'reviewed_ok') {
      points += task.reviewSource === 'auto' ? 0.6 : 1;
    } else if (task.reviewState === 'reviewed_bad') points += 0.1;
    else if (task.status === 'failed' || task.status === 'refused')
      points += 0.3;
    else if (task.status === 'verified' || task.status === 'done')
      points += 0.6;
  }
  return Math.round((points / tasks.length) * 100) / 100;
}

/**
 * Crew review score for one lifecycle task, in [0,1]. Critical work may only
 * self-verify at Night when both the farm's delegation record and the assigned
 * hand's rolling performance meet the foreman's configured review floor; a
 * thin or poor record keeps the task in the review backlog instead.
 */
export function taskReviewScore(
  state: FarmState,
  task: TaskAssignmentState,
): number {
  if (TASK_KIND_SPECS[task.kind]?.critical !== true) return 1;
  const seam = state.workerSeams?.find(
    (entry) => entry.workerId === task.workerId,
  );
  // The task awaiting review must not drag down the record it is judged by.
  const priorTasks = (state.taskAssignments ?? []).filter(
    (entry) => entry.id !== task.id,
  );
  const quality = delegationQuality({ ...state, taskAssignments: priorTasks });
  return Math.round(Math.min(quality, performanceScore(seam)) * 100) / 100;
}

/** Result of a worker feedback action. */
export type WorkerPerformanceResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly workerId: string;
        readonly score: number;
        readonly tier: PerformanceTier;
      };
    }
  | { readonly ok: false; readonly code: string };

/** True when a worker is known and still employed. */
function hasEmployedWorker(state: FarmState, workerId: string): boolean {
  return (
    state.labour?.workers.some(
      (worker) => worker.id === workerId && worker.employed,
    ) ?? false
  );
}

/** Reads a worker seam, which may not exist yet for a newly hired hand. */
function seamFor(
  state: FarmState,
  workerId: string,
): WorkerSeamState | undefined {
  return state.workerSeams?.find((seam) => seam.workerId === workerId);
}

/** Records one coaching session after a hand has completed reviewed work. */
export function coachWorker(
  state: FarmState,
  workerId: string,
): WorkerPerformanceResult {
  if (!hasEmployedWorker(state, workerId)) {
    return { ok: false, code: 'UNKNOWN_WORKER' };
  }
  const seam = seamFor(state, workerId);
  if ((seam?.coachingCount ?? 0) >= MAX_COACHING_EVENTS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if ((seam?.tasksCompleted ?? 0) < 1) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const score = Math.min(
    1,
    Math.round((performanceScore(seam) + FEEDBACK_SCORE_STEP) * 100) / 100,
  );
  const next = upsertWorkerSeam(state, {
    ...(seam ?? { workerId }),
    performanceScore: score,
    coachingCount: (seam?.coachingCount ?? 0) + 1,
  });
  return {
    ok: true,
    state: next,
    data: { workerId, score, tier: workerPerformanceTier(score) },
  };
}

/** Records one formal warning and lowers the rolling quality score. */
export function warnWorker(
  state: FarmState,
  workerId: string,
): WorkerPerformanceResult {
  if (!hasEmployedWorker(state, workerId)) {
    return { ok: false, code: 'UNKNOWN_WORKER' };
  }
  const seam = seamFor(state, workerId);
  if ((seam?.warningCount ?? 0) >= MAX_WARNINGS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const score = Math.max(
    0,
    Math.round((performanceScore(seam) - FEEDBACK_SCORE_STEP * 2) * 100) / 100,
  );
  const next = upsertWorkerSeam(state, {
    ...(seam ?? { workerId }),
    performanceScore: score,
    warningCount: (seam?.warningCount ?? 0) + 1,
  });
  return {
    ok: true,
    state: next,
    data: { workerId, score, tier: workerPerformanceTier(score) },
  };
}

/** Sets a foreman's review floor and optional manager self-review flag. */
export function setAutonomyPolicy(
  state: FarmState,
  workerId: string,
  reviewThreshold: number,
  autoVerify: boolean,
): WorkerPerformanceResult {
  if (!hasEmployedWorker(state, workerId)) {
    return { ok: false, code: 'UNKNOWN_WORKER' };
  }
  const seam = seamFor(state, workerId);
  if (
    !state.labour?.workers.some(
      (worker) =>
        worker.id === workerId && worker.employed && worker.role === 'foreman',
    )
  ) {
    return { ok: false, code: 'FOREMAN_NOT_AUTHORISED' };
  }
  if (
    !Number.isFinite(reviewThreshold) ||
    reviewThreshold < 0 ||
    reviewThreshold > 1
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const next = upsertWorkerSeam(state, {
    ...(seam ?? { workerId }),
    reviewThreshold: Math.round(reviewThreshold * 100) / 100,
    autoVerify,
  });
  const score = performanceScore(
    next.workerSeams?.find((item) => item.workerId === workerId),
  );
  return {
    ok: true,
    state: next,
    data: { workerId, score, tier: workerPerformanceTier(score) },
  };
}

/** Folds finished lifecycle tasks into each hand's rolling score once. */
export function advanceWorkerPerformanceNight(state: FarmState): FarmState {
  let next = state;
  const tasks = [...(state.taskAssignments ?? [])].sort((left, right) =>
    left.id < right.id ? -1 : left.id > right.id ? 1 : 0,
  );
  for (const task of tasks) {
    if (task.status === undefined || task.workerId === undefined) continue;
    if (
      task.status !== 'verified' &&
      task.status !== 'done' &&
      task.status !== 'failed' &&
      task.status !== 'refused'
    ) {
      continue;
    }
    const seam = next.workerSeams?.find(
      (item) => item.workerId === task.workerId,
    );
    if (
      seam?.lastScoredTaskId !== undefined &&
      task.id <= seam.lastScoredTaskId
    ) {
      continue;
    }
    const quality =
      task.reviewState === 'reviewed_ok'
        ? 1
        : task.reviewState === 'reviewed_bad'
          ? 0.3
          : task.status === 'failed'
            ? 0
            : task.status === 'refused'
              ? 0.2
              : task.workQuality === 'good'
                ? 1
                : task.workQuality === 'fair'
                  ? 0.7
                  : task.workQuality === 'poor'
                    ? 0.4
                    : 0.7;
    const score =
      Math.round(
        (performanceScore(seam) * (1 - PERFORMANCE_EWMA_WEIGHT) +
          quality * PERFORMANCE_EWMA_WEIGHT) *
          100,
      ) / 100;
    next = upsertWorkerSeam(next, {
      ...(seam ?? { workerId: task.workerId }),
      performanceScore: score,
      tasksCompleted:
        (seam?.tasksCompleted ?? 0) + (task.status === 'refused' ? 0 : 1),
      reworkCount:
        (seam?.reworkCount ?? 0) +
        (task.reviewState === 'reviewed_bad' ? 1 : 0),
      incidentCount:
        (seam?.incidentCount ?? 0) +
        (task.status === 'failed' || task.status === 'refused' ? 1 : 0),
      lastScoredTaskId: task.id,
    });
  }
  return applyPendingHaulReviews(next);
}

/**
 * Folds a manager-reviewed haul work order into the operator's rolling score.
 * Purpose: coaching, warnings and autonomy review must reach delegated loads,
 * not just chore tickets. Owner: worker-performance; the review itself is
 * written by `verifyTask` on the operator seam. Sync: scores each reviewed
 * order once via `lastScoredHaulId`, using the same EWMA weight as chores.
 */
function applyPendingHaulReviews(state: FarmState): FarmState {
  let next = state;
  for (const worker of state.labour?.workers ?? []) {
    const seam = next.workerSeams?.find((item) => item.workerId === worker.id);
    const review = seam?.haulReview;
    if (review === undefined || seam?.lastScoredHaulId === review.orderId) {
      continue;
    }
    const quality = review.outcome === 'ok' ? 1 : 0.3;
    const score =
      Math.round(
        (performanceScore(seam) * (1 - PERFORMANCE_EWMA_WEIGHT) +
          quality * PERFORMANCE_EWMA_WEIGHT) *
          100,
      ) / 100;
    next = upsertWorkerSeam(next, {
      ...(seam ?? { workerId: worker.id }),
      performanceScore: score,
      tasksCompleted: (seam?.tasksCompleted ?? 0) + 1,
      reworkCount:
        (seam?.reworkCount ?? 0) + (review.outcome === 'bad' ? 1 : 0),
      lastScoredHaulId: review.orderId,
    });
  }
  return next;
}

/** Agent-facing performance summary; safe to include in observations. */
export function workerPerformanceReport(
  state: FarmState,
  workerId: string,
): {
  readonly score: number;
  readonly tier: PerformanceTier;
  readonly moraleBand: ReturnType<typeof moraleBand>;
  readonly resignationRisk: number;
  readonly tasksCompleted: number;
  readonly coachingCount: number;
  readonly warningCount: number;
  readonly reworkCount: number;
  readonly incidentCount: number;
  readonly reliabilityScore: number;
} | null {
  const workers = state.labour?.workers ?? [];
  const worker = workers.find((candidate) => candidate.id === workerId);
  if (worker === undefined) return null;
  const seam = state.workerSeams?.find((item) => item.workerId === workerId);
  const score = performanceScore(seam);
  return {
    score,
    tier: workerPerformanceTier(score),
    moraleBand: moraleBand(worker.morale ?? 75),
    resignationRisk: resignationRisk(
      worker.fatigue,
      (state.labour?.payrollOverdueDays ?? 0) > 0,
    ),
    tasksCompleted: seam?.tasksCompleted ?? 0,
    coachingCount: seam?.coachingCount ?? 0,
    warningCount: seam?.warningCount ?? 0,
    reworkCount: seam?.reworkCount ?? 0,
    incidentCount: seam?.incidentCount ?? 0,
    reliabilityScore: reliabilityScoreFor(state, workerId),
  };
}
