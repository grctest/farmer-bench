/**
 * Livestock predation, dead-stock disposal choice and barn hygiene.
 *
 * The seam is per-herd and optional. Herds without `predation` keep the
 * existing fox-raid and hygiene behavior exactly as before.
 */
// @lat: [[livestock-systems#Predation and barn hygiene]]
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli, rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  pairedDisposalClear,
  recordCareTask,
  recordDisposalCareTask,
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
  guardianWalkReduction,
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
 * Published controls with cost, efficacy and legal constraints.
 * Purpose: the priced, installable non-animal protection menu read by the
 * risk product and the predation tool. A guardian dog is NOT on this menu: it
 * is a one-time capital animal bought via `buy_livestock` (catalog price) and
 * linked through `assign_guardian`, so there is no second installation charge
 * and no paid no-op control. Owner: predation domain; Sync: ids here are the
 * valid `controlId` values; efficacy feeds `controlEfficacy`.
 */
export const PREDATOR_CONTROLS = {
  electric_fence: {
    label: 'Electric fence',
    costCents: 35_000,
    efficacy: 0.65,
    needsPermit: false,
  },
  night_penning: {
    label: 'Night penning',
    costCents: 8_000,
    efficacy: 0.45,
    needsPermit: false,
  },
  lighting: {
    label: 'Night lighting',
    costCents: 18_000,
    efficacy: 0.25,
    needsPermit: false,
  },
  trap: {
    label: 'Trapping',
    costCents: 10_000,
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

/** Paid labour and materials for one barn hygiene round. */
export const BARN_HYGIENE_COST_CENTS = 1_200;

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
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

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
  const deathOrdinals = (herd.movements ?? [])
    .filter((movement) => movement.kind === 'death')
    .map((movement) => movement.yearIndex * 365 + movement.day);
  const disposeOrdinals = (herd.care?.recentTasks ?? [])
    .filter((task) => task.task === 'dispose')
    .map((task) => task.yearIndex * 365 + task.day);
  return pairedDisposalClear(deathOrdinals, disposeOrdinals).remainingDeaths
    .length;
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
 * Combines the live, worked guardian dogs referenced by a protected herd.
 * Purpose: the cross-herd seam the Night risk product consumes, so a dog's
 * deterrence lands on the guarded enterprise instead of its own herd.
 * Owner: predation domain; Sync: only guardian_dog herds with head, health and
 * a fresh walk contribute; the combined reduction stays in [0, 0.55..] via
 * the same noise-style product used for controls.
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
 * Links a live, worked guardian dog to a protected herd.
 * Purpose: the only writer of `guardianHerdIds`, validating the dog is really
 * a guardian animal that is still alive, fit and freshly walked before its
 * deterrence can change another herd's risk. Owner: predation domain; Sync:
 * references are bounded by `MAX_GUARDIAN_HERDS` and de-duplicated; a stale or
 * dead dog is rejected without any state or ledger mutation.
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
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (dog.speciesId !== 'guardian_dog' && dog.speciesId !== 'dog') {
    return { ok: false, state, code: 'NOT_A_GUARDIAN_DOG' };
  }
  if (dog.head <= 0) {
    return { ok: false, state, code: 'GUARDIAN_NOT_LIVE' };
  }
  if ((dog.healthPct ?? 100) < 70) {
    return { ok: false, state, code: 'GUARDIAN_UNHEALTHY' };
  }
  if (guardianWalkReduction(dog, clock) <= 0) {
    return { ok: false, state, code: 'GUARDIAN_WALK_STALE' };
  }
  const current = herd.predation.guardianHerdIds ?? [];
  if (current.includes(guardianHerdId)) {
    return { ok: true, state, data: { id: guardianHerdId, costCents: 0 } };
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
    const phase = rngPhaseCoordinate(
      clock.yearIndex,
      clock.phase,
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
  return {
    predatorId: chosen,
    probability: Math.min(
      0.2,
      risk * (1 - reduction) * carcasses * attractant * hygiene,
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
 * Measures installed protection instead of restating the formula.
 *
 * Purpose: the player sees the before/after band effect of controls and
 * guardian dogs, while the numbers remain the engine's own `predationRisk`
 * outputs. Both reads keep the herd's carcass attractant and barn hygiene, so
 * only protection is isolated. Owner: predation domain; Sync: never settles,
 * never changes the risk used by the Night draw.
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

/**
 * Builds the recovery path from the herd's own persisted state.
 *
 * Purpose: a kill or injury leaves a next-action list instead of a dead end.
 * Restocking is always the paid purchase tool, so the path cannot mint
 * animals. Owner: predation domain; Sync: every `enablingTool` is a registered
 * tool, and `freeRestock` stays the literal false.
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
  readonly predatorId: PredatorId;
  readonly nightlyRiskPct: number;
  readonly riskBand: PredationRiskBand;
  readonly peakDay: number;
  readonly daysToPeak: number;
  readonly controls: readonly {
    readonly controlId: string;
    readonly efficacyPct: number;
  }[];
  readonly guardianWalkEfficacyPct: number;
  readonly uncollectedCarcasses: number;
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
  return state.livestock
    .filter((herd) => herd.predation !== undefined)
    .map((herd) => {
      const risk = predationRisk(seed, herd, state.clock, state);
      const profile = PREDATOR_PROFILES[risk.predatorId];
      const nightlyRiskPct = Math.round(risk.probability * 1000) / 10;
      return {
        herdId: herd.id,
        predatorId: risk.predatorId,
        nightlyRiskPct,
        riskBand: predationRiskBand(nightlyRiskPct),
        peakDay: profile.peakDay,
        daysToPeak: profile.peakDay - state.clock.day,
        controls: (herd.predation?.controls ?? []).map((control) => ({
          controlId: control.controlId,
          efficacyPct: Math.round(controlEfficacy(control, state.clock) * 100),
        })),
        guardianWalkEfficacyPct: Math.round(
          assignedGuardianReduction(state, herd, state.clock) * 100,
        ),
        uncollectedCarcasses: uncollectedCarcassCount(herd),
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
  if (state.finance.cashCents < profile.costCents) {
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
    profile.costCents,
    `Predator control: ${controlId}`,
    'repairs',
  );
  return {
    ok: true,
    state: withPredation(paid, herdId, {
      ...current,
      controls: [...current.controls, record],
    }),
    data: { id: record.id, costCents: profile.costCents },
  };
}

/** Records the farm's dead-stock disposal method. */
export function chooseDisposalMethod(
  state: FarmState,
  herdId: string,
  method: 'render' | 'compost' | 'bury',
): PredationResult {
  const current = state.livestock.find((item) => item.id === herdId)?.predation;
  if (current === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (!['render', 'compost', 'bury'].includes(method)) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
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
  return {
    ok: true,
    state: withPredation(recorded, herdId, {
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
  const current = state.livestock.find((item) => item.id === herdId)?.predation;
  if (current === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  const costCents =
    BARN_HYGIENE_COST_CENTS +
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
 * Dead-stock disposal gate: absolute-ordinal age of the oldest undisposed
 * death against the severity-scaled deadStockDeadlineHours window. Purpose:
 * the Night pass refuses to let carcasses linger past the published 24–72 h
 * disposal deadline; the idempotent overdue notice names the manage_predation
 * disposal tool. Owner: predation (dead-stock part); Sync: severity and
 * deadline math stay in waste-system (`deadStockConditionSeverity`,
 * `deadStockDeadlineHours`); this file only reads herd state and posts the
 * gate readout. Projections never settle here.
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
  });
  const severity = Number.isFinite(rawSeverity) ? rawSeverity : 0.5;
  const deadlineHours = deadStockDeadlineHours(severity);
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  const deaths = (herd.movements ?? []).filter(
    (movement) => movement.kind === 'death',
  );
  const { remainingDeaths } = pairedDisposalClear(
    deaths.map(
      (movement) =>
        (movement.yearIndex ?? clock.yearIndex) * 365 + movement.day,
    ),
    (herd.care?.recentTasks ?? [])
      .filter((task) => task.task === 'dispose')
      .map((task) => task.yearIndex * 365 + task.day),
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
): FarmState {
  let next = state;
  for (const herd of state.livestock) {
    const current0 = herd.predation;
    if (current0 === undefined) {
      continue;
    }
    const clock = state.clock;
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
    const current = decayed;
    if (current.events.length >= MAX_PREDATION_EVENTS) {
      continue;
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
    const head = kill ? 1 : 0;
    const event = {
      id: `PRED-EVENT-${clock.yearIndex}-${clock.day}-${herd.id}-${current.events.length}`,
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
      predation: { ...current, events: [...current.events, event] },
    };
    if (kill) {
      updated = appendHerdMovement(updated, {
        kind: 'death',
        head,
        yearIndex: clock.yearIndex,
        day: clock.day,
        note: `predation:${risk.predatorId}`,
      });
      const remaining = Math.max(0, updated.head - head);
      updated = { ...updated, head: remaining };
      // A walk stamp on an empty guard is invalid: clearing it here makes the
      // next night's risk rise immediately instead of lingering for 30 days.
      if (remaining === 0 && updated.predation !== undefined) {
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
    if (herd.predation === undefined) continue;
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
          message: `${stamp}: ${gate.overdueHead} undisposed carcass(es) on ${herd.id} exceed the ${gate.deadlineHours}h dead-stock disposal deadline (oldest ${gate.oldestAgeHours}h); call manage_predation action=dispose`,
          enablingTool: 'manage_predation',
        },
      ],
    };
  }
  return next;
}

/** Additional disease-introduction multiplier from poor hygiene and carcasses. */
export function predationIntroductionMultiplier(herd: HerdState): number {
  const current = herd.predation;
  if (current === undefined) return 1;
  const bedding = current.beddingConditionPct ?? 90;
  const pests = current.pestCount ?? 0;
  const method = current.disposalMethod;
  const carcass =
    method === undefined ? 1 : DISPOSAL_METHODS[method].diseaseFactor;
  const uncollected = uncollectedCarcassCount(herd);
  return (
    Math.round(
      (1 +
        Math.max(0, 90 - bedding) / 300 +
        pests * 0.01 +
        uncollected * 0.02) *
        carcass *
        1000,
    ) / 1000
  );
}

/** Outstanding predation and hygiene work for the agent. */
export function predationAlerts(state: FarmState): readonly {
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
  for (const herd of state.livestock) {
    const current = herd.predation;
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
        requires: 'manage_predation action=dispose',
        deadlineHoursRemaining: remaining,
        enablingTool: 'manage_predation',
      });
    }
    for (const event of current.events.slice(-3)) {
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
