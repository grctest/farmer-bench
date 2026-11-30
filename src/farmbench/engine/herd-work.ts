/**
 * Herd-work days: mustered trimming/weighing/drench sessions and a vaccine
 * fridge cold chain. All state is optional; absent seams are inert.
 */
// @lat: [[livestock-systems#Herd-work days]]
import { uniform } from '../core/rng.ts';
import { recordCareTask } from './care.ts';
import type { SimClock } from './clock.ts';
import { RESIDUE_TESTED_PRODUCTS } from './food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { DEFAULT_CULL_WEIGHT_KG } from './livestock-breeding.ts';
import { nextBcsHistory } from './livestock-depth.ts';
import { recordTreatment } from './livestock-health.ts';
import {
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
import { isOwnerUnavailable } from './wellbeing-system.ts';
import type { FarmState } from './state/types.ts';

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
export const VACCINE_FRIDGE_TARGET_C = 4;
export const VACCINE_FRIDGE_EXCURSION_C = 9;

/** One booked herd-work session. */
export interface HerdWorkSession {
  readonly id: string;
  readonly herdId: string;
  readonly kind: HerdWorkKind;
  readonly scheduledYearIndex: number;
  readonly scheduledDay: number;
  readonly costCents: number;
  readonly complete: boolean;
}

/** Optional herd-work seam. */
export interface HerdWorkState {
  readonly sessions: readonly HerdWorkSession[];
  readonly drenchResistance: Readonly<Record<string, number>>;
  readonly lastDrenchProduct?: Readonly<Record<string, string>>;
  readonly fridgeTempC: number;
  readonly fridgeExcursions: number;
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

/**
 * Crew hours available to mustered work in the supplied phase. The scheduler
 * module is not a local owner, so this wraps its published capacity pipeline
 * (phase window, live crew, owner capacity and the daily overhead reserve).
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
  return availableCrewHours(
    capacity,
    resolveOverheadReserveHours(state, resources),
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
  // Unavailability binds mustered work: an injured owner with no employed
  // crew leaves the session queued instead of completing hands-free.
  const employed = (state.labour?.workers ?? []).filter(
    (worker) => worker.employed,
  ).length;
  if (
    isOwnerUnavailable(state.extendedSystems?.ownerInjury) &&
    employed === 0
  ) {
    return 'NO_OPERATOR';
  }
  if (herdWorkPhaseHours(state, clock) < HERD_WORK_KINDS[session.kind].hours) {
    return 'CAPACITY_EXCEEDED';
  }
  return undefined;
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
  if (current.sessions.length >= MAX_HERD_SESSIONS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const profile = HERD_WORK_KINDS[kind];
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  if (
    !Number.isFinite(scheduledDay) ||
    scheduledDay < 1 ||
    scheduledDay > 365
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const session: HerdWorkSession = {
    id: `HERDWORK-${clock.yearIndex}-${herd.id}-${kind}-${current.sessions.length}`,
    herdId,
    kind,
    scheduledYearIndex: clock.yearIndex,
    scheduledDay: Math.floor(scheduledDay),
    costCents: profile.costCents,
    complete: false,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Herd work: ${kind} on ${herdId}`,
    [
      {
        accountId: 'labor',
        direction: 'debit',
        amountCents: profile.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: profile.costCents,
      },
    ],
  );
  return {
    ok: true,
    state: {
      ...withWork(state, {
        ...current,
        sessions: [...current.sessions, session],
      }),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { id: session.id, costCents: profile.costCents },
  };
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
  const noise = uniform(
    seed,
    'livestock.condition',
    state.clock.day,
    `weigh:${sessionId}`,
    0,
  );
  const weighed = state.livestock.find((herd) => herd.id === session.herdId);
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
  sessions[index] = { ...session, complete: true };
  return {
    ok: true,
    state: {
      ...withWork(state, { ...current, sessions }),
      livestock: state.livestock.map((herd) =>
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
      costCents: 0,
      avgWeightKg,
      hours: HERD_WORK_KINDS.weigh.hours,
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
  sessions[index] = { ...session, complete: true };
  const cared = recordCareTask(state, session.herdId, 'foot_trim');
  return {
    ok: true,
    state: withWork(cared, { ...current, sessions }),
    data: {
      id: sessionId,
      costCents: 0,
      hours: HERD_WORK_KINDS.hoof_trim.hours,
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
  if (rule !== undefined && !rule.species.includes(herd.speciesId)) {
    return { ok: false, state, code: 'PRODUCT_SPECIES_MISMATCH' };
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
  sessions[index] = { ...session, complete: true };
  const withdrawalTicks = rule?.defaultWithdrawalTicks ?? 56;
  const treatment = recordTreatment(
    herd.id,
    product,
    clock.ticks,
    withdrawalTicks,
    undefined,
    sessionId,
  );
  return {
    ok: true,
    state: {
      ...withWork(state, {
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
      livestock: state.livestock.map((item) =>
        item.id === herd.id
          ? { ...item, treatments: [...(item.treatments ?? []), treatment] }
          : item,
      ),
    },
    data: {
      id: sessionId,
      costCents: 0,
      hours: HERD_WORK_KINDS.drench.hours,
      product,
      rotated,
      efficacy: outcome.efficacy,
      resistanceRisk: outcome.resistanceRisk,
      resistance: nextResistance,
      note: outcome.note,
      withdrawalTicks,
      residueTestedProducts: [...RESIDUE_TESTED_PRODUCTS].sort(),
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
  const powered = powerAvailable(state);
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
      deadlineDay: session.scheduledYearIndex * 365 + session.scheduledDay,
    }));
  if (current.fridgeTempC >= VACCINE_FRIDGE_EXCURSION_C) {
    alerts.push({
      id: 'herdwork:fridge',
      kind: 'event',
      message: 'Vaccine fridge temperature excursion',
      severity: 'high',
      enablingTool: 'manage_herd_work',
      deadlineDay: now,
    });
  }
  return alerts;
}
