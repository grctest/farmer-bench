/**
 * Herd-work days: mustered trimming/weighing/drench sessions and a vaccine
 * fridge cold chain. All state is optional; absent seams are inert.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import { loadedWageCentsPerHour } from './calibrated-livestock.ts';
import { recordCareTask } from './care.ts';
import type { SimClock } from './clock.ts';
import { RESIDUE_TESTED_PRODUCTS } from './food-safety.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { DEFAULT_CULL_WEIGHT_KG } from './livestock-breeding.ts';
import { nextBcsHistory } from './livestock-depth.ts';
import { recordTreatment } from './livestock-health.ts';
import {
  assessTreatmentPrecision,
  drenchEfficacy,
  TREATMENT_PRODUCT_RULES,
} from './livestock-husbandry.ts';
import { conditionScoreFromHealth } from './livestock-reserves.ts';
import { powerAvailable } from './power-system.ts';
import {
  availableCrewHours,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
  resolveOverheadReserveHours,
} from './scheduler/capacity.ts';
import {
  activateManualWorkOrder,
  allocateWorkOrderId,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  queueWorkOrder,
} from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Herd-work days]]
export { vaccineEfficacy } from './vaccine-efficacy.ts';

/** Published herd-work session kinds. */
export const HERD_WORK_KINDS = {
  hoof_trim: { label: 'Hoof trimming', costCents: 3_000, hours: 4 },
  weigh: { label: 'Weigh and draft', costCents: 1_500, hours: 2 },
  drench: { label: 'FEC-directed drench', costCents: 2_000, hours: 3 },
} as const;

/** One work-kind id. */
export type HerdWorkKind = keyof typeof HERD_WORK_KINDS;

export const MAX_HERD_SESSIONS = 24;
// @lat: [[livestock-systems#Livestock systems#Herd-work days#Vaccine efficacy after fridge excursions]]
export const VACCINE_FRIDGE_TARGET_C = 4;
export const VACCINE_FRIDGE_EXCURSION_C = 9;
// @lat: [[scheduler#Work scheduling#Work orders]]
export const HERD_CHORE_PHASE_CAP = 8;
export const HERD_CHORE_OVERTIME_HOURS = HERD_WORK_KINDS.weigh.hours;

export function herdChoreOvertimeCostCents(): number {
  return loadedWageCentsPerHour() * HERD_CHORE_OVERTIME_HOURS;
}

export interface HerdChorePhaseUsage {
  readonly phaseKey: string;
  readonly count: number;
}

/** One booked herd-work session. */
export interface HerdWorkSession {
  readonly id: string;
  readonly herdId: string;
  readonly kind: HerdWorkKind;
  readonly scheduledYearIndex: number;
  readonly scheduledDay: number;
  readonly costCents: number;
  readonly complete: boolean;
  readonly completedPhaseKey?: string;
  /** Proposed work order anchored to this muster; absent on legacy sessions. */
  readonly workOrderId?: string;
}

/** Optional herd-work seam. */
export interface HerdWorkState {
  readonly sessions: readonly HerdWorkSession[];
  readonly drenchResistance: Readonly<Record<string, number>>;
  readonly lastDrenchProduct?: Readonly<Record<string, string>>;
  readonly directChores?: Readonly<Record<string, HerdChorePhaseUsage>>;
  readonly fridgeTempC: number;
  readonly fridgeExcursions: number;
  /** Year/day through which a paid cold-chain check protects the vaccine fridge. */
  readonly coldChainProtectionThroughDay?: number;
  readonly coldChainProtectionYearIndex?: number;
}

/** Augmentation: herd-work state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly herdWork?: HerdWorkState;
  }
}

/** Result of a herd-work action. */
export type HerdWorkResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        readonly [key: string]: unknown;
      };
    }
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

/** Returns the seam, or an empty shape for reads. */
export function herdWorkFor(state: FarmState): HerdWorkState {
  return (
    state.extendedSystems?.herdWork ?? {
      sessions: [],
      drenchResistance: {},
      lastDrenchProduct: {},
      directChores: {},
      fridgeTempC: VACCINE_FRIDGE_TARGET_C,
      fridgeExcursions: 0,
    }
  );
}

function withWork(state: FarmState, value: HerdWorkState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, herdWork: value },
  };
}

/** Records a direct livestock chore and prices each phase over-cap action. */
export function recordDirectHerdChore(
  state: FarmState,
  herdId: string,
  clock: SimClock = state.clock,
): {
  readonly state: FarmState;
  readonly count: number;
  readonly overtimeCents: number;
  readonly overtimeChargePosted: boolean;
} {
  const phaseKey = `${clock.yearIndex}-${clock.day}-${clock.phase}`;
  const current = herdWorkFor(state);
  const previous = current.directChores?.[herdId];
  const count = (previous?.phaseKey === phaseKey ? previous.count : 0) + 1;
  const work = withWork(state, {
    ...current,
    directChores: {
      ...(current.directChores ?? {}),
      [herdId]: { phaseKey, count },
    },
  });
  if (count <= HERD_CHORE_PHASE_CAP) {
    return {
      state: work,
      count,
      overtimeCents: 0,
      overtimeChargePosted: false,
    };
  }
  const costCents = herdChoreOvertimeCostCents();
  const onceKey = `livestock-chore-overtime:${herdId}:${phaseKey}:${count}`;
  const posted = postOnceKeyedLedgerEntry(
    work.ledger,
    clock,
    `Livestock chore overtime ${herdId} ${phaseKey}`,
    [
      { accountId: 'labor', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
    onceKey,
  );
  const nextState = posted.posted
    ? {
        ...work,
        ledger: posted.ledger,
        finance: {
          ...work.finance,
          cashCents: accountBalanceCents(posted.ledger, 'cash'),
        },
        notices: [
          ...work.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-LIVESTOCK-CHORE-${herdId}-${phaseKey}-${count}`,
              work.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'CHORE_CAP_EXCEEDED',
            message: `${herdId}: ${String(count)} direct livestock chores in phase ${phaseKey} exceed the ${String(HERD_CHORE_PHASE_CAP)}-chore cap; ${String(costCents)} cents overtime was charged`,
            enablingTool: 'manage_herd_work',
          },
        ],
      }
    : work;
  return {
    state: nextState,
    count,
    overtimeCents: posted.posted ? costCents : 0,
    overtimeChargePosted: posted.posted,
  };
}

/**
 * Crew hours available to mustered work in the supplied phase. The scheduler
 * module is not a local owner, so this wraps its published capacity pipeline
 * (phase window, live crew, owner capacity and the daily overhead reserve),
 * less mustered work already completed during that phase.
 */
export function herdWorkPhaseHours(
  state: FarmState,
  clock: SimClock = state.clock,
): number {
  const resources = capacityResourcesForState(
    state,
    DEFAULT_CAPACITY_RESOURCES,
  );
  const capacity = phaseCapacity(clock, resources);
  const phaseKey = `${clock.yearIndex}-${clock.day}-${clock.phase}`;
  const usedHours = herdWorkFor(state)
    .sessions.filter(
      (session) => session.complete && session.completedPhaseKey === phaseKey,
    )
    .reduce((hours, session) => hours + HERD_WORK_KINDS[session.kind].hours, 0);
  return Math.max(
    0,
    availableCrewHours(
      capacity,
      resolveOverheadReserveHours(state, resources),
    ) - usedHours,
  );
}

/** Shared timing and budget gate for every mustered completion path. */
export function herdWorkCompletionGate(
  state: FarmState,
  session: HerdWorkSession,
  clock: SimClock,
): string | undefined {
  const dueOrdinal = session.scheduledYearIndex * 365 + session.scheduledDay;
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  if (dueOrdinal > nowOrdinal) return 'NOT_YET_DUE';
  if (herdWorkPhaseHours(state, clock) < HERD_WORK_KINDS[session.kind].hours) {
    return 'CAPACITY_EXCEEDED';
  }
  return undefined;
}

/**
 * Keeps the newest completed sessions that fit beside the active ones. Purpose:
 * a completed muster must not permanently consume the bounded session table.
 * Owner: herd-work. Sync: the state invariant bounds total retained sessions.
 */
function pruneCompletedHerdSessions(
  sessions: readonly HerdWorkSession[],
  roomNeeded: number,
): readonly HerdWorkSession[] {
  const activeCount = sessions.filter((session) => !session.complete).length;
  const keepCompleted = Math.max(
    0,
    MAX_HERD_SESSIONS - activeCount - roomNeeded,
  );
  const completed = sessions.filter((session) => session.complete);
  if (completed.length <= keepCompleted) return sessions;
  const retained = new Set(
    completed
      .slice(completed.length - keepCompleted)
      .map((session) => session.id),
  );
  return sessions.filter(
    (session) => !session.complete || retained.has(session.id),
  );
}

/** Books a priced, mustered herd-work session. */
export function scheduleHerdWorkDay(
  state: FarmState,
  herdId: string,
  kind: HerdWorkKind,
  scheduledDay: number,
  clock: SimClock,
): HerdWorkResult {
  if (!Object.hasOwn(HERD_WORK_KINDS, kind)) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const herd = state.livestock.find((item) => item.id === herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  const current = herdWorkFor(state);
  const activeSessions = current.sessions.filter((entry) => !entry.complete);
  if (activeSessions.length >= MAX_HERD_SESSIONS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const retainedSessions = pruneCompletedHerdSessions(current.sessions, 1);
  const profile = HERD_WORK_KINDS[kind];
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  if (
    !Number.isFinite(scheduledDay) ||
    scheduledDay < 1 ||
    scheduledDay > 365 ||
    scheduledDay < clock.day
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const session: HerdWorkSession = {
    id: uniqueNoticeId(
      `HERDWORK-${clock.yearIndex}-${herd.id}-${kind}-${retainedSessions.length}`,
      retainedSessions,
    ),
    herdId,
    kind,
    scheduledYearIndex: clock.yearIndex,
    scheduledDay: Math.floor(scheduledDay),
    costCents: profile.costCents,
    complete: false,
  };
  // Booking only reserves the work: the locked cost settles once when the
  // session completes (`postHerdWorkSessionCost`), so an abandoned booking
  // never charges the farm.
  const workOrderAllocation = allocateWorkOrderId(
    state.workOrders,
    state.workOrderIdSequence,
  );
  // A muster happens at a handling site, not on a field. The order is anchored
  // to the farm's first trafficable field only because a work-order record is
  // field-keyed; the session, not the field, is its execution authority.
  const musterFieldId =
    state.fields.find((field) => field.trafficable)?.id ?? state.fields[0]?.id;
  const order =
    musterFieldId === undefined
      ? undefined
      : createWorkOrder({
          id: workOrderAllocation.id,
          operation: 'herd_work',
          fieldId: musterFieldId,
          acres: 1,
          domain: 'livestock',
          enterpriseId: herd.id,
          dueDay: session.scheduledDay,
          dueYearIndex: clock.yearIndex,
          createdTick: clock.ticks,
          effectData: {
            kind: 'herd_work',
            herdId: herd.id,
            sessionId: session.id,
            herdWorkKind: kind,
          },
          plan: {
            passes: 1,
            distanceKm: 0,
            fieldEfficiency: 1,
            areaRateHaH: 0,
            areaRateAcH: 1,
            timeHours: profile.hours,
          },
        });
  const bookedSession =
    order === undefined ? session : { ...session, workOrderId: order.id };
  const withOrder: FarmState =
    order === undefined
      ? state
      : {
          ...state,
          workOrders: [...state.workOrders, order],
          workOrderIdSequence: workOrderAllocation.sequence,
        };
  return {
    ok: true,
    state: withWork(withOrder, {
      ...current,
      sessions: [...retainedSessions, bookedSession],
    }),
    data: {
      id: session.id,
      costCents: profile.costCents,
      ...(order === undefined
        ? {}
        : {
            workOrderId: order.id,
            activationPath: 'activate_work_order',
          }),
    },
  };
}

/** Posts one muster's locked cost exactly once, when its session completes. */
function postHerdWorkSessionCost(
  state: FarmState,
  session: HerdWorkSession,
  clock: SimClock,
): FarmState {
  if (!(session.costCents > 0)) return state;
  const onceKey = `herdwork:${session.id}`;
  if (state.ledger.postings.some((posting) => posting.onceKey === onceKey)) {
    return state;
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Herd work: ${session.kind} on ${session.herdId}`,
    [
      {
        accountId: 'labor',
        direction: 'debit',
        amountCents: session.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: session.costCents,
      },
    ],
    onceKey,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Closes the muster's anchor work order when the session settles.
 * Purpose: the session is the execution authority, so its order must not
 * linger proposed or active afterwards. Owner: herd-work. Sync: an active
 * order completes, an unactivated one is cancelled.
 */
function settleHerdWorkOrder(
  state: FarmState,
  session: HerdWorkSession,
): FarmState {
  const workOrderId = session.workOrderId;
  if (workOrderId === undefined) return state;
  const index = state.workOrders.findIndex((order) => order.id === workOrderId);
  const order = state.workOrders[index];
  if (
    order === undefined ||
    order.status === 'complete' ||
    order.status === 'cancelled' ||
    order.status === 'failed'
  ) {
    return state;
  }
  const settled =
    order.status === 'active'
      ? completeWorkOrder({ ...order, progressPct: 100 })
      : cancelWorkOrder(order, 'herdwork_session_completed');
  const workOrders = [...state.workOrders];
  workOrders[index] = settled;
  return { ...state, workOrders };
}

/** Result of activating a muster's anchor work order. */
export type HerdWorkActivationResult =
  | { readonly ok: true; readonly state: FarmState; readonly orderId: string }
  | { readonly ok: false; readonly code: string };

/**
 * Activates the proposed work order of a booked muster without a field machine.
 * Purpose: herd work is gated by the session's crew hours, so the anchor order
 * binds only an operator. Owner: herd-work. Sync: the scheduler leaves
 * `herd_work` orders to the session instead of pausing them for a machine.
 */
export function activateHerdWorkOrder(
  state: FarmState,
  orderId: string,
  operatorId: string,
): HerdWorkActivationResult {
  const index = state.workOrders.findIndex((order) => order.id === orderId);
  const order = state.workOrders[index];
  if (order === undefined || order.operation !== 'herd_work') {
    return { ok: false, code: 'UNKNOWN_WORK_ORDER' };
  }
  if (order.status === 'active') return { ok: true, state, orderId };
  if (
    order.status === 'complete' ||
    order.status === 'cancelled' ||
    order.status === 'failed'
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const sessionId =
    order.effectData?.kind === 'herd_work'
      ? order.effectData.sessionId
      : undefined;
  const session = herdWorkFor(state).sessions.find(
    (item) => item.id === sessionId,
  );
  if (session === undefined) return { ok: false, code: 'NOT_FOUND' };
  if (session.complete) return { ok: false, code: 'ALREADY_CONTAINED' };
  const resolvedOperator =
    operatorId.length === 0 ? (order.operatorId ?? 'W-owner') : operatorId;
  const operatorExists =
    resolvedOperator === 'W-owner' ||
    state.labour?.workers.some(
      (worker) => worker.id === resolvedOperator && worker.employed,
    ) === true;
  if (!operatorExists) return { ok: false, code: 'NO_OPERATOR' };
  const operatorBusy = state.workOrders.some(
    (candidate) =>
      candidate.id !== orderId &&
      candidate.operatorId === resolvedOperator &&
      (candidate.status === 'active' || candidate.status === 'reserved'),
  );
  if (operatorBusy) return { ok: false, code: 'OPERATOR_BUSY' };
  const queued =
    order.status === 'proposed'
      ? queueWorkOrder(order, 'herdwork_manual_activation')
      : order;
  const active = activateManualWorkOrder(
    queued,
    resolvedOperator,
    state.clock.ticks,
  );
  const workOrders = [...state.workOrders];
  workOrders[index] = active;
  return { ok: true, state: { ...state, workOrders }, orderId };
}

/** Weigh session: updates the herd's average weight with a seeded reading. */
export function runWeighSession(
  state: FarmState,
  sessionId: string,
  seed: string,
): HerdWorkResult {
  const current = herdWorkFor(state);
  const index = current.sessions.findIndex((item) => item.id === sessionId);
  const session = current.sessions[index];
  if (session === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (session.kind !== 'weigh')
    return { ok: false, state, code: 'WRONG_SPECIES' };
  if (session.complete) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const gate = herdWorkCompletionGate(state, session, state.clock);
  if (gate !== undefined) return { ok: false, state, code: gate };
  const weighed = state.livestock.find((herd) => herd.id === session.herdId);
  if (weighed === undefined) {
    return { ok: false, state, code: 'UNKNOWN_HERD' };
  }
  if (weighed.head <= 0) {
    return { ok: false, state, code: 'PRECONDITION_FAILED' };
  }
  const noise = uniform(
    seed,
    'livestock.condition',
    state.clock.day,
    `weigh:${sessionId}`,
    0,
  );
  const avgWeightKg = Math.round(
    (weighed?.avgWeightKg ??
      DEFAULT_CULL_WEIGHT_KG[weighed?.speciesId ?? ''] ??
      80) *
      (0.97 + noise * 0.06),
  );
  // A muster is the natural moment to seed or refresh the condition trend;
  // unweighed/empty herds keep their absent history untouched.
  const bcsHistory =
    weighed === undefined || weighed.head <= 0
      ? undefined
      : nextBcsHistory({
          history: weighed.conditionScoreHistory ?? [],
          conditionScore:
            weighed.conditionScore ??
            conditionScoreFromHealth(weighed.healthPct ?? 100),
          head: weighed.head,
          night: true,
        });
  const sessions = [...current.sessions];
  sessions[index] = {
    ...session,
    complete: true,
    completedPhaseKey: `${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`,
  };
  const chore = recordDirectHerdChore(
    withWork(postHerdWorkSessionCost(state, session, state.clock), {
      ...current,
      sessions,
    }),
    session.herdId,
  );
  const settled = settleHerdWorkOrder(chore.state, session);
  return {
    ok: true,
    state: {
      ...settled,
      livestock: settled.livestock.map((herd) =>
        herd.id === session.herdId
          ? {
              ...herd,
              avgWeightKg,
              ...(bcsHistory === undefined
                ? {}
                : { conditionScoreHistory: bcsHistory }),
            }
          : herd,
      ),
    },
    data: {
      id: sessionId,
      costCents: chore.overtimeCents,
      avgWeightKg,
      hours: HERD_WORK_KINDS.weigh.hours,
      directChoresThisPhase: chore.count,
      choreCapacityBound: chore.count > HERD_CHORE_PHASE_CAP,
    },
  };
}

/** Completes a hoof-trim session and stamps the herd's foot-care ledger. */
export function runHoofTrimSession(
  state: FarmState,
  sessionId: string,
): HerdWorkResult {
  const current = herdWorkFor(state);
  const index = current.sessions.findIndex((item) => item.id === sessionId);
  const session = current.sessions[index];
  if (session === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (session.kind !== 'hoof_trim')
    return { ok: false, state, code: 'WRONG_SPECIES' };
  if (session.complete) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const gate = herdWorkCompletionGate(state, session, state.clock);
  if (gate !== undefined) return { ok: false, state, code: gate };
  const herd = state.livestock.find((item) => item.id === session.herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  const sessions = [...current.sessions];
  sessions[index] = {
    ...session,
    complete: true,
    completedPhaseKey: `${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`,
  };
  const cared = recordCareTask(state, session.herdId, 'foot_trim');
  const chore = recordDirectHerdChore(
    withWork(postHerdWorkSessionCost(cared, session, state.clock), {
      ...current,
      sessions,
    }),
    session.herdId,
  );
  return {
    ok: true,
    state: settleHerdWorkOrder(chore.state, session),
    data: {
      id: sessionId,
      costCents: chore.overtimeCents,
      hours: HERD_WORK_KINDS.hoof_trim.hours,
      directChoresThisPhase: chore.count,
      choreCapacityBound: chore.count > HERD_CHORE_PHASE_CAP,
    },
  };
}

/** FEC-directed drench with a compounding resistance accumulator. */
export function runDrenchDecision(
  state: FarmState,
  sessionId: string,
  product: string,
  fecEpg: number,
  daysSinceFec: number,
  clock: SimClock,
  seed: string,
): HerdWorkResult {
  const current = herdWorkFor(state);
  const index = current.sessions.findIndex((item) => item.id === sessionId);
  const session = current.sessions[index];
  if (session === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (session.kind !== 'drench')
    return { ok: false, state, code: 'WRONG_SPECIES' };
  if (session.complete) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const gate = herdWorkCompletionGate(state, session, clock);
  if (gate !== undefined) return { ok: false, state, code: gate };
  const herd = state.livestock.find((item) => item.id === session.herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  if (product.length === 0)
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  const rule = TREATMENT_PRODUCT_RULES.find(
    (candidate) => candidate.productId === product,
  );
  if (rule === undefined) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (rule !== undefined && !rule.species.includes(herd.speciesId)) {
    return { ok: false, state, code: 'PRODUCT_SPECIES_MISMATCH' };
  }
  // Same precision authority as the husbandry treatment tool: a restricted
  // product needs a live vet script for this herd, and dose bands are graded.
  const precision = assessTreatmentPrecision({
    speciesId: herd.speciesId,
    product,
    state,
    herdId: herd.id,
  });
  if (!precision.allowed) {
    return { ok: false, state, code: precision.code };
  }
  const resistance = current.drenchResistance[session.herdId] ?? 0;
  const lastProduct = current.lastDrenchProduct?.[session.herdId] ?? null;
  const rotated = lastProduct === null || lastProduct !== product;
  const outcome = drenchEfficacy({
    daysSinceFec,
    fecEpg,
    product,
    lastDrenchProduct: lastProduct,
    refugiaShare: 0.1,
  });
  const roll = uniform(
    seed,
    'health.treatment',
    clock.day,
    `drench:${sessionId}`,
    0,
  );
  const selectionPressure = outcome.resistanceRisk
    ? 0.05
    : outcome.efficacy >= 0.9
      ? -0.02
      : 0.01;
  const nextResistance = Math.max(
    0,
    Math.min(1, resistance + selectionPressure + (roll < 0.1 ? 0.02 : 0)),
  );
  const sessions = [...current.sessions];
  sessions[index] = {
    ...session,
    complete: true,
    completedPhaseKey: `${clock.yearIndex}-${clock.day}-${clock.phase}`,
  };
  const withdrawalTicks = rule?.defaultWithdrawalTicks ?? 56;
  const treatment = recordTreatment(
    herd.id,
    product,
    clock.ticks,
    withdrawalTicks,
    undefined,
    sessionId,
  );
  // The advertised clean-out is a real production effect: a targeted drench
  // lifts health and clears the faecal-egg burden, while a blind repeat only
  // accrues resistance (the efficacy note says which happened).
  const targeted = outcome.efficacy >= 0.9;
  const healthGain = Math.round(outcome.efficacy * 2);
  const cared = recordCareTask(state, herd.id, 'deworm', clock);
  const chore = recordDirectHerdChore(
    withWork(postHerdWorkSessionCost(cared, session, state.clock), {
      ...current,
      sessions,
      drenchResistance: {
        ...current.drenchResistance,
        [session.herdId]: nextResistance,
      },
      lastDrenchProduct: {
        ...(current.lastDrenchProduct ?? {}),
        [session.herdId]: product,
      },
    }),
    session.herdId,
    clock,
  );
  const settled = settleHerdWorkOrder(chore.state, session);
  return {
    ok: true,
    state: {
      ...settled,
      livestock: settled.livestock.map((item) =>
        item.id === herd.id
          ? {
              ...item,
              treatments: [...(item.treatments ?? []), treatment],
              healthPct: Math.min(100, (item.healthPct ?? 100) + healthGain),
              ...(targeted
                ? {
                    parasiteProgramme: {
                      ...(item.parasiteProgramme ?? {}),
                      fecEpg: 0,
                    },
                  }
                : {}),
            }
          : item,
      ),
    },
    data: {
      id: sessionId,
      costCents: chore.overtimeCents,
      hours: HERD_WORK_KINDS.drench.hours,
      product,
      rotated,
      efficacy: outcome.efficacy,
      resistanceRisk: outcome.resistanceRisk,
      resistance: nextResistance,
      note: outcome.note,
      withdrawalTicks,
      healthGain,
      burdenCleared: targeted,
      complianceCode: precision.code,
      residueTestedProducts: [...RESIDUE_TESTED_PRODUCTS].sort(),
      directChoresThisPhase: chore.count,
      choreCapacityBound: chore.count > HERD_CHORE_PHASE_CAP,
    },
  };
}

/** Vaccine fridge: power failures raise temperature and reduce efficacy. */
function checkVaccineFridge(
  state: FarmState,
  clock: SimClock,
  seed: string,
): HerdWorkResult {
  const current = herdWorkFor(state);
  const coldChainProtected =
    current.coldChainProtectionYearIndex === clock.yearIndex &&
    (current.coldChainProtectionThroughDay ?? 0) >= clock.day;
  const powered = powerAvailable(state) || coldChainProtected;
  const noise = uniform(seed, 'weather', clock.day, 'fridge', 0);
  const temp = powered
    ? VACCINE_FRIDGE_TARGET_C + Math.round(noise * 2)
    : Math.min(20, current.fridgeTempC + 4);
  const excursion = temp >= VACCINE_FRIDGE_EXCURSION_C;
  return {
    ok: true,
    state: withWork(state, {
      ...current,
      fridgeTempC: temp,
      fridgeExcursions: current.fridgeExcursions + (excursion ? 1 : 0),
    }),
    data: { id: 'vaccine-fridge', costCents: 0 },
  };
}

/** Night pass: the fridge is created on first cold-chain risk, not by booking. */
export function advanceHerdWorkNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  // A powered farm with no seam has nothing to record yet; an outage (or an
  // already-materialized seam) must still warm the fridge so a never-mustered
  // herd cannot report a permanently perfect cold chain.
  if (state.extendedSystems?.herdWork === undefined && powerAvailable(state)) {
    return state;
  }
  const result = checkVaccineFridge(state, clock, seed);
  return result.ok ? result.state : state;
}

/** Alerts for due sessions and fridge excursions. */
export function herdWorkAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly deadlineDay: number;
}[] {
  const current = state.extendedSystems?.herdWork;
  if (current === undefined) return [];
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
    deadlineDay: number;
  }[] = current.sessions
    .filter(
      (session) =>
        !session.complete &&
        session.scheduledYearIndex * 365 + session.scheduledDay <= now,
    )
    .map((session) => ({
      id: `herdwork:${session.id}`,
      kind: 'event' as const,
      message: `${session.kind} session due on ${session.herdId}`,
      severity: 'medium' as const,
      enablingTool: 'manage_herd_work',
      // deadlineDay is a day-of-year like every other alert producer; the
      // absolute ordinal is only internal to the due comparison above.
      deadlineDay:
        ((session.scheduledYearIndex * 365 + session.scheduledDay - 1) % 365) +
        1,
    }));
  if (current.fridgeTempC >= VACCINE_FRIDGE_EXCURSION_C) {
    alerts.push({
      id: 'herdwork:fridge',
      kind: 'event',
      message: 'Vaccine fridge temperature excursion',
      severity: 'high',
      enablingTool: 'manage_herd_work',
      deadlineDay: state.clock.day,
    });
  }
  return alerts;
}
