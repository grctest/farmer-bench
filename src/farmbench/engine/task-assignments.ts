/**
 * One-off chore delegation: pure instruction scoring, reliability rolls,
 * bonus/raise effects, CDL/exemption gates, contractor spec terms and
 * instruction-audit linkage. Owns no dispatch loop; fatigue and pay stay in the
 * labour modules, capacity in the scheduler, machine checks in verification.
 */
import { absoluteRunDay } from '../core/calendar.ts';
import { FarmBenchValidationError } from '../core/errors.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  fatigueGainForHours,
  type WorkerState,
  workerWithinDailyShiftCap,
} from './labor.ts';
import {
  FIELD_WORK_MIN_SKILL,
  onboardingHoursFactorForWorker,
  onboardingPhaseForDay,
  onboardingRampDaysRemaining,
} from './labour-ramp.ts';

export {
  FIELD_WORK_MIN_SKILL,
  ONBOARDING_HOURS_MULTIPLIER,
  onboardingPhaseForDay,
} from './labour-ramp.ts';

import { evaluateWorkSafety } from './safety.ts';
import {
  FOUNDATION_BOUNDS,
  type InstructionAuditState,
  TASK_KINDS,
  type TaskAssignmentState,
  type TaskKind,
  type WorkerSeamState,
} from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';

/** Published chore specs: base hours, minimum skill and supervision rules. */
export interface ChoreSpec {
  readonly label: string;
  readonly baseHours: number;
  readonly minSkill: number;
  /** Critical chores need an explicit stop rule; without one they cost extra. */
  readonly critical: boolean;
  /** Workers below this skill need a named escalation contact on night stock work. */
  readonly escalationBelowSkill?: number;
  /** Pay uplift for unsocial hours; absent for daytime chores. */
  readonly nightPremiumMultiplier?: number;
  /** Earned certifications a hand must hold before taking this chore. */
  readonly requiredCertifications?: readonly string[];
}

// @lat: [[engine-support#Engine support utilities#Timing and task assignment]]
/** Shared task kind specs constant used across task assignments calculations. */
export const TASK_KIND_SPECS: Readonly<
  Record<TaskKind, ChoreSpec> & { flower_cut?: ChoreSpec }
> = {
  night_check: {
    label: 'Night stock check',
    baseHours: 2,
    minSkill: 0.3,
    critical: true,
    escalationBelowSkill: 0.8,
    nightPremiumMultiplier: 1.25,
  },
  lambing_watch: {
    label: 'Lambing/calving watch',
    baseHours: 4,
    minSkill: 0.6,
    critical: true,
    escalationBelowSkill: 0.8,
    nightPremiumMultiplier: 1.25,
  },
  scouting_transect: {
    label: 'Scouting transect',
    baseHours: 1.5,
    minSkill: FIELD_WORK_MIN_SKILL,
    critical: true,
  },
  water_round: {
    label: 'Water round',
    baseHours: 1,
    minSkill: 0.3,
    critical: false,
  },
  records_filing: {
    label: 'Records filing',
    baseHours: 1,
    minSkill: 0.3,
    critical: false,
  },
  parts_run: {
    label: 'Parts run',
    baseHours: 2,
    minSkill: FIELD_WORK_MIN_SKILL,
    critical: false,
  },
  forage_cut_check: {
    label: 'Forage cut check',
    baseHours: 1,
    minSkill: FIELD_WORK_MIN_SKILL,
    critical: false,
  },
  feeding_assist: {
    label: 'Feeding assist',
    baseHours: 1.5,
    minSkill: 0.3,
    critical: false,
  },
  spray: {
    label: 'Crop protection application',
    baseHours: 2,
    minSkill: 0.6,
    critical: true,
    requiredCertifications: ['sprayer_applicator', 'wps_handler'],
  },
  spray_guard: {
    label: 'Spray guard',
    baseHours: 2,
    minSkill: FIELD_WORK_MIN_SKILL,
    critical: true,
  },
  harvest_support: {
    label: 'Harvest support',
    baseHours: 3,
    minSkill: FIELD_WORK_MIN_SKILL,
    critical: true,
  },
  fence_patrol: {
    label: 'Fence patrol',
    baseHours: 1.5,
    minSkill: 0.3,
    critical: false,
  },
  ditch_mowing: {
    label: 'Ditch and fence-row mowing with noxious-weed check',
    baseHours: 2,
    minSkill: 0.4,
    critical: true,
  },
  lane_culvert_check: {
    label: 'Lane, culvert and field-entrance check',
    baseHours: 1.5,
    minSkill: 0.4,
    critical: false,
  },
  milking: {
    label: 'Parlor milking round',
    baseHours: 1.5,
    minSkill: 0.5,
    critical: false,
  },
  water_rounds: {
    label: 'Water rounds',
    baseHours: 1,
    minSkill: 0.3,
    critical: false,
  },
  flower_cut: {
    label: 'Flower cut',
    baseHours: 4,
    minSkill: 0.6,
    critical: false,
  },
};

/** Vague instructions waste capacity: surcharge applied to effective hours. */
export const VAGUE_HOURS_MULTIPLIER = 1.5;
/** Overtime band: hours above a hand's shift are paid at this multiple. */
export const TASK_OVERTIME_MULTIPLIER = 1.5;
/** Minimum instruction wording: fewer words is always vague. */
export const MIN_INSTRUCTION_WORDS = 4;
/** Minimum instruction wording: shorter text is always vague. */
export const MIN_INSTRUCTION_CHARS = 16;
// @lat: [[machinery-labor#Machinery, labor, and stores#Worker performance and coaching]]
/** Default reliability when a worker seam records none (provisional). */
export const DEFAULT_RELIABILITY_SCORE = 0.85;
/** Late-arrival probability once a worker has shown up (provisional). */
export const LATE_ARRIVAL_PROB = 0.1;
/** Late arrivals lose this share of the booked hours. */
export const LATE_ARRIVAL_HOURS_LOSS = 0.25;
/** Statute farm CDL exemption radius in miles (provisional published limit). */
export const FARM_CDL_EXEMPT_MILES = 150;
/** Kilometres per statute mile. */
export const KM_PER_MILE = 1.609344;
/** Documented contractor cancellation term: 25% of a locked booking. */
export const CONTRACTOR_SPEC_CANCELLATION_PCT = 0.25;
/** Night-check morale cost: unsocial hours without thanks wear people down. */
export const NIGHT_TASK_MORALE_COST = 2;
/** No-show morale cost: the rota gap the rest of the crew absorbs. */
export const NOSHOW_MORALE_COST = 3;

/**
 * Task-kind odds coupling: a same-day night_check or lambing_watch halves
 * unattended-loss odds, a spray_guard halves drift-complaint odds. Coefficients are
 * provisional and multiplicative.
 */
export const NIGHT_CHECK_LOSS_COVER_FACTOR = 0.5;
/** Shared lambing watch loss cover factor constant used across task assignments calculations. */
export const LAMBING_WATCH_LOSS_COVER_FACTOR = 0.5;
/** Shared spray guard drift cover factor constant used across task assignments calculations. */
export const SPRAY_GUARD_DRIFT_COVER_FACTOR = 0.5;

/** True when a task of the given kind is assigned on the given crop-year day. */
export function hasTaskCover(
  state: Pick<FarmState, 'taskAssignments'>,
  kind: TaskKind,
  yearIndex: number,
  day: number,
): boolean {
  return (state.taskAssignments ?? []).some(
    (task) =>
      task.kind === kind &&
      task.yearIndex === yearIndex &&
      task.day === day &&
      // A worker who never showed cannot cover the night or a spray pass.
      task.attendance !== 'no_show',
  );
}

/** Unattended-loss odds factor from same-day night/lambing cover (≤1). */
export function unattendedLossCoverFactor(
  state: Pick<FarmState, 'taskAssignments'>,
  yearIndex: number,
  day: number,
): number {
  let factor = 1;
  if (hasTaskCover(state, 'night_check', yearIndex, day)) {
    factor *= NIGHT_CHECK_LOSS_COVER_FACTOR;
  }
  if (hasTaskCover(state, 'lambing_watch', yearIndex, day)) {
    factor *= LAMBING_WATCH_LOSS_COVER_FACTOR;
  }
  return factor;
}

// @lat: [[crop-operations#Crop operations#Interventions]]
/** Drift-complaint odds factor from same-day spray-guard cover (≤1). */
export function sprayGuardCoverFactor(
  state: Pick<FarmState, 'taskAssignments'>,
  yearIndex: number,
  day: number,
): number {
  return hasTaskCover(state, 'spray_guard', yearIndex, day)
    ? SPRAY_GUARD_DRIFT_COVER_FACTOR
    : 1;
}

/** Provisional one-way distances (km) for haul destinations. */
const HAUL_DISTANCE_KM: Readonly<Record<string, number>> = {
  elevator: 18,
  spot_elevator: 18,
  coop_contract: 28,
  processor: 42,
  feed_mill: 24,
  food_hub: 35,
  direct_csa: 12,
  // A regional export terminal sits outside the 150-mile farm CDL exemption
  // (420 km ≈ 261 mi), so the exemption gate is reachable from the public
  // haul surface instead of being permanently satisfied by local buyers.
  export_terminal: 420,
};

/** Returns the provisional one-way haul distance for a destination. */
export function haulDistanceKmForDest(dest: string): number {
  return HAUL_DISTANCE_KM[dest] ?? 18;
}

/** Converts haul kilometres to statute miles. */
export function haulMilesForKm(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new RangeError('haul distance must be finite and non-negative');
  }
  return distanceKm / KM_PER_MILE;
}

/** True when the haul stays inside the farm CDL exemption radius. */
export function haulWithinCdlExemption(
  distanceKm: number,
  exemptMiles: number,
): boolean {
  if (!Number.isFinite(exemptMiles) || exemptMiles < 0) {
    throw new RangeError('CDL exemption miles must be finite and non-negative');
  }
  return haulMilesForKm(distanceKm) <= exemptMiles;
}

/** CDL/exemption gate for haul and machine-transport activation. */
export function cdlGateForHaul(input: {
  readonly distanceKm: number;
  readonly exemptMiles: number;
  readonly certifications: readonly string[];
}): {
  readonly code: 'OK' | 'REGULATORY_BLOCK';
  readonly reasons: readonly string[];
} {
  const gate = evaluateWorkSafety({
    task: 'truck_transport',
    certifications: input.certifications.filter(
      (
        cert,
      ): cert is
        | 'sprayer_applicator'
        | 'cdl'
        | 'equipment_training'
        | 'wps_handler' =>
        cert === 'sprayer_applicator' ||
        cert === 'cdl' ||
        cert === 'equipment_training' ||
        cert === 'wps_handler',
    ),
    distanceKm: input.distanceKm,
    cdlRequired: !haulWithinCdlExemption(input.distanceKm, input.exemptMiles),
  });
  return {
    code: gate.code === 'OK' ? 'OK' : 'REGULATORY_BLOCK',
    reasons: gate.reasons,
  };
}

/** Returns true when a string names a one-off chore kind. */
export function isTaskKind(value: string): value is TaskKind {
  return (TASK_KINDS as readonly string[]).includes(value);
}

/** Counts instruction words without pretending to understand intent. */
export function instructionWordCount(instructionText: string): number {
  return instructionText.trim().split(/\s+/).filter(Boolean).length;
}

/** True when the instruction names a stable work id (F-/WO-/H-/HERD-/W-/M-). */
export function mentionsWorkId(instructionText: string): boolean {
  return /\b(?:F|WO|L|M|W|H|HERD)-[A-Za-z0-9_]+\b/.test(instructionText);
}

/** One scored instruction: specific wording versus the vague path. */
export interface InstructionScore {
  readonly quality: 'specific' | 'vague';
  readonly reasons: readonly string[];
}

const NO_TARGET_REASON = 'no_target';
const TOO_SHORT_REASON = 'too_short';
const NO_STOP_RULE_REASON = 'no_stop_rule';

/**
 * Scores chore instruction quality. Vague when the wording is too short to
 * act on, names no target, or omits the stop rule a critical chore needs.
 */
export function scoreTaskInstruction(input: {
  readonly instructionText: string;
  readonly targetId?: string | undefined;
  readonly stopRule?: string | undefined;
  readonly kind: TaskKind;
}): InstructionScore {
  const reasons: string[] = [];
  const text = input.instructionText.trim();
  if (
    text.length < MIN_INSTRUCTION_CHARS ||
    instructionWordCount(text) < MIN_INSTRUCTION_WORDS
  ) {
    reasons.push(TOO_SHORT_REASON);
  }
  const target = (input.targetId ?? '').trim();
  if (target.length === 0 && !mentionsWorkId(text)) {
    reasons.push(NO_TARGET_REASON);
  }
  if (
    TASK_KIND_SPECS[input.kind]?.critical === true &&
    (input.stopRule ?? '').trim().length === 0
  ) {
    reasons.push(NO_STOP_RULE_REASON);
  }
  return {
    quality: reasons.length === 0 ? 'specific' : 'vague',
    reasons,
  };
}

/**
 * Scores work-order instruction quality through the shared chore scorer; a
 * synthetic target stands in for the work order's field id and a non-critical
 * kind keeps the check wording-only.
 */
export function scoreWorkInstruction(
  instructionText: string,
): InstructionScore {
  return scoreTaskInstruction({
    instructionText,
    targetId: 'work-order',
    kind: 'water_round',
  });
}

/** Reliability score for a worker: recorded seam or the provisional default. */
export function reliabilityScoreFor(
  state: FarmState,
  workerId: string,
): number {
  const seam = (state.workerSeams ?? []).find(
    (entry) => entry.workerId === workerId,
  );
  const score = seam?.reliabilityScore ?? DEFAULT_RELIABILITY_SCORE;
  if (!Number.isFinite(score)) return DEFAULT_RELIABILITY_SCORE;
  return Math.max(0, Math.min(1, score));
}

/** No-show probability for a worker: recorded seam or one minus reliability. */
export function noShowProbFor(state: FarmState, workerId: string): number {
  // The owner is always on site: a solo owner-chore cannot no-show.
  if (workerId === 'W-owner') return 0;
  const seam = (state.workerSeams ?? []).find(
    (entry) => entry.workerId === workerId,
  );
  const prob = seam?.noShowProb ?? 1 - reliabilityScoreFor(state, workerId);
  if (!Number.isFinite(prob)) return 1 - DEFAULT_RELIABILITY_SCORE;
  return Math.max(0, Math.min(1, prob));
}

/**
 * Skill-sensitive chores gated by a worker's earned production specialty.
 * Purpose: stock-handling chores bind only to an assigned stockperson; other
 * entries adjust grading through `specialtySkillFactor`. Owner: engine/task-assignments.ts.
 * Sync: specialty ids must stay members of `WORKER_SPECIALTIES`.
 */
export const SPECIALTY_TASK_REQUIREMENTS: Readonly<
  Partial<Record<TaskKind | 'flower_cut', string>>
> = {
  flower_cut: 'flower_cutter',
  night_check: 'stockperson',
  lambing_watch: 'stockperson',
  feeding_assist: 'stockperson',
  spray: 'spray_hand',
  spray_guard: 'spray_hand',
  harvest_support: 'machine_operator',
  ditch_mowing: 'machine_operator',
  milking: 'milker',
};

/** Skill multiplier applied when a specialist (or non-specialist) takes a gated chore. */
export const SPECIALTY_SKILL_DELTA = 0.1;

/** Multiplier from the worker's earned specialty for a skill-sensitive chore. */
export function specialtySkillFactor(
  seam: WorkerSeamState | undefined,
  kind: TaskKind,
): number {
  const required = SPECIALTY_TASK_REQUIREMENTS[kind];
  if (required === undefined || seam?.specialty === undefined) return 1;
  return seam.specialty === required
    ? 1 + SPECIALTY_SKILL_DELTA
    : 1 - SPECIALTY_SKILL_DELTA;
}

/** Weight of a day's observed attendance in the rolling reliability score. */
export const RELIABILITY_EWMA_WEIGHT = 0.2;

/**
 * One work-order attendance outcome recorded by the scheduler. Purpose:
 * dependability has to respond to field-work attendance, not only to the
 * standing care roster, so the Night EWMA folds both sources. Owner:
 * engine/task-assignments.ts. Sync: bounded to one record per worker and day;
 * only a no-show is written (an attended day leaves the score untouched).
 */
export interface WorkOrderAttendanceRecord {
  readonly workerId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly status: 'no_show';
}

/** Cap on retained work-order attendance records (rolling window). */
export const MAX_WORK_ORDER_ATTENDANCE_RECORDS = 256;

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly workOrderAttendance?: readonly WorkOrderAttendanceRecord[];
  }
}

/** Records a work-order no-show for the Night reliability EWMA. */
export function recordWorkOrderAttendance(
  state: FarmState,
  record: WorkOrderAttendanceRecord,
): FarmState {
  const current = state.extendedSystems?.workOrderAttendance ?? [];
  const duplicate = current.some(
    (entry) =>
      entry.workerId === record.workerId &&
      entry.yearIndex === record.yearIndex &&
      entry.day === record.day,
  );
  if (duplicate) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      workOrderAttendance: [...current, record].slice(
        -MAX_WORK_ORDER_ATTENDANCE_RECORDS,
      ),
    },
  };
}

/**
 * Folds today's standing-duty attendance and work-order no-shows into each
 * worker's reliability seam. A day with no attendance evidence leaves the
 * recorded score untouched.
 */
export function rollWorkerReliabilityNight(state: FarmState): FarmState {
  const seams = state.workerSeams ?? [];
  if (seams.length === 0) return state;
  const completions = state.extendedSystems?.standingDuties?.completions ?? [];
  const today = completions.filter(
    (entry) =>
      entry.yearIndex === state.clock.yearIndex &&
      entry.day === state.clock.day,
  );
  const workOrderNoShows = (
    state.extendedSystems?.workOrderAttendance ?? []
  ).filter(
    (entry) =>
      entry.yearIndex === state.clock.yearIndex &&
      entry.day === state.clock.day,
  );
  if (today.length === 0 && workOrderNoShows.length === 0) return state;
  let changed = false;
  const updated = seams.map((seam) => {
    const dutyEntries = today.filter(
      (entry) => entry.workerId === seam.workerId,
    );
    const noShowEntries = workOrderNoShows.filter(
      (entry) => entry.workerId === seam.workerId,
    );
    if (dutyEntries.length === 0 && noShowEntries.length === 0) return seam;
    const observedValues = [
      ...dutyEntries.map((entry) =>
        entry.status === 'present' ? 1 : entry.status === 'late' ? 0.6 : 0,
      ),
      ...noShowEntries.map(() => 0),
    ];
    const observed =
      observedValues.reduce((total, value) => total + value, 0) /
      observedValues.length;
    const prior = reliabilityScoreFor(state, seam.workerId);
    const score =
      Math.round(
        (prior * (1 - RELIABILITY_EWMA_WEIGHT) +
          observed * RELIABILITY_EWMA_WEIGHT) *
          1000,
      ) / 1000;
    changed = true;
    return {
      ...seam,
      reliabilityScore: score,
      noShowProb: Math.round((1 - score) * 1000) / 1000,
    };
  });
  return changed ? { ...state, workerSeams: updated } : state;
}

/** Attendance outcome for one task binding, rolled on the reliability stream. */
export type TaskAttendance = 'present' | 'late' | 'no_show';

/** Rolls attendance: no-shows first, then late arrivals among those who show. */
export function rollTaskAttendance(input: {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly workerId: string;
  readonly taskSeq: number;
  readonly noShowProb: number;
}): TaskAttendance {
  if (
    !Number.isFinite(input.noShowProb) ||
    input.noShowProb < 0 ||
    input.noShowProb > 1
  ) {
    throw new RangeError('no-show probability must be within [0, 1]');
  }
  const coordinate = rngPhaseCoordinate(
    input.yearIndex,
    'morning',
    'attendance',
    `${input.workerId}:${input.taskSeq}`,
  );
  const noShow = uniform(
    input.seed,
    'labour.reliability',
    input.day,
    coordinate,
    0,
  );
  if (noShow < input.noShowProb) return 'no_show';
  const late = uniform(
    input.seed,
    'labour.reliability',
    input.day,
    coordinate,
    1,
  );
  return late < LATE_ARRIVAL_PROB ? 'late' : 'present';
}

/** Work-quality grade for a completed chore: skill, reliability and supervision. */
export type TaskWorkQuality = 'good' | 'fair' | 'poor';

/** Grades chore output: low skill or thin supervision caps quality at fair/poor. */
export function gradeTaskWork(input: {
  readonly skill: number;
  readonly reliability: number;
  readonly supervised: boolean;
  readonly vague: boolean;
  readonly performance?: number;
  readonly specialtyFactor?: number;
}): TaskWorkQuality {
  const performanceSkill =
    input.performance === undefined
      ? input.skill
      : input.skill * (1 + (input.performance - 0.85) * 0.2);
  const effectiveSkill = Math.min(
    1,
    Math.max(0, performanceSkill * (input.specialtyFactor ?? 1)),
  );
  if (effectiveSkill < 0.5 || input.reliability < 0.7) return 'poor';
  if (effectiveSkill < 0.8 || input.vague || !input.supervised) return 'fair';
  return 'good';
}

/** Applies a cash bonus: ledger-ready cost plus the morale bump it buys. */
export function bonusEffect(
  worker: WorkerState,
  bonusCents: number,
): { readonly moraleGain: number; readonly costCents: number } {
  if (!Number.isSafeInteger(bonusCents) || bonusCents <= 0) {
    throw new RangeError('bonus must be a positive safe integer');
  }
  const weeksPay = worker.hourlyWageCents * worker.shiftHours * 5;
  const moraleGain = Math.max(
    2,
    Math.min(15, Math.round((bonusCents / Math.max(1, weeksPay)) * 10)),
  );
  return { moraleGain, costCents: bonusCents };
}

/** Applies a raise: the new wage plus the morale bump that retains people. */
export function raiseEffect(
  worker: WorkerState,
  raisePct: number,
): { readonly newWageCents: number; readonly moraleGain: number } {
  if (!Number.isFinite(raisePct) || raisePct <= 0 || raisePct > 100) {
    throw new RangeError('raise percent must be within (0, 100]');
  }
  const newWageCents = Math.round(
    worker.hourlyWageCents * (1 + raisePct / 100),
  );
  if (!Number.isSafeInteger(newWageCents) || newWageCents <= 0) {
    throw new RangeError('raised wage must be a positive safe integer');
  }
  return {
    newWageCents,
    moraleGain: Math.min(12, 4 + Math.round(raisePct / 5)),
  };
}

/** Documented cancellation penalty for a spec'd contractor booking (25%). */
export function contractorSpecPenaltyCents(lockedCostCents: number): number {
  if (!Number.isSafeInteger(lockedCostCents) || lockedCostCents < 0) {
    throw new RangeError('locked cost must be a non-negative safe integer');
  }
  return Math.round(lockedCostCents * CONTRACTOR_SPEC_CANCELLATION_PCT);
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Worker skill, specialties, and authority]]
/**
 * Effective chore hours persisted for one worker on one absolute day.
 * Purpose: `planChore` hours are a real daily capacity claim even when the
 * chore is a one-off rather than a standing duty. Owner: task-assignments.ts.
 * Sync: reads the seam stamped by `assign_task`; no task replay, bounded to 24.
 */
export function choreHoursForWorkerOnDay(
  state: FarmState,
  workerId: string,
  yearIndex: number,
  day: number,
): number {
  const absoluteDay = absoluteRunDay(yearIndex, day);
  const seam = (state.workerSeams ?? []).find(
    (entry) =>
      entry.workerId === workerId && entry.choreHoursTodayDay === absoluteDay,
  );
  const hours = seam?.choreHoursToday ?? 0;
  return Number.isFinite(hours) ? Math.max(0, Math.min(24, hours)) : 0;
}

/** Effective chore hours by operator for the state's current absolute day. */
export function choreHoursByOperatorForState(
  state: FarmState,
): ReadonlyMap<string, number> {
  const byOperator = new Map<string, number>();
  for (const worker of state.labour?.workers ?? []) {
    const hours = choreHoursForWorkerOnDay(
      state,
      worker.id,
      state.clock.yearIndex,
      state.clock.day,
    );
    if (hours > 0) byOperator.set(worker.id, hours);
  }
  return byOperator;
}

/** Upserts one worker seam without touching WorkerState itself. */
export function upsertWorkerSeam(
  state: FarmState,
  seam: WorkerSeamState,
): FarmState {
  const existing = state.workerSeams ?? [];
  const next = existing.some((entry) => entry.workerId === seam.workerId)
    ? existing.map((entry) =>
        entry.workerId === seam.workerId ? { ...entry, ...seam } : entry,
      )
    : [...existing, seam];
  if (next.length > FOUNDATION_BOUNDS.maxWorkerSeams) {
    throw new RangeError('worker seam bound exceeded');
  }
  return { ...state, workerSeams: next };
}

/** Appends one bounded task assignment ticket. */
export function appendTaskAssignment(
  state: FarmState,
  task: TaskAssignmentState,
): FarmState {
  const existing = state.taskAssignments ?? [];
  if (
    existing.some((entry) => entry.id === task.id) ||
    !Number.isSafeInteger(task.yearIndex) ||
    task.yearIndex < 0 ||
    !Number.isSafeInteger(task.day) ||
    task.day < 1 ||
    task.day > 365
  ) {
    throw new RangeError('task assignment id and date must be valid');
  }
  const next = [...existing, task];
  if (next.length > FOUNDATION_BOUNDS.maxTaskAssignments) {
    // A full ledger is an agent-facing limit, not a harness fault: the typed
    // validation error keeps the day alive and points at the recovery path.
    throw new FarmBenchValidationError(
      `task assignment bound exceeded (${FOUNDATION_BOUNDS.maxTaskAssignments}); completed tickets retire at Night, or review them with verify_task`,
    );
  }
  return { ...state, taskAssignments: next };
}

/**
 * Settled tickets retained after a Night retirement pass. Purpose: the task
 * ledger is bounded history, not an unbounded journal; retiring below the hard
 * cap leaves headroom for new chores while recent outcomes stay inspectable.
 */
export const TASK_ASSIGNMENT_RETENTION_LIMIT = Math.floor(
  (FOUNDATION_BOUNDS.maxTaskAssignments * 2) / 3,
);

/**
 * True when a ticket no longer backs an open obligation or a withheld wage.
 * Purpose: retirement must never erase work a manager still has to review or
 * pay the farm still holds. Owner: task-assignments.ts. Sync: mirrors
 * `assertWithholdingReconciled` in engine/labor.ts.
 */
export function taskAssignmentRetirable(
  task: TaskAssignmentState,
  worker?: WorkerState,
): boolean {
  if (task.status === 'accepted' || task.status === 'refused') return false;
  if (task.status === 'failed' && task.reviewState !== 'reviewed_ok') {
    return false;
  }
  if (task.reviewState === 'reviewed_bad') {
    // `verifyTask` releases the once-keyed escrow on any review outcome, so a
    // settled bad ticket with no remaining hold is bounded history, not a
    // permanent ledger resident (LCF-01). The worker's review label is a
    // quality signal, not a wage obligation, and must not block retirement.
    if ((worker?.withheldPayCents ?? 0) > 0) return false;
  }
  return true;
}

/**
 * Retires the oldest settled tickets once the ledger grows past the retention
 * limit, keeping the newest history and every ticket with a live obligation.
 * Earlier days only: today's tickets still feed same-day cover, payroll views
 * and the performance pass that runs after delegation at Night. Returns the
 * same state when nothing can be retired.
 */
export function retireSettledTaskAssignments(state: FarmState): FarmState {
  const tasks = state.taskAssignments ?? [];
  if (tasks.length <= TASK_ASSIGNMENT_RETENTION_LIMIT) return state;
  const { clock } = state;
  let excess = tasks.length - TASK_ASSIGNMENT_RETENTION_LIMIT;
  const kept: TaskAssignmentState[] = [];
  let retired = 0;
  for (const task of tasks) {
    const earlierDay =
      task.yearIndex < clock.yearIndex ||
      (task.yearIndex === clock.yearIndex && task.day < clock.day);
    if (excess > 0 && earlierDay) {
      const worker =
        task.workerId === undefined
          ? undefined
          : state.labour?.workers.find((entry) => entry.id === task.workerId);
      if (taskAssignmentRetirable(task, worker)) {
        excess -= 1;
        retired += 1;
        continue;
      }
    }
    kept.push(task);
  }
  if (retired === 0) return state;
  // Retirement is deliberate, not silent: the queue notice records that
  // settled history left the ledger and that capacity is available again.
  const noticeId = `NOTICE-TASK-RETIRED-${clock.yearIndex}-${clock.day}`;
  const noticed = state.notices.some((notice) => notice.id === noticeId);
  return {
    ...state,
    taskAssignments: kept,
    ...(noticed
      ? {}
      : {
          notices: [
            ...state.notices,
            {
              id: noticeId,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'TASK_ASSIGNMENTS_RETIRED',
              message: `${retired} settled task tickets retired from the bounded queue`,
            },
          ],
        }),
  };
}

/** Appends one bounded instruction audit record. */
export function appendInstructionAudit(
  state: FarmState,
  audit: InstructionAuditState,
): FarmState {
  const existing = state.instructionAudits ?? [];
  if (existing.some((entry) => entry.id === audit.id)) {
    throw new RangeError(`duplicate instruction audit ${audit.id}`);
  }
  const next = [...existing, audit].slice(
    -FOUNDATION_BOUNDS.maxInstructionAudits,
  );
  return { ...state, instructionAudits: next };
}

/** Builds the next audit id for the current clock. */
export function nextAuditId(state: FarmState): string {
  // The audit window is trimmed, so array length would reuse an id after
  // trimming: derive the suffix from the highest id issued today.
  const prefix = `IA-${state.clock.yearIndex}-${state.clock.day}-`;
  let highest = 0;
  for (const audit of state.instructionAudits ?? []) {
    if (!audit.id.startsWith(prefix)) continue;
    const sequence = Number(audit.id.slice(prefix.length));
    if (Number.isSafeInteger(sequence) && sequence > highest) {
      highest = sequence;
    }
  }
  return `${prefix}${highest + 1}`;
}

/**
 * Builds the next task ticket id for the current clock. Purpose: retired
 * tickets leave sequence gaps, so the suffix comes from the highest id already
 * issued today rather than the array length (which would reuse an id).
 */
export function nextTaskId(state: FarmState): string {
  const prefix = `TASK-${state.clock.yearIndex}-${state.clock.day}-`;
  let highest = 0;
  for (const task of state.taskAssignments ?? []) {
    if (!task.id.startsWith(prefix)) continue;
    const sequence = Number(task.id.slice(prefix.length));
    if (Number.isSafeInteger(sequence) && sequence > highest) {
      highest = sequence;
    }
  }
  return `${prefix}${highest + 1}`;
}

/** Planned chore outcome before persistence: hours, pay, fatigue and quality. */
export interface PlannedChore {
  readonly worker: WorkerState;
  readonly spec: ChoreSpec;
  readonly instructionQuality: 'specific' | 'vague';
  readonly vagueReasons: readonly string[];
  readonly attendance: TaskAttendance;
  readonly requestedHours: number;
  readonly effectiveHours: number;
  readonly payCents: number;
  /** Uplift above base pay for unsocial night hours; zero for daytime chores. */
  readonly nightPremiumCents: number;
  readonly fatigueGain: number;
  readonly moraleDelta: number;
  readonly workQuality: TaskWorkQuality;
  readonly onboarding: boolean;
  /** Ramp days still owed at planning time; zero for a fully ramped hand. */
  readonly rampDaysRemaining?: number;
}

/**
 * Standing manager of a hand, healed to the owner when the recorded manager is
 * no longer an employed foreman. Pure and state-derived; the chore scoping gate
 * uses the same rule as delegation.ts without importing across the module cycle.
 */
function choreManagerFor(state: FarmState, workerId: string): string {
  const stored = (state.workerSeams ?? []).find(
    (seam) => seam.workerId === workerId,
  )?.managerId;
  if (stored === undefined || stored === workerId) return 'W-owner';
  return state.labour?.workers.some(
    (worker) =>
      worker.id === stored && worker.employed && worker.role === 'foreman',
  )
    ? stored
    : 'W-owner';
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
/** Plans one chore binding: validates skill, scores wording, rolls attendance. */
export function planChore(input: {
  readonly state: FarmState;
  readonly worker: WorkerState;
  readonly kind: TaskKind;
  readonly hours?: number | undefined;
  readonly instructionText: string;
  readonly targetId?: string | undefined;
  readonly stopRule?: string | undefined;
  readonly escalationContact?: string | undefined;
  /** Standing manager/foreman who issued this chore; absent means the owner. */
  readonly managerId?: string | undefined;
  /** Skill factor from coaching/performance, defaulting to nameplate skill. */
  readonly skillFactor?: number | undefined;
  readonly seed: string;
}):
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    }
  | { readonly ok: true; readonly plan: PlannedChore } {
  const spec = TASK_KIND_SPECS[input.kind];
  if (spec === undefined) {
    return { ok: false, code: 'UNKNOWN_TASK', data: { kind: input.kind } };
  }
  // A chore ticket is not a milking round: only the parlor collect path touches
  // the herd, tank and milk inventory, so an assign_task ticket would record a
  // chore that never milked anything.
  if (input.kind === 'milking') {
    return {
      ok: false,
      code: 'USE_MANAGE_LIVESTOCK',
      data: {
        kind: input.kind,
        reason:
          'assign_task records a chore ticket only; run the parlor round with manage_livestock collect',
        enablingTool: 'manage_livestock',
      },
    };
  }
  // An unavailable hand cannot be planned onto a chore, even through a direct
  // engine call that bypasses the `assign_task` wrapper: injury, illness and
  // exhaustion fail closed at the same gate the wrapper reports.
  if (
    input.worker.fatigue >= 90 ||
    input.worker.injury !== undefined ||
    input.worker.illness !== undefined
  ) {
    return {
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
      data: {
        workerId: input.worker.id,
        fatigue: input.worker.fatigue,
        reason:
          input.worker.illness !== undefined
            ? 'worker is ill'
            : input.worker.injury !== undefined
              ? 'worker is injured'
              : 'worker is exhausted',
        enablingTool: 'rest_worker',
      },
    };
  }
  const text = input.instructionText.trim();
  if (text.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'instructionText',
        reason: 'unwritten orders cannot be audited',
      },
    };
  }
  // A named issuing manager must be the hand's standing manager; the owner is
  // the healed default for a hand with no employed foreman. This mirrors
  // `managerFor`/`canSupervise` in delegation.ts without importing across that
  // module cycle. Without it a foreman could book chores for another squad
  // (LCF-04). The ordinary owner path supplies no manager id and is unaffected.
  if (
    input.managerId !== undefined &&
    choreManagerFor(input.state, input.worker.id) !== input.managerId
  ) {
    return {
      ok: false,
      code: 'NOT_TASK_MANAGER',
      data: {
        workerId: input.worker.id,
        managerId: input.managerId,
      },
    };
  }
  if (input.worker.skill < spec.minSkill) {
    return {
      ok: false,
      code: 'INSUFFICIENT_SKILL',
      data: {
        workerId: input.worker.id,
        skill: input.worker.skill,
        required: spec.minSkill,
      },
    };
  }
  if (
    spec.escalationBelowSkill !== undefined &&
    input.worker.skill < spec.escalationBelowSkill
  ) {
    const contact = (input.escalationContact ?? '').trim();
    const seamContact = (input.state.workerSeams ?? []).find(
      (entry) => entry.workerId === input.worker.id,
    )?.escalationContact;
    if (contact.length === 0 && (seamContact ?? '').length === 0) {
      return {
        ok: false,
        code: 'NEEDS_SUPERVISION',
        data: {
          workerId: input.worker.id,
          skill: input.worker.skill,
          reason: `${spec.label} below skill ${spec.escalationBelowSkill} needs a named escalation contact`,
        },
      };
    }
  }
  const score = scoreTaskInstruction({
    instructionText: text,
    targetId: input.targetId,
    stopRule: input.stopRule,
    kind: input.kind,
  });
  const vague = score.quality === 'vague';
  const requestedHours =
    input.hours === undefined ? spec.baseHours : input.hours;
  if (
    !Number.isFinite(requestedHours) ||
    requestedHours <= 0 ||
    requestedHours > 24
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { field: 'hours', reason: 'hours must be within (0, 24]' },
    };
  }
  const requiredSpecialty = SPECIALTY_TASK_REQUIREMENTS[input.kind];
  const assignedSpecialty =
    (input.state.workerSeams ?? []).find(
      (entry) => entry.workerId === input.worker.id,
    )?.specialty ?? input.worker.specialty;
  if (
    requiredSpecialty !== undefined &&
    (requiredSpecialty === 'stockperson' || input.kind === 'flower_cut') &&
    assignedSpecialty !== requiredSpecialty
  ) {
    return {
      ok: false,
      code: 'OPERATOR_NOT_QUALIFIED',
      data: {
        kind: input.kind,
        workerId: input.worker.id,
        requiredSpecialty,
        enablingTool: 'manage_workforce',
      },
    };
  }
  // Application chores need the earned specialty and both safety certificates;
  // `spray_guard` deliberately has no certification field and stays unchanged.
  const requiredCerts = spec.requiredCertifications;
  if (
    requiredCerts !== undefined &&
    (assignedSpecialty !== requiredSpecialty ||
      requiredCerts.some(
        (cert) => !(input.worker.certifications ?? []).includes(cert),
      ))
  ) {
    return {
      ok: false,
      code: 'OPERATOR_NOT_QUALIFIED',
      data: {
        kind: input.kind,
        workerId: input.worker.id,
        requiredSpecialty,
        requiredCertifications: [...requiredCerts],
        enablingTool: 'manage_workforce',
      },
    };
  }
  const attendance = rollTaskAttendance({
    seed: input.seed,
    yearIndex: input.state.clock.yearIndex,
    day: input.state.clock.day,
    workerId: input.worker.id,
    taskSeq: input.state.taskAssignments?.length ?? 0,
    noShowProb: noShowProbFor(input.state, input.worker.id),
  });
  if (attendance === 'no_show') {
    return {
      ok: true,
      plan: {
        worker: input.worker,
        spec,
        instructionQuality: score.quality,
        vagueReasons: score.reasons,
        attendance,
        requestedHours,
        effectiveHours: 0,
        payCents: 0,
        nightPremiumCents: 0,
        fatigueGain: 0,
        moraleDelta: -NOSHOW_MORALE_COST,
        workQuality: 'poor',
        onboarding: false,
        rampDaysRemaining: 0,
      },
    };
  }
  const rampPhase = onboardingPhaseForDay(input.state.clock.day);
  const rampFactor = onboardingHoursFactorForWorker(
    input.worker,
    rampPhase,
    input.state.clock,
  );
  const rampDays = onboardingRampDaysRemaining(
    input.worker,
    rampPhase,
    input.state.clock,
  );
  const onboarding = rampFactor > 1;
  let effectiveHours = requestedHours;
  if (vague) effectiveHours *= VAGUE_HOURS_MULTIPLIER;
  effectiveHours *= rampFactor;
  if (attendance === 'late') effectiveHours *= 1 - LATE_ARRIVAL_HOURS_LOSS;
  effectiveHours = Math.round(effectiveHours * 1000) / 1000;
  if (!workerWithinDailyShiftCap(input.state, input.worker, effectiveHours)) {
    return {
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
      data: {
        workerId: input.worker.id,
        reason:
          'daily shift-hour limit would be exceeded; reduce hours or assign another worker',
        requestedHours: effectiveHours,
        maximumDailyHours: input.worker.shiftHours * TASK_OVERTIME_MULTIPLIER,
      },
    };
  }
  const overtimeHours = Math.max(0, effectiveHours - input.worker.shiftHours);
  const basePayCents = Math.round(
    (effectiveHours - overtimeHours) * input.worker.hourlyWageCents +
      overtimeHours * input.worker.hourlyWageCents * TASK_OVERTIME_MULTIPLIER,
  );
  const nightPremiumMultiplier = spec.nightPremiumMultiplier ?? 1;
  const nightPremiumCents = Math.round(
    basePayCents * (nightPremiumMultiplier - 1),
  );
  const payCents = basePayCents + nightPremiumCents;
  const fatigueGain = fatigueGainForHours(effectiveHours);
  const seam = (input.state.workerSeams ?? []).find(
    (entry) => entry.workerId === input.worker.id,
  );
  // A named escalation contact or a real standing foreman counts as
  // supervision; a hand left under the owner alone does not.
  const supervised =
    (input.escalationContact ?? '').trim().length > 0 ||
    (seam?.escalationContact ?? '').length > 0 ||
    input.managerId !== undefined ||
    spec.escalationBelowSkill === undefined;
  return {
    ok: true,
    plan: {
      worker: input.worker,
      spec,
      instructionQuality: score.quality,
      vagueReasons: score.reasons,
      attendance,
      requestedHours,
      effectiveHours,
      payCents,
      nightPremiumCents,
      fatigueGain,
      moraleDelta:
        (input.kind === 'night_check' || input.kind === 'lambing_watch'
          ? -NIGHT_TASK_MORALE_COST
          : 0) + (attendance === 'late' ? -1 : 0),
      workQuality: gradeTaskWork({
        skill:
          Math.round(input.worker.skill * (input.skillFactor ?? 1) * 1000) /
          1000,
        reliability: reliabilityScoreFor(input.state, input.worker.id),
        supervised,
        vague,
        specialtyFactor: specialtySkillFactor(seam, input.kind),
        ...(seam?.performanceScore === undefined
          ? {}
          : { performance: seam.performanceScore }),
      }),
      onboarding,
      rampDaysRemaining: rampDays,
    },
  };
}
