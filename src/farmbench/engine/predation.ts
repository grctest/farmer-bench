/**
 * Livestock predation, dead-stock disposal choice and barn hygiene.
 *
 * The seam is per-herd and optional. Herds without `predation` keep the
 * existing fox-raid and hygiene behavior exactly as before.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli, rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  careTaskClaimedThisTick,
  outstandingDisposalDeaths,
  recordCareTask,
  recordDisposalCareTask,
  retireDeadIndividuals,
} from './care.ts';
import type { SimClock } from './clock.ts';
import {
  type GrazingReserveView,
  grazingReserveView,
} from './housing-grazing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { WORKING_DOG_CAP } from './livestock-constants.ts';
import { appendHerdMovement } from './livestock-movements.ts';
import {
  livestockWriteOffEntries,
  removeHeadAndValue,
} from './livestock-value.ts';
import {
  GUARDIAN_MIN_HEALTH_PCT,
  guardianRefusalEnablingTool,
  guardianWalkReduction,
  guardianWalkRefusal,
  withoutGuardianWalkStamp,
} from './species-husbandry.ts';
import type {
  FarmState,
  HerdPredationState,
  HerdState,
} from './state/types.ts';
import {
  deadStockConditionSeverity,
  deadStockDeadlineHours,
} from './waste-system.ts';

// @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
/** Published predators with seasonal risk and legal status. */
export const PREDATOR_PROFILES = {
  coyote: {
    label: 'Coyote',
    peakDay: 170,
    spreadDays: 90,
    killP: 0.018,
    injuryP: 0.012,
    protected: false,
  },
  fox: {
    label: 'Fox',
    peakDay: 90,
    spreadDays: 100,
    killP: 0.012,
    injuryP: 0.008,
    protected: false,
  },
  raptor: {
    label: 'Raptor',
    peakDay: 200,
    spreadDays: 120,
    killP: 0.009,
    injuryP: 0.005,
    protected: true,
  },
  feral_dog: {
    label: 'Feral dog',
    peakDay: 180,
    spreadDays: 150,
    killP: 0.02,
    injuryP: 0.015,
    protected: false,
  },
} as const;

/** One predator id. */
export type PredatorId = keyof typeof PREDATOR_PROFILES;

/**
 * Published controls with cost, efficacy and legal constraints: the installable
 * non-animal protection menu. A guardian dog is capital, not a control, so ids here
 * are the valid `controlId` values.
 */
export const PREDATOR_CONTROLS = {
  electric_fence: {
    label: 'Electric fence',
    costCents: 600,
    costPerHeadCents: 20,
    efficacy: 0.65,
    needsPermit: false,
  },
  night_penning: {
    label: 'Night penning',
    costCents: 300,
    costPerHeadCents: 10,
    efficacy: 0.45,
    needsPermit: false,
  },
  lighting: {
    label: 'Night lighting',
    costCents: 200,
    costPerHeadCents: 8,
    efficacy: 0.25,
    needsPermit: false,
  },
  trap: {
    label: 'Trapping',
    costCents: 150,
    costPerHeadCents: 6,
    efficacy: 0.7,
    needsPermit: true,
  },
} as const;

/** One predator control id. */
export type PredatorControlId = keyof typeof PREDATOR_CONTROLS;

/** Bounds on retained records. */
export const MAX_PREDATION_EVENTS = 24;
export const MAX_PREDATOR_CONTROLS = 8;
/**
 * Maximum guardian dog herds one protected herd may reference. Purpose: keeps
 * the cross-herd reduction bounded and aligned with the catalog working-dog
 * cap. Owner: predation domain; Sync: single-sourced from `WORKING_DOG_CAP`.
 */
export const MAX_GUARDIAN_HERDS = WORKING_DOG_CAP;

/** Baseline nightly pest pressure before controls. */
export const BASE_PEST_COUNT = 4;

/** Paid labour and materials for one barn hygiene round (base + per head). */
export const BARN_HYGIENE_COST_CENTS = 30;
/** Per-head component of one barn hygiene round, scaled to flock size. */
export const BARN_HYGIENE_COST_CENTS_PER_HEAD = 0.25;

/**
 * Share of herd head removed by one successful nightly kill, floored at one.
 * Purpose: keeps per-herd risk and loss comparable when a flock scales from 60
 * to 1,000 head instead of always removing exactly one animal.
 */
export const PREDATION_KILL_SHARE_PER_HEAD = 0.01;

/** Head removed by one successful nightly kill, floored at one. */
export function predationKillHead(head: number): number {
  return Math.max(
    1,
    Math.ceil(Math.max(0, head) * PREDATION_KILL_SHARE_PER_HEAD),
  );
}

/** Days a recorded kill/injury keeps raising an actionable alert. */
export const PREDATION_EVENT_ALERT_DAYS = 7;

/** Total cost of a control scaled to the herd it protects. */
export function predatorControlCostCents(
  controlId: PredatorControlId,
  head: number,
): number {
  const profile = PREDATOR_CONTROLS[controlId];
  return Math.max(
    profile.costCents,
    Math.ceil(profile.costPerHeadCents * Math.max(0, head)),
  );
}

/** Total cost of one barn hygiene round scaled to the herd. */
export function barnHygieneCostCents(head: number): number {
  return (
    BARN_HYGIENE_COST_CENTS +
    Math.ceil(BARN_HYGIENE_COST_CENTS_PER_HEAD * Math.max(0, head))
  );
}

/**
 * Provisional dead-stock disposal economics. Rendering and composting remove
 * attractants and disease source; burial is the unmanaged baseline. The old
 * table inverted both effects and priced every method at zero.
 */
export const DISPOSAL_METHODS: Readonly<
  Record<
    'render' | 'compost' | 'bury',
    {
      readonly label: string;
      readonly costCents: number;
      readonly predationFactor: number;
      readonly diseaseFactor: number;
    }
  >
> = {
  render: {
    label: 'Rendering / haul-away',
    costCents: 1_800,
    predationFactor: 0.85,
    diseaseFactor: 0.75,
  },
  compost: {
    label: 'On-farm composting',
    costCents: 400,
    predationFactor: 0.9,
    diseaseFactor: 0.85,
  },
  bury: {
    label: 'Burial',
    costCents: 600,
    predationFactor: 1,
    diseaseFactor: 1,
  },
};

/** Result of a predation or hygiene action. */
export type PredationResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: Record<string, unknown>;
    };

/** Returns a herd's predation seam, or undefined. */
export function predationFor(herd: HerdState): HerdPredationState | undefined {
  return herd.predation;
}

/**
 * Deaths that still lack a later disposal task. One disposal clears one
 * carcass, so the paired helper prevents a single record from erasing several
 * deaths; the count feeds both raid attractance and disease introduction.
 */
export function uncollectedCarcassCount(herd: HerdState): number {
  return outstandingDisposalDeaths(herd).length;
}

/** Replaces one herd's predation seam. */
function withPredation(
  state: FarmState,
  herdId: string,
  predation: HerdPredationState,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? { ...herd, predation } : herd,
    ),
  };
}

/** Posts a balanced cost to an expense account and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: string,
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId, direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Opts one herd into the predation and hygiene domain. */
export function registerPredation(
  state: FarmState,
  herdId: string,
): PredationResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  if (herd.predation !== undefined) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  return {
    ok: true,
    state: {
      ...state,
      livestock: state.livestock.map((item) =>
        item.id === herdId
          ? {
              ...item,
              predation: {
                events: [],
                controls: [],
                beddingConditionPct: 90,
                pestCount: BASE_PEST_COUNT,
              },
            }
          : item,
      ),
    },
    data: { id: herdId, costCents: 0 },
  };
}

/**
 * Combines the live, worked guardian dogs referenced by a protected herd, so a dog's
 * deterrence lands on the guarded enterprise. Only healthy, freshly walked dogs count.
 */
export function assignedGuardianReduction(
  state: FarmState,
  herd: HerdState,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  const ids = herd.predation?.guardianHerdIds ?? [];
  let reduction = 0;
  let used = 0;
  for (const id of ids) {
    if (used >= MAX_GUARDIAN_HERDS) break;
    const dog = state.livestock.find((item) => item.id === id);
    if (dog === undefined) continue;
    if (dog.speciesId !== 'guardian_dog' && dog.speciesId !== 'dog') continue;
    const contribution = Math.max(
      0,
      Math.min(1, guardianWalkReduction(dog, clock)),
    );
    if (contribution <= 0) continue;
    reduction = 1 - (1 - reduction) * (1 - contribution);
    used += 1;
  }
  return Math.round(reduction * 1000) / 1000;
}

/**
 * Links a live, worked guardian dog to a protected herd: the only writer of
 * `guardianHerdIds`, bounded and de-duplicated, rejecting a stale or dead dog with
 * no mutation.
 */
export function assignGuardian(
  state: FarmState,
  herdId: string,
  guardianHerdId: string,
  clock: SimClock,
): PredationResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  const dog = state.livestock.find((item) => item.id === guardianHerdId);
  if (herd === undefined || dog === undefined) {
    return { ok: false, state, code: 'UNKNOWN_HERD' };
  }
  if (herd.predation === undefined) {
    return {
      ok: false,
      state,
      code: 'GUARDIAN_NOT_REGISTERED',
      data: { enablingTool: 'manage_predation action=register' },
    };
  }
  if (
    dog.speciesId !== 'guardian_dog' &&
    dog.speciesId !== 'dog' &&
    dog.workingAnimal !== true
  ) {
    return { ok: false, state, code: 'NOT_A_GUARDIAN_DOG' };
  }
  if (herdId === guardianHerdId) {
    return { ok: false, state, code: 'GUARDIAN_SELF_ASSIGNED' };
  }
  if (dog.head <= 0) {
    return { ok: false, state, code: 'GUARDIAN_NOT_LIVE' };
  }
  // Assignment uses the same health floor as the deterrence curve: a dog that
  // still contributes partial efficacy can be re-assigned, so a 55%-health dog
  // is not refused with GUARDIAN_UNHEALTHY while already deterring (GD-10).
  if ((dog.healthPct ?? 100) <= GUARDIAN_MIN_HEALTH_PCT) {
    return { ok: false, state, code: 'GUARDIAN_UNHEALTHY' };
  }
  if (guardianWalkReduction(dog, clock) <= 0) {
    const code = guardianWalkRefusal(dog, clock) ?? 'GUARDIAN_WALK_STALE';
    return {
      ok: false,
      state,
      code,
      data: { enablingTool: guardianRefusalEnablingTool(code) },
    };
  }
  const current = herd.predation.guardianHerdIds ?? [];
  if (current.includes(guardianHerdId)) {
    return { ok: true, state, data: { id: guardianHerdId, costCents: 0 } };
  }
  const protectsElsewhere = state.livestock.some(
    (other) =>
      other.id !== herdId &&
      (other.predation?.guardianHerdIds ?? []).includes(guardianHerdId),
  );
  if (protectsElsewhere) {
    return { ok: false, state, code: 'GUARDIAN_ALREADY_ASSIGNED' };
  }
  if (current.length >= MAX_GUARDIAN_HERDS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  return {
    ok: true,
    state: withPredation(state, herdId, {
      ...herd.predation,
      guardianHerdIds: [...current, guardianHerdId],
    }),
    data: { id: guardianHerdId, costCents: 0 },
  };
}

/** Effective control efficacy, decaying with age and condition. */
function controlEfficacy(
  control: HerdPredationState['controls'][number],
  clock: SimClock,
): number {
  const profile = PREDATOR_CONTROLS[control.controlId as PredatorControlId];
  if (profile === undefined) return 0;
  const age =
    clock.yearIndex * 365 +
    clock.day -
    (control.installedYearIndex * 365 + control.installedDay);
  const condition = Math.max(0, Math.min(1, control.conditionPct / 100));
  return profile.efficacy * condition * Math.max(0.3, 1 - age / 730);
}

/**
 * Night-shelter factor for the predation seam: confined/barn housing cuts the
 * nightly draw to a small residual risk, an explicit `predatorProofed` stamp
 * removes it, and range keeps the full seasonal risk. Purpose: makes
 * `move_herd` and proofing change the same probability the Night draw settles.
 */
export const PREDATION_CONFINED_RISK_FACTOR = 0.1;
export function predationHousingFactor(herd: HerdState): number {
  if (herd.predatorProofed === true) return 0;
  if (herd.housing === 'confined') return PREDATION_CONFINED_RISK_FACTOR;
  if (herd.shelterKind === 'barn') return PREDATION_CONFINED_RISK_FACTOR;
  return 1;
}

/**
 * Seasonal, seeded nightly kill probability after controls and guardians.
 * Purpose: the single risk authority read by the Night draw and the agent view.
 * Owner: predation domain; Sync: `state` supplies the assigned guardian herds;
 * an omitted state keeps the legacy single-herd calculation for pure callers.
 */
export function predationRisk(
  seed: string,
  herd: HerdState,
  clock: SimClock,
  state?: FarmState,
): { predatorId: PredatorId; probability: number } {
  const ids = Object.keys(PREDATOR_PROFILES) as PredatorId[];
  let risk = 0;
  let chosen: PredatorId = 'fox';
  for (let index = 0; index < ids.length; index += 1) {
    const predatorId = ids[index] as PredatorId;
    const profile = PREDATOR_PROFILES[predatorId];
    // Night-settled coordinate: phase-independent so a morning read predicts
    // the same draw the Night pass settles for that calendar day.
    const phase = rngPhaseCoordinate(
      clock.yearIndex,
      'night',
      'predation',
      `${herd.id}:${predatorId}`,
    );
    const draw = uniform(seed, 'predation', clock.day, phase, 0);
    const season =
      0.2 +
      0.8 *
        Math.max(
          0,
          1 - Math.abs(clock.day - profile.peakDay) / profile.spreadDays,
        );
    const pressure = profile.killP * season * (0.7 + draw * 0.6);
    if (pressure > risk) {
      risk = pressure;
      chosen = predatorId;
    }
  }
  // Legacy `guardian_dog` controls (from before the buy+assign path) are
  // ignored here: the authoritative deterrence comes from live guardian herds
  // assigned to this one. Other controls keep their existing decay curve.
  const controls = (herd.predation?.controls ?? []).filter(
    (control) => control.controlId !== 'guardian_dog',
  );
  let reduction = 0;
  for (const control of controls) {
    reduction = 1 - (1 - reduction) * (1 - controlEfficacy(control, clock));
  }
  const guardian = Math.max(
    0,
    Math.min(
      1,
      state === undefined ? 0 : assignedGuardianReduction(state, herd, clock),
    ),
  );
  reduction = 1 - (1 - reduction) * (1 - guardian);
  const method = herd.predation?.disposalMethod;
  const carcasses =
    method === undefined ? 1 : DISPOSAL_METHODS[method].predationFactor;
  const attractant = 1 + Math.min(0.5, uncollectedCarcassCount(herd) * 0.1);
  const bedding = Math.max(
    0,
    Math.min(100, herd.predation?.beddingConditionPct ?? 90),
  );
  const hygiene = 1 + Math.max(0, 90 - bedding) / 200;
  const housing = predationHousingFactor(herd);
  return {
    predatorId: chosen,
    probability: Math.min(
      0.2,
      risk * (1 - reduction) * carcasses * attractant * hygiene * housing,
    ),
  };
}

/** Published band cutoffs, percent of one night's kill probability. */
export const PREDATION_RISK_BAND_MEDIUM_PCT = 1;
export const PREDATION_RISK_BAND_HIGH_PCT = 2;

/** Agent-facing risk band. */
export type PredationRiskBand = 'low' | 'medium' | 'high';

/**
 * Labels a nightly risk percent. Purpose: one band authority shared by the
 * predation tool, the herd observation and tests, so a band can only move when
 * the engine's `predationRisk` probability moves. Owner: predation domain;
 * Sync: cutoffs are readout labels, never settlement inputs.
 */
export function predationRiskBand(nightlyRiskPct: number): PredationRiskBand {
  if (nightlyRiskPct >= PREDATION_RISK_BAND_HIGH_PCT) return 'high';
  if (nightlyRiskPct >= PREDATION_RISK_BAND_MEDIUM_PCT) return 'medium';
  return 'low';
}

/** Protection in place and its measured before/after effect on the risk. */
export interface PredationProtectionView {
  readonly controlsEfficacyPct: number;
  readonly guardianEfficacyPct: number;
  readonly combinedEfficacyPct: number;
  /** Engine risk with the herd's controls and guardians removed. */
  readonly riskWithoutProtectionPct: number;
  /** Engine risk exactly as `predationRisk` publishes it. */
  readonly riskWithProtectionPct: number;
  /** Measured drop from protection, percentage points of nightly risk. */
  readonly avoidedRiskPct: number;
}

/**
 * Measures installed protection instead of restating the formula: the before/after
 * effect of controls and guardian dogs from `predationRisk` itself. Never settles.
 */
export function predationProtectionEffect(
  state: FarmState,
  herd: HerdState,
  seed: string,
): PredationProtectionView {
  const withProtection = predationRisk(
    seed,
    herd,
    state.clock,
    state,
  ).probability;
  let controlReduction = 0;
  for (const control of (herd.predation?.controls ?? []).filter(
    (entry) => entry.controlId !== 'guardian_dog',
  )) {
    controlReduction =
      1 - (1 - controlReduction) * (1 - controlEfficacy(control, state.clock));
  }
  const guardianReduction = Math.max(
    0,
    Math.min(1, assignedGuardianReduction(state, herd, state.clock)),
  );
  const unprotectedHerd: HerdState =
    herd.predation === undefined
      ? herd
      : {
          ...herd,
          predation: {
            ...herd.predation,
            controls: [],
            guardianHerdIds: [],
          },
        };
  const withoutProtection = predationRisk(
    seed,
    unprotectedHerd,
    state.clock,
    state,
  ).probability;
  const withPct = Math.round(withProtection * 1000) / 10;
  const withoutPct = Math.round(withoutProtection * 1000) / 10;
  return {
    controlsEfficacyPct: Math.round(controlReduction * 100),
    guardianEfficacyPct: Math.round(guardianReduction * 100),
    combinedEfficacyPct: Math.round(
      (1 - (1 - controlReduction) * (1 - guardianReduction)) * 100,
    ),
    riskWithoutProtectionPct: withoutPct,
    riskWithProtectionPct: withPct,
    avoidedRiskPct: Math.max(0, Math.round((withoutPct - withPct) * 10) / 10),
  };
}

/** One actionable step on the post-event recovery path. */
export interface PredationRecoveryStep {
  readonly code:
    | 'dispose-carcasses'
    | 'install-protection'
    | 'assign-guardian'
    | 'clean-barn'
    | 'treat-injuries'
    | 'restock'
    | 'review-risk';
  readonly label: string;
  /** Registered tool that performs the step. */
  readonly enablingTool: string;
  readonly required: boolean;
}

/** Recovery path after a predation event: always a paid restock, never a mint. */
export interface PredationRecoveryView {
  readonly recoverable: true;
  /** Recovery never adds head for free; restock is a paid `buy_livestock`. */
  readonly freeRestock: false;
  readonly herdEmpty: boolean;
  readonly steps: readonly PredationRecoveryStep[];
}

// @lat: [[livestock#Livestock and apiary#Lifecycle verbs and recovery]]
/**
 * Builds the recovery path from persisted state: a kill or injury leaves a
 * next-action list, and restocking is always the paid purchase tool.
 */
export function predationRecoveryPath(
  state: FarmState,
  herd: HerdState,
  seed: string,
): PredationRecoveryView {
  const steps: PredationRecoveryStep[] = [];
  const uncollected = uncollectedCarcassCount(herd);
  if (uncollected > 0) {
    steps.push({
      code: 'dispose-carcasses',
      label: `Dispose ${uncollected} carcass(es) before the dead-stock deadline`,
      enablingTool: 'manage_predation',
      required: true,
    });
  }
  const protection = predationProtectionEffect(state, herd, seed);
  if (protection.combinedEfficacyPct <= 0) {
    steps.push({
      code: 'install-protection',
      label: 'Install a priced predator control',
      enablingTool: 'manage_predation',
      required: false,
    });
  }
  if (protection.guardianEfficacyPct <= 0) {
    steps.push({
      code: 'assign-guardian',
      label: 'Buy a guardian dog, walk it, then assign it to this herd',
      enablingTool: 'manage_predation',
      required: false,
    });
  }
  if (
    (herd.predation?.beddingConditionPct ?? 90) < 60 ||
    (herd.predation?.pestCount ?? 0) >= 5
  ) {
    steps.push({
      code: 'clean-barn',
      label: 'Run a paid barn-hygiene round',
      enablingTool: 'manage_predation',
      required: false,
    });
  }
  if (
    (herd.predation?.events ?? [])
      .slice(-3)
      .some((event) => event.kind === 'injury')
  ) {
    steps.push({
      code: 'treat-injuries',
      label: 'Treat injured animals',
      enablingTool: 'manage_livestock',
      required: false,
    });
  }
  if (
    herd.head <= 0 ||
    (herd.predation?.events ?? []).some((event) => event.kind === 'kill')
  ) {
    steps.push({
      code: 'restock',
      label: 'Restock by buying head at catalog price (no free restock)',
      enablingTool: 'buy_livestock',
      required: herd.head <= 0,
    });
  }
  steps.push({
    code: 'review-risk',
    label: 'Re-read the risk band after each step',
    enablingTool: 'manage_predation',
    required: false,
  });
  return {
    recoverable: true,
    freeRestock: false,
    herdEmpty: herd.head <= 0,
    steps,
  };
}

/** Agent-visible seasonal predation risk for one herd. */
export interface PredationRiskView {
  readonly herdId: string;
  /** True once `registerPredation` has opted the herd into the seam. */
  readonly enrolled: boolean;
  readonly predatorId: PredatorId;
  readonly nightlyRiskPct: number;
  readonly riskBand: PredationRiskBand;
  readonly peakDay: number;
  /** Days to the next seasonal peak, wrapped across the crop year. */
  readonly daysToPeak: number;
  readonly controls: readonly {
    readonly controlId: string;
    readonly efficacyPct: number;
  }[];
  readonly guardianWalkEfficacyPct: number;
  readonly uncollectedCarcasses: number;
  /** Derived hygiene/carcass disease-introduction multiplier. */
  readonly introductionMultiplier: number;
  readonly protection: PredationProtectionView;
  /** Pasture condition as the environment system publishes it. */
  readonly pasture: GrazingReserveView;
  readonly recovery: PredationRecoveryView;
}

/** Publishes the previously internal-only risk band to tools and observation. */
export function predationRiskView(
  state: FarmState,
  seed: string,
): readonly PredationRiskView[] {
  const pasture = grazingReserveView(state);
  return state.livestock.map((herd) => {
    const risk = predationRisk(seed, herd, state.clock, state);
    const profile = PREDATOR_PROFILES[risk.predatorId];
    const nightlyRiskPct = Math.round(risk.probability * 1000) / 10;
    return {
      herdId: herd.id,
      enrolled: herd.predation !== undefined,
      predatorId: risk.predatorId,
      nightlyRiskPct,
      riskBand: predationRiskBand(nightlyRiskPct),
      peakDay: profile.peakDay,
      daysToPeak: (((profile.peakDay - state.clock.day) % 365) + 365) % 365,
      controls: (herd.predation?.controls ?? []).map((control) => ({
        controlId: control.controlId,
        efficacyPct: Math.round(controlEfficacy(control, state.clock) * 100),
      })),
      guardianWalkEfficacyPct: Math.round(
        assignedGuardianReduction(state, herd, state.clock) * 100,
      ),
      uncollectedCarcasses: uncollectedCarcassCount(herd),
      introductionMultiplier: predationIntroductionMultiplier(herd),
      protection: predationProtectionEffect(state, herd, seed),
      // Read the environment's pasture reserve verbatim; never re-derive it.
      pasture,
      recovery: predationRecoveryPath(state, herd, seed),
    };
  });
}

/** Installs a priced control; lethal control requires a permit. */
export function installPredatorControl(
  state: FarmState,
  herdId: string,
  controlId: string,
  clock: SimClock,
  permit: boolean,
): PredationResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  const current = herd?.predation;
  if (herd === undefined || current === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  const profile = PREDATOR_CONTROLS[controlId as PredatorControlId];
  if (profile === undefined) {
    return { ok: false, state, code: 'UNKNOWN_PRODUCT' };
  }
  if (profile.needsPermit && !permit) {
    return { ok: false, state, code: 'PERMIT_REQUIRED' };
  }
  if (current.controls.length >= MAX_PREDATOR_CONTROLS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = predatorControlCostCents(
    controlId as PredatorControlId,
    herd.head,
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const record = {
    id: `PRED-CTRL-${herdId}-${current.controls.length}`,
    controlId,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    permit: profile.needsPermit ? permit : false,
    conditionPct: 100,
  };
  const paid = pay(
    state,
    clock,
    costCents,
    `Predator control: ${controlId}`,
    'repairs',
  );
  return {
    ok: true,
    state: withPredation(paid, herdId, {
      ...current,
      controls: [...current.controls, record],
    }),
    data: { id: record.id, costCents },
  };
}

/** Records the farm's dead-stock disposal method. */
export function chooseDisposalMethod(
  state: FarmState,
  herdId: string,
  method: 'render' | 'compost' | 'bury',
): PredationResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  const current = herd?.predation;
  if (current === undefined || herd === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (!['render', 'compost', 'bury'].includes(method)) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  // The fee is per disposed carcass: choosing a method with nothing pending is
  // free and must not charge, claim a care task, or grant a permanent risk
  // multiplier for free.
  if (uncollectedCarcassCount(herd) <= 0) {
    return {
      ok: true,
      state,
      data: { id: method, costCents: 0 },
    };
  }
  if (careTaskClaimedThisTick(herd, 'dispose', state.clock)) {
    return { ok: false, state, code: 'PRECONDITION_FAILED' };
  }
  const profile = DISPOSAL_METHODS[method];
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const paid = pay(
    state,
    state.clock,
    profile.costCents,
    `Dead-stock disposal: ${method}`,
    'veterinary',
  );
  // Recording the duty stops the disposal-compounding clock: paying the fee
  // alone leaves every death stale and keeps the nightly charge accruing.
  const recorded = recordDisposalCareTask(paid, herdId, state.clock);
  // The paid pickup also retires the dead individual rows so the deadstock
  // sale gate clears on this path, exactly as it does on husbandry_task.
  const retired = {
    ...recorded,
    livestock: recorded.livestock.map((candidate) =>
      candidate.id === herdId ? retireDeadIndividuals(candidate) : candidate,
    ),
  };
  return {
    ok: true,
    state: withPredation(retired, herdId, {
      ...current,
      disposalMethod: method,
    }),
    data: { id: method, costCents: profile.costCents },
  };
}

/** Priced barn hygiene round: care ledger, condition and pest count. */
export function checkBarnHygiene(
  state: FarmState,
  herdId: string,
  clock: SimClock,
  seed: string,
): PredationResult {
  const herd = state.livestock.find((item) => item.id === herdId);
  const current = herd?.predation;
  if (herd === undefined || current === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  const costCents =
    barnHygieneCostCents(herd.head) +
    CARE_TASK_SPECS.bedding.costCents +
    CARE_TASK_SPECS.clean.costCents;
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const paid = pay(
    state,
    clock,
    costCents,
    `Barn hygiene: ${herdId}`,
    CARE_EXPENSE_ACCOUNTS.bedding ?? 'bedding',
  );
  const recorded = recordCareTask(paid, herdId, 'bedding', clock);
  const cleaned = recordCareTask(recorded, herdId, 'clean', clock);
  const pestDraw = uniform(seed, 'predation', clock.day, `pests:${herdId}`, 0);
  return {
    ok: true,
    state: withPredation(cleaned, herdId, {
      ...current,
      beddingConditionPct: 95,
      pestCount: Math.max(0, Math.floor(pestDraw * 6)),
      lastHygieneDay: clock.day,
    }),
    data: { id: herdId, costCents },
  };
}

/**
 * Dead-stock disposal gate: absolute-ordinal age of the oldest undisposed death
 * against the severity-scaled deadline window; the idempotent overdue notice names
 * the disposal tool, and projections never settle here.
 */
export function deadStockDisposalGate(
  herd: HerdState,
  clock: SimClock,
): {
  readonly overdueHead: number;
  readonly deadlineHours: number;
  readonly oldestAgeHours: number;
  readonly overdue: boolean;
} {
  const rawSeverity = deadStockConditionSeverity({
    healthPct: herd.healthPct,
    diseaseSeverity: herd.disease?.severity,
  });
  const severity = Number.isFinite(rawSeverity) ? rawSeverity : 0.5;
  const deadlineHours = deadStockDeadlineHours(severity);
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  const remainingDeaths = outstandingDisposalDeaths(herd).map(
    (death) => death.ordinal,
  );
  if (remainingDeaths.length === 0) {
    return { overdueHead: 0, deadlineHours, oldestAgeHours: 0, overdue: false };
  }
  const oldest = remainingDeaths.reduce(
    (min, ordinal) => Math.min(min, ordinal),
    nowOrdinal,
  );
  const oldestAgeHours = Math.max(0, (nowOrdinal - oldest) * 24);
  return {
    overdueHead: remainingDeaths.length,
    deadlineHours,
    oldestAgeHours,
    overdue: oldestAgeHours > deadlineHours,
  };
}

/** Idempotent Night-gate notice id for one herd's dead-stock deadline. */
export function deadStockOverdueNoticeId(
  herdId: string,
  yearIndex: number,
  day: number,
): string {
  return `dead_stock_overdue:${herdId}:${yearIndex}:${day}`;
}

/**
 * Night pass: a bounded predation draw with real head loss and injury.
 * Deaths use the existing movement ledger so disposal clocks still see them.
 */
export function advancePredationNight(
  state: FarmState,
  seed: string,
  nightClock?: SimClock,
): FarmState {
  let next = state;
  const clock = nightClock ?? state.clock;
  for (const herd of state.livestock) {
    const current0 = herd.predation;
    if (current0 === undefined) {
      continue;
    }
    // Barn hygiene decays nightly so the care loop stays live: bedding
    // condition drifts down and pest pressure creeps up without a round.
    const decayed: HerdPredationState = {
      ...current0,
      beddingConditionPct: Math.max(
        40,
        (current0.beddingConditionPct ?? 90) - 1.5,
      ),
      pestCount: Math.min(
        8,
        (current0.pestCount ?? 0) +
          (uniform(seed, 'predation', clock.day, `pestdrift:${herd.id}`, 0) <
          0.3
            ? 1
            : 0),
      ),
    };
    next = withPredation(next, herd.id, decayed);
    // Retain only the newest events so the record cap never freezes the roll.
    const current: HerdPredationState =
      decayed.events.length > MAX_PREDATION_EVENTS
        ? {
            ...decayed,
            events: decayed.events.slice(-MAX_PREDATION_EVENTS),
          }
        : decayed;
    if (current.events.length >= MAX_PREDATION_EVENTS) {
      next = withPredation(next, herd.id, {
        ...current,
        events: current.events.slice(-(MAX_PREDATION_EVENTS - 1)),
      });
    }
    const risk = predationRisk(seed, herd, clock, state);
    if (
      !bernoulli(
        risk.probability,
        seed,
        'predation',
        clock.day,
        `event:${herd.id}`,
        0,
      )
    ) {
      continue;
    }
    const injury = bernoulli(
      Math.min(
        1,
        PREDATOR_PROFILES[risk.predatorId].injuryP /
          Math.max(1e-9, PREDATOR_PROFILES[risk.predatorId].killP),
      ),
      seed,
      'predation',
      clock.day,
      `injury:${herd.id}`,
      0,
    );
    const kill = !injury && herd.head > 0;
    const head = kill ? predationKillHead(herd.head) : 0;
    const retained =
      next.livestock.find((item) => item.id === herd.id)?.predation ?? current;
    const event = {
      id: `PRED-EVENT-${clock.yearIndex}-${clock.day}-${herd.id}-${retained.events.length}`,
      predatorId: risk.predatorId,
      yearIndex: clock.yearIndex,
      day: clock.day,
      kind: injury
        ? ('injury' as const)
        : kill
          ? ('kill' as const)
          : ('stress' as const),
      head,
    };
    let updated: HerdState = {
      ...herd,
      predation: {
        ...retained,
        events: [...retained.events, event].slice(-MAX_PREDATION_EVENTS),
      },
    };
    if (kill) {
      const removal = removeHeadAndValue(updated, head, { status: 'dead' });
      updated = appendHerdMovement(removal.herd, {
        kind: 'death',
        head,
        yearIndex: clock.yearIndex,
        day: clock.day,
        note: `predation:${risk.predatorId}`,
      });
      if (removal.valueRemovedCents > 0) {
        next = {
          ...next,
          ledger: postLedgerEntry(
            next.ledger,
            clock,
            `Predation loss: ${herd.id}`,
            livestockWriteOffEntries(removal.valueRemovedCents),
          ),
        };
      }
      // A walk stamp on an empty guard is invalid: clearing it here makes the
      // next night's risk rise immediately instead of lingering for 30 days.
      if (updated.head === 0 && updated.predation !== undefined) {
        updated = {
          ...updated,
          predation: withoutGuardianWalkStamp(updated.predation),
        };
      }
    }
    if (injury) {
      updated = {
        ...updated,
        healthPct: Math.max(0, (herd.healthPct ?? 100) - 5),
      };
    }
    next = {
      ...next,
      livestock: next.livestock.map((item) =>
        item.id === herd.id ? updated : item,
      ),
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(`NOTICE-PREDATION-${event.id}`, next.notices),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'PREDATION_EVENT',
          message: `${PREDATOR_PROFILES[risk.predatorId].label} ${event.kind} on ${herd.id}`,
        },
      ],
    };
  }
  // Dead-stock disposal gate (dead-stock part only): carcasses past their
  // deadStockDeadlineHours window are refused one idempotent notice per herd
  // per day. The waste-system inspection prices the disposal duty; this gate
  // only surfaces the deadline breach with its enabling tool.
  for (const herd of next.livestock) {
    const gate = deadStockDisposalGate(herd, next.clock);
    if (!gate.overdue) continue;
    const stamp = deadStockOverdueNoticeId(
      herd.id,
      next.clock.yearIndex,
      next.clock.day,
    );
    if (
      next.notices.some(
        (notice) =>
          notice.code === 'DEAD_STOCK_OVERDUE' &&
          notice.message.includes(stamp),
      )
    ) {
      continue;
    }
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-DEAD-STOCK-${herd.id}-${next.clock.day}`,
            next.notices,
          ),
          day: next.clock.day,
          yearIndex: next.clock.yearIndex,
          phase: next.clock.phase,
          code: 'DEAD_STOCK_OVERDUE',
          message: `${stamp}: ${gate.overdueHead} undisposed carcass(es) on ${herd.id} exceed the ${gate.deadlineHours}h dead-stock disposal deadline (oldest ${gate.oldestAgeHours}h); call husbandry_task task=dispose`,
          enablingTool: 'husbandry_task',
        },
      ],
    };
  }
  return next;
}

/** Additional disease-introduction multiplier from poor hygiene and carcasses. */
export function predationIntroductionMultiplier(herd: HerdState): number {
  const uncollected = uncollectedCarcassCount(herd);
  const current = herd.predation;
  // Carcasses are a herd-level disposal problem, so their introduction
  // pressure applies even when the herd never opted into the predation seam;
  // the hygiene and disposal-method terms stay seam-gated.
  if (current === undefined) {
    return Math.round((1 + uncollected * 0.05) * 1000) / 1000;
  }
  const bedding = current.beddingConditionPct ?? 90;
  const pests = current.pestCount ?? 0;
  const method = current.disposalMethod;
  const carcass =
    method === undefined ? 1 : DISPOSAL_METHODS[method].diseaseFactor;
  // Baseline barn (bedding 90, pests 4) stays at 1.0; a clean barn (bedding
  // 95, zero pests) drops to ~0.85x while an untended barn (bedding 40, pests
  // 8) rises to ~1.45x before disposal choice.
  const beddingTerm =
    bedding > 90
      ? -Math.min(15, bedding - 90) / 150
      : Math.max(0, 90 - bedding) / 150;
  return (
    Math.round(
      (1 +
        (pests - BASE_PEST_COUNT) * 0.03 +
        beddingTerm +
        uncollected * 0.05) *
        carcass *
        1000,
    ) / 1000
  );
}

/**
 * Rolling predation loss window in cents over the last `days` nights, priced
 * from the herd's recorded kill events so loss attribution survives the event
 * cap without a second ledger pass.
 */
export function predationLossWindowCents(
  herd: HerdState,
  clock: SimClock,
  days: number,
): number {
  const events = herd.predation?.events ?? [];
  if (events.length === 0 || herd.head <= 0) return 0;
  const valuePerHead = Math.max(
    0,
    Math.round((herd.valueCents ?? 0) / Math.max(1, herd.head)),
  );
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  const lost = events.reduce((total, event) => {
    if (event.kind !== 'kill') return total;
    const age = nowOrdinal - (event.yearIndex * 365 + event.day);
    return age >= 0 && age < days ? total + event.head : total;
  }, 0);
  return Math.round(lost * valuePerHead);
}

/** Outstanding predation and hygiene work for the agent. */
export function predationAlerts(
  state: FarmState,
  seed?: string,
): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires?: string;
  /**
   * Remaining dead-stock disposal deadline hours for undisposed carcasses.
   * Purpose: surfaces the `deadStockDisposalGate` countdown in the alerts
   * payload so the agent sees urgency before the Night overdue gate fires.
   * Owner: predation (dead-stock part); Sync: derived from the same gate and
   * enabling `manage_predation action=dispose` disposal path.
   */
  readonly deadlineHoursRemaining?: number;
  /** Enabling disposal tool that clears the dead-stock countdown. */
  readonly enablingTool?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    requires?: string;
    deadlineHoursRemaining?: number;
    enablingTool?: string;
  }[] = [];
  const resolvedSeed = seed ?? state.configId;
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  for (const herd of state.livestock) {
    const current = herd.predation;
    const risk = predationRisk(resolvedSeed, herd, state.clock, state);
    const riskPct = Math.round(risk.probability * 1000) / 10;
    const band = predationRiskBand(riskPct);
    if (band !== 'low') {
      const profile = PREDATOR_PROFILES[risk.predatorId];
      alerts.push({
        id: `predation:seasonal-risk:${herd.id}`,
        kind: 'event',
        message: `${herd.id} ${profile.label} nightly risk ${riskPct}% (${band}) peaking day ${profile.peakDay}; ${current === undefined ? 'register the herd to install controls' : 'review controls and housing'}`,
        severity: band,
        requires:
          current === undefined
            ? 'manage_predation action=register'
            : 'manage_predation action=risk',
        enablingTool:
          current === undefined
            ? 'manage_predation action=register'
            : 'manage_predation action=risk',
      });
    }
    // Dead stock on the ground is a herd-level problem: an unregistered herd
    // still gets the carcass countdown so the disposal duty is discoverable
    // before `manage_predation action=register`.
    const uncollected = uncollectedCarcassCount(herd);
    if (uncollected > 0) {
      const gate = deadStockDisposalGate(herd, state.clock);
      const remaining = Math.max(
        0,
        Math.round((gate.deadlineHours - gate.oldestAgeHours) * 10) / 10,
      );
      alerts.push({
        id: `predation:dead-stock:${herd.id}`,
        kind: 'event',
        message: `${uncollected} undisposed carcass(es) on ${herd.id}; ${remaining}h remaining of ${gate.deadlineHours}h dead-stock deadline`,
        severity: gate.overdue ? 'high' : 'medium',
        requires: 'husbandry_task action:dispose',
        deadlineHoursRemaining: remaining,
        enablingTool: 'husbandry_task',
      });
    }
    if (current === undefined) continue;
    if (
      current.beddingConditionPct !== undefined &&
      current.beddingConditionPct < 60
    ) {
      alerts.push({
        id: `predation:bedding:${herd.id}`,
        kind: 'event',
        message: `Bedding condition low on ${herd.id}`,
        severity: 'medium',
        requires: 'manage_predation action=hygiene',
      });
    }
    if ((current.pestCount ?? 0) >= 5) {
      alerts.push({
        id: `predation:pests:${herd.id}`,
        kind: 'event',
        message: `Pest count high on ${herd.id}`,
        severity: 'medium',
        requires: 'manage_predation action=hygiene',
      });
    }
    if (current.lastHygieneDay !== undefined) {
      const overdue = state.clock.day - current.lastHygieneDay - 14;
      if (overdue > 0) {
        alerts.push({
          id: `predation:hygiene-overdue:${herd.id}`,
          kind: 'event',
          message: `Barn hygiene ${overdue} days overdue on ${herd.id}`,
          severity: 'medium',
          requires: 'manage_predation action=hygiene',
        });
      }
    }
    const recentEvents = current.events.filter((event) => {
      const age = nowOrdinal - (event.yearIndex * 365 + event.day);
      return age >= 0 && age < PREDATION_EVENT_ALERT_DAYS;
    });
    for (const event of recentEvents.slice(-3)) {
      if (event.kind === 'kill') {
        alerts.push({
          id: `predation:kill:${event.id}`,
          kind: 'event',
          message: `Livestock killed by ${event.predatorId} on ${herd.id}`,
          severity: 'high',
          requires: 'manage_predation action=install controlId=electric_fence',
        });
      }
      if (event.kind === 'injury') {
        alerts.push({
          id: `predation:injury:${event.id}`,
          kind: 'event',
          message: `Livestock injured by ${event.predatorId} on ${herd.id}`,
          severity: 'medium',
          requires: 'manage_livestock action=treat',
        });
      }
    }
  }
  return alerts;
}
