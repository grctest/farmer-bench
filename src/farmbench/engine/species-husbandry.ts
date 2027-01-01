/**
 * Species-specific husbandry chores.
 *
 * Poultry, small-ruminant and guardian-dog chores are optional per-herd
 * records. Each chore is paid, species-gated and changes real herd state
 * (health, litter condition or egg product units).
 */
import { match } from 'ts-pattern';
import { uniqueNoticeId } from '../core/ids.ts';
import { EGG_CENTS_PER_DOZEN } from './automation-effects.ts';
import {
  careTaskClaimedThisDay,
  careTaskHoursForPhase,
  footTrimHandledThisDay,
  herdIsNeglected,
  outstandingDisposalDeaths,
  penCleaningDueDays,
  recordCareTask,
} from './care.ts';
import type { SimClock } from './clock.ts';
import { consumeHerdIncidentTick } from './grazing.ts';
import { directChoreHoursForPhase } from './herd-work.ts';
import { eggPremiumHousingKindForHerd, herdHousingSeams } from './housing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { checkLivestockSaleAllowed } from './livestock-health.ts';
import {
  daysSinceShearFor,
  recordFootbath,
  SHEAR_RELIEF_DAYS,
} from './livestock-husbandry.ts';
import { removeHeadAndValue } from './livestock-value.ts';
import {
  applyMachineFireDamage,
  MACHINE_FIRE_LOSS_BY_SEVERITY,
} from './machinery.ts';
import {
  BROODINESS_MAX_SUPPRESSION,
  broodinessSuppressionFor,
  collectableEggUnits,
  floorEggDegradationFor,
  layerProductionFactor,
} from './poultry.ts';
import {
  capacityResourcesForState,
  phaseCapacity,
} from './scheduler/capacity.ts';
import { FLOOR_EGG_BOUNDS } from './state/foundation-seams.ts';
import type { SpeciesDetailState } from './state/herd-state.ts';
import type {
  FarmState,
  HerdPredationState,
  HerdState,
  NoticeState,
} from './state/types.ts';
import { postGuardianDogLiability } from './wellbeing-system.ts';

declare module './state/herd-state.ts' {
  interface HerdPredationState {
    readonly guardianWalkYearIndex?: number;
    readonly guardianWalkDay?: number;
  }
  interface HerdState {
    readonly floorEggNightYearIndex?: number;
    readonly floorEggNightDay?: number;
  }
}

/** Egg units credited per collected dozen. */
const EGG_UNITS_PER_DOZEN = 12;
/** Nightly litter condition loss on an unmanaged poultry floor. */
export const LITTER_DECAY_PER_NIGHT = 2;
/** Litter below this level penalizes flock health. */
export const LOW_LITTER_PCT = 40;
/** Health penalty applied when litter is below the low threshold. */
export const LOW_LITTER_HEALTH_PENALTY = 2;
/** Brooder temperatures outside this band penalize chick health. */
const BROODER_TEMP_MIN_C = 24;
const BROODER_TEMP_MAX_C = 35;
/** Health penalty applied when the brooder is out of band. */
const BROODER_HEALTH_PENALTY = 1;
/** Days since the youngest placed poultry batch, or the herd age fallback. */
function youngestBatchAgeDays(herd: HerdState, clockOrdinal: number): number {
  const stamps: number[] = [];
  for (const batch of herd.poultryCycle?.batches ?? []) {
    if (
      batch.placementYearIndex !== undefined &&
      batch.placementDay !== undefined &&
      batch.birdCount > 0
    ) {
      stamps.push(batch.placementYearIndex * 365 + batch.placementDay);
    }
  }
  if (stamps.length > 0) {
    return Math.max(0, clockOrdinal - Math.max(...stamps));
  }
  return herd.daysSinceBirth ?? 0;
}

/** Brooder setpoint curve. Kept in lockstep with `livestock-ration.ts#assessBrooder`,
 * which calls anything below `target - 3` cold; a chore that stamps a lower
 * temperature converts a healthy flock into a nightly cold-brooder loss. */
export function brooderTargetTempC(ageDays: number): number {
  return Math.max(BROODER_TEMP_MIN_C, 33 - Math.floor(ageDays / 7) * 3);
}
/** Days a guardian walk keeps full freshness; efficacy decays to zero after this. */
const GUARDIAN_WALK_FRESH_DAYS = 30;
/** Health floor for any deterrence; full efficacy is reached at +30 points. */
export const GUARDIAN_MIN_HEALTH_PCT = 40;
// @lat: [[livestock-systems#Livestock systems#Species-specific husbandry#Egg grading, cold chain and guardian-dog readiness]]
/** Egg storage stays safe at or below this holding temperature (C). */
export const EGG_SAFE_STORAGE_TEMP_C = 7;
/** Warm-stored egg age (days) that steps the settled grade down one notch. */
export const EGG_WARM_HAIRCUT_DAYS = 7;
/** Warm-stored egg age (days) that steps the settled grade to C. */
export const EGG_WARM_SPOIL_DAYS = 14;
/** Cold-stored egg age (days) that marks the lot stale (one notch down). */
export const EGG_STALE_DAYS = 21;
/** Nominal coop temperature used for floor-egg aging and egg holding; no live thermometer is persisted. */
export const FLOOR_EGG_COOP_TEMP_C = 20;
/** Water topped up by one paid yard-watering chore, in litres. */
export const GUARDIAN_YARD_WATER_L = 40;
/** Days a recorded yard watering keeps the siting water flag live. */
export const GUARDIAN_WATER_FRESH_DAYS = 2;

/** Grade rank for stored-egg decay; unknown labels never upgrade or decay. */
function eggStoredGradeRank(grade: unknown): number | null {
  if (grade === 'A' || grade === 'free-range A') return 0;
  if (grade === 'B') return 1;
  if (grade === 'C') return 2;
  return null;
}

/**
 * Settled shell grade for one egg collection, mirroring the `collect` seam:
 * shell quality below 80 prices as B, otherwise the housing range label wins.
 * Purpose: chore and collect lots carry the same settled basis so the sale
 * path can price `min(flock, lot)` without re-deriving from a gone flock.
 */
function eggChoreGrade(herd: HerdState, state: FarmState): string {
  const laying = (herd.poultryCycle?.batches ?? []).filter(
    (batch) => batch.phase === 'laying' && batch.birdCount > 0,
  );
  const birds = laying.reduce((total, batch) => total + batch.birdCount, 0);
  const shellPct =
    birds > 0
      ? laying.reduce(
          (total, batch) =>
            total + (batch.shellQualityPct ?? 96) * batch.birdCount,
          0,
        ) / birds
      : 96;
  if (shellPct < 80) return 'B';
  const kind = eggPremiumHousingKindForHerd(state, herd);
  return herdHousingSeams(kind).housing === 'range' ? 'free-range A' : 'A';
}

/** Absolute day used for chore interval comparisons. */
function choreOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Last recorded day ordinal for one chore, when a stamp exists. */
function lastChoreOrdinal(
  detail: SpeciesDetailState,
  choreId: string,
): number | undefined {
  const stamp = detail.choreStamps?.[choreId];
  if (stamp !== undefined) {
    return choreOrdinal(stamp.yearIndex, stamp.day);
  }
  if (choreId === 'check_brooder' && detail.lastBrooderCheckDay !== undefined) {
    return choreOrdinal(
      detail.lastBrooderCheckYearIndex ?? 0,
      detail.lastBrooderCheckDay,
    );
  }
  if (choreId === 'manage_litter' && detail.lastLitterDay !== undefined) {
    return choreOrdinal(detail.lastLitterYearIndex ?? 0, detail.lastLitterDay);
  }
  if (choreId === 'collect_eggs' && detail.lastEggCollectDay !== undefined) {
    return choreOrdinal(
      detail.lastEggCollectYearIndex ?? 0,
      detail.lastEggCollectDay,
    );
  }
  if (choreId === 'hoof_check' && detail.lastHoofCheckDay !== undefined) {
    return choreOrdinal(
      detail.lastHoofCheckYearIndex ?? 0,
      detail.lastHoofCheckDay,
    );
  }
  if (
    choreId === 'parasite_check' &&
    detail.lastParasiteCheckDay !== undefined
  ) {
    return choreOrdinal(
      detail.lastParasiteCheckYearIndex ?? 0,
      detail.lastParasiteCheckDay,
    );
  }
  if (
    choreId === 'walk_guardian_dogs' &&
    detail.lastGuardianWalkDay !== undefined
  ) {
    return choreOrdinal(
      detail.lastGuardianWalkYearIndex ?? 0,
      detail.lastGuardianWalkDay,
    );
  }
  if (
    choreId === 'mortality_pickup' &&
    detail.lastChoreId === 'mortality_pickup' &&
    detail.lastChoreDay !== undefined
  ) {
    return choreOrdinal(detail.lastChoreYearIndex ?? 0, detail.lastChoreDay);
  }
  return undefined;
}

// @lat: [[finance-night#Night finance internals#Night and work-order wiring]]
/** Published species chores with costs, intervals and health effects. */
export const SPECIES_CHORES = {
  check_brooder: {
    label: 'Check and adjust brooder temperature',
    species: 'poultry',
    costCents: 900,
    hours: 0.5,
    intervalDays: 7,
    healthDelta: 1,
  },
  manage_litter: {
    label: 'Turn and top up poultry litter',
    species: 'poultry',
    costCents: 1_400,
    hours: 1,
    intervalDays: 14,
    healthDelta: 2,
  },
  collect_eggs: {
    label: 'Collect and book a graded, origin-stamped egg lot',
    species: 'poultry',
    costCents: 700,
    hours: 0.5,
    intervalDays: 1,
    healthDelta: 0,
  },
  hoof_check: {
    label: 'Check and trim hooves',
    species: 'small_ruminant',
    costCents: 1_600,
    hours: 1,
    intervalDays: 60,
    healthDelta: 2,
  },
  parasite_check: {
    label: 'Score parasites and treat if needed',
    species: 'small_ruminant',
    costCents: 1_800,
    hours: 1,
    intervalDays: 45,
    healthDelta: 3,
  },
  walk_guardian_dogs: {
    label: 'Exercise and check guardian dogs',
    species: 'working_dog',
    costCents: 800,
    hours: 0.5,
    intervalDays: 7,
    healthDelta: 1,
  },
  repair_yard: {
    label: 'Repair and re-site the guardian yard (secured + sheltered)',
    species: 'working_dog',
    costCents: 12_000,
    hours: 2,
    intervalDays: 30,
    healthDelta: 0,
  },
  water_yard: {
    label: 'Water the guardian yard (tops reserve, refreshes siting water)',
    species: 'working_dog',
    costCents: 400,
    hours: 0.25,
    intervalDays: 1,
    healthDelta: 0,
  },
  mortality_pickup: {
    label: 'Collect and dispose of mortalities',
    species: 'any',
    costCents: 1_200,
    hours: 0.5,
    intervalDays: 7,
    healthDelta: 0,
  },
} as const;

/** One species-chore id. */
export type SpeciesChoreId = keyof typeof SPECIES_CHORES;

/**
 * Chores that already record a `care` task, which claims their crew hours
 * through the shared care-task ledger rather than a second direct-chore row.
 */
export const SPECIES_CHORE_CARE_TASKS: Readonly<
  Partial<Record<SpeciesChoreId, string>>
> = {
  manage_litter: 'bedding',
  hoof_check: 'foot_trim',
  parasite_check: 'deworm',
  water_yard: 'water',
  mortality_pickup: 'dispose',
};

/** True when a string names a published species chore. */
export function isSpeciesChoreId(value: string): value is SpeciesChoreId {
  return Object.hasOwn(SPECIES_CHORES, value);
}

/** Result of a species-chore action. */
export type SpeciesChoreResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly herdId: string;
        readonly costCents: number;
        readonly eggLotId?: string;
        readonly floorEggContaminationPct?: number;
        readonly deterrencePct?: number;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Record<string, unknown>;
    };

/** Animal species ids that map to each supported detail kind. */
function detailKindFor(speciesId: string): SpeciesDetailState['kind'] | null {
  if (speciesId === 'layer' || speciesId === 'broiler') return 'poultry';
  if (speciesId === 'sheep' || speciesId === 'doe' || speciesId === 'goat') {
    return 'small_ruminant';
  }
  if (speciesId === 'guardian_dog' || speciesId === 'dog') return 'working_dog';
  return null;
}

// @lat: [[livestock-systems#Livestock systems#Species-specific husbandry]]
/** Performs one species-specific, paid husbandry chore. */
export function performSpeciesChore(
  state: FarmState,
  herdId: string,
  choreId: SpeciesChoreId,
  clock: SimClock,
): SpeciesChoreResult {
  const profile = SPECIES_CHORES[choreId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_TASK' };
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const kind = detailKindFor(herd.speciesId);
  if (kind === null && choreId !== 'mortality_pickup') {
    return { ok: false, code: 'WRONG_SPECIES' };
  }
  if (choreId !== 'mortality_pickup' && kind !== profile.species) {
    return { ok: false, code: 'WRONG_SPECIES' };
  }
  const detail: SpeciesDetailState | undefined =
    herd.speciesDetail ?? (kind === null ? undefined : { kind });
  // Shared hoof-care guard: a same-day routine trim, species check, mustered
  // trim or husbandry_task foot_trim already covered the duty.
  if (choreId === 'hoof_check' && footTrimHandledThisDay(herd, clock)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  // Zero-head herds cannot be walked, brooded, littered, hoof-checked or
  // parasite-checked; only the yard chores and mortality pickup remain valid.
  if (
    herd.head <= 0 &&
    choreId !== 'water_yard' &&
    choreId !== 'repair_yard' &&
    choreId !== 'walk_guardian_dogs' &&
    choreId !== 'mortality_pickup'
  ) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: { herdId, choreId, reason: 'no live animals in herd' },
    };
  }
  // One claim per chore per phase tick: a second call in the same tick must
  // not pay twice or stack the health benefit. Mirrors the collect_eggs guard.
  const stamp = detail?.choreStamps?.[choreId];
  if (
    (stamp !== undefined &&
      stamp.yearIndex === clock.yearIndex &&
      stamp.day === clock.day &&
      stamp.phase === clock.phase) ||
    (detail?.lastChoreId === choreId &&
      detail.lastChoreYearIndex === clock.yearIndex &&
      detail.lastChoreDay === clock.day &&
      detail.lastChorePhase === clock.phase)
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (choreId === 'mortality_pickup') {
    const pendingDeaths = outstandingDisposalDeaths(herd);
    const hasDeadIndividuals = (herd.individuals ?? []).some(
      (animal) => animal.status === 'dead' || animal.healthStatus === 'dead',
    );
    if (pendingDeaths.length === 0 && !hasDeadIndividuals) {
      return {
        ok: false,
        code: 'PRECONDITION_FAILED',
        data: {
          herdId,
          choreId,
          reason: 'no undisposed mortalities',
        },
      };
    }
    if (
      (detail !== undefined &&
        detail.lastChoreId === 'mortality_pickup' &&
        detail.lastChoreYearIndex === clock.yearIndex &&
        detail.lastChoreDay === clock.day) ||
      careTaskClaimedThisDay(herd, 'dispose', clock)
    ) {
      return {
        ok: false,
        code: 'PRECONDITION_FAILED',
        data: {
          herdId,
          choreId,
          reason: 'mortality pickup already recorded today',
        },
      };
    }
  }
  // Published run intervals are enforced at execution, not just advertised.
  // A second call before `intervalDays` has elapsed is refused with the due
  // day; mortality pickup is demand-driven and exempt.
  if (choreId !== 'mortality_pickup' && detail !== undefined) {
    const last = lastChoreOrdinal(detail, choreId);
    const nowOrdinal = choreOrdinal(clock.yearIndex, clock.day);
    if (last !== undefined && nowOrdinal - last < profile.intervalDays) {
      return {
        ok: false,
        code: 'PRECONDITION_FAILED',
        data: {
          herdId,
          choreId,
          reason: 'chore interval has not elapsed',
          dueDay: last + profile.intervalDays,
          daysRemaining: profile.intervalDays - (nowOrdinal - last),
        },
      };
    }
  }
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // Species chores bind real crew capacity just like `husbandry_task`: the
  // phase's crew hours must cover this chore on top of any care tasks or
  // earlier direct chores already claimed in the same phase.
  const phaseCrewHours = phaseCapacity(
    clock,
    capacityResourcesForState(state),
  ).crewHours;
  const claimedCrewHours =
    careTaskHoursForPhase(state, clock) +
    directChoreHoursForPhase(state, clock);
  if (claimedCrewHours + profile.hours > phaseCrewHours) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId,
        choreId,
        reason: 'no qualified crew hours remain in this phase',
        requiredHours: profile.hours,
        availableHours: Math.max(0, phaseCrewHours - claimedCrewHours),
        enablingTool: 'assign_task',
      },
    };
  }
  const patch: {
    -readonly [K in keyof SpeciesDetailState]?: SpeciesDetailState[K];
  } = kind === null ? {} : { kind };
  let careState = state;
  let inventory = state.inventory;
  let eggLotId: string | undefined;
  let eggLotValueCents = 0;
  let floorContaminationPct = 0;
  // Top-level fields the live discipline path reads; speciesDetail alone is
  // advisory and would leave the advertised penalty untouched.
  let tickPatch: Partial<HerdState> = {};
  // Dead individual rows retired by the mortality pickup, mirroring the paid
  // `husbandry_task action=dispose` outlet so the deadstock sale gate clears.
  let individualsAfter: HerdState['individuals'];
  // Draw-through unit state: the chore consumes the same persisted bucket the
  // `collect` seam draws from, so accrued units cannot be minted twice.
  let unitsAfter = herd.productUnits ?? 0;
  let byProductAfter = herd.productUnitsByProductId;
  const earlyResult = match<SpeciesChoreId, SpeciesChoreResult | undefined>(
    choreId,
  )
    .with('check_brooder', () => {
      // Charging the brooder target from the youngest placed batch keeps a
      // mature flock from stamping a 24 C target for day-old chicks.
      const brooderAgeDays = youngestBatchAgeDays(
        herd,
        choreOrdinal(clock.yearIndex, clock.day),
      );
      const brooderTempC = brooderTargetTempC(brooderAgeDays);
      patch.brooderTempC = brooderTempC;
      tickPatch = { brooderTempC };
      patch.lastBrooderCheckYearIndex = clock.yearIndex;
      patch.lastBrooderCheckDay = clock.day;
    })
    .with('manage_litter', () => {
      patch.litterConditionPct = Math.min(
        100,
        (detail?.litterConditionPct ?? 60) + 20,
      );
      patch.lastLitterYearIndex = clock.yearIndex;
      patch.lastLitterDay = clock.day;
      careState = recordCareTask(careState, herdId, 'bedding', clock);
    })
    .with('collect_eggs', (): SpeciesChoreResult | undefined => {
      if (
        detail?.lastEggCollectYearIndex === clock.yearIndex &&
        detail?.lastEggCollectDay === clock.day
      ) {
        return { ok: false, code: 'PRECONDITION_FAILED' };
      }
      // An unregistered layer flock accrues eggs through the legacy head-count
      // fallback, so the chore must see that laying head instead of dead-ending
      // on a missing registered batch.
      const laying =
        herd.speciesId === 'layer' && herd.poultryCycle === undefined
          ? { layingHead: Math.max(0, Math.floor(herd.head)), multiplier: 1 }
          : layerProductionFactor(herd, clock);
      if (herd.speciesId !== 'layer' || laying.layingHead <= 0) {
        return {
          ok: false,
          code: 'PRECONDITION_FAILED',
          data: { reason: 'no active laying batch' },
        };
      }
      const eligibility = checkLivestockSaleAllowed(
        herd.id,
        herd.treatments ?? [],
        clock.ticks,
      );
      if (!eligibility.allowed) {
        return {
          ok: false,
          code: 'WITHDRAWAL_BLOCKED',
          data: {
            withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
          },
        };
      }
      const available = Math.max(0, Math.floor(herd.productUnits ?? 0));
      const explicitBucket = herd.productUnitsByProductId?.['eggs'];
      const bucketBefore =
        explicitBucket === undefined
          ? available
          : Math.max(0, Math.floor(explicitBucket));
      // A single-product layer pool adopts the shared total; an explicit bucket
      // caps the draw at the smaller of the bucket and the total.
      const stockUnits = collectableFloorEggUnits(
        herd,
        explicitBucket === undefined
          ? available
          : Math.min(bucketBefore, available),
      );
      const dozens = Math.min(
        Math.floor(stockUnits / EGG_UNITS_PER_DOZEN),
        Math.floor((laying.layingHead * 0.08 * 100) / 100),
      );
      if (dozens <= 0) {
        return {
          ok: false,
          code: 'INSUFFICIENT_PRODUCTION',
          data: { reason: 'no accrued egg units to collect' },
        };
      }
      const settledGrade = eggChoreGrade(herd, state);
      floorContaminationPct = floorEggPct(herd.floorEggContaminationPct ?? 0);
      tickPatch = { ...CLEARED_FLOOR_EGG_STATE };
      const drawUnits = dozens * EGG_UNITS_PER_DOZEN;
      eggLotValueCents = dozens * EGG_CENTS_PER_DOZEN;
      unitsAfter = Math.max(0, available - drawUnits);
      byProductAfter =
        herd.productUnitsByProductId === undefined
          ? undefined
          : {
              ...herd.productUnitsByProductId,
              eggs: Math.max(0, bucketBefore - drawUnits),
            };
      patch.eggsCollectedDozens = (detail?.eggsCollectedDozens ?? 0) + dozens;
      patch.lastEggCollectYearIndex = clock.yearIndex;
      patch.lastEggCollectDay = clock.day;
      eggLotId = `EGG-CHORE-${herdId}-${clock.yearIndex}-${clock.day}`;
      if (!state.inventory.some((lot) => lot.id === eggLotId)) {
        const contaminationShare = floorContaminationPct / 100;
        inventory = [
          ...state.inventory,
          {
            id: eggLotId,
            productId: 'eggs',
            quantity: drawUnits,
            unit: 'egg',
            valueCents: eggLotValueCents,
            grade: settledGrade,
            ...(floorContaminationPct > 0
              ? {
                  grade: 'contaminated',
                  quarantined: true,
                  hazardAssay: 'contaminated' as const,
                  eggContaminationPct: contaminationShare,
                }
              : {}),
            origin: {
              herdId,
              day: clock.day,
              yearIndex: clock.yearIndex,
            },
            storageQuality: {
              storedYearIndex: clock.yearIndex,
              storedDay: clock.day,
              holdingTempC: FLOOR_EGG_COOP_TEMP_C,
              ...(floorContaminationPct > 0
                ? { eggContaminationPct: contaminationShare }
                : {}),
            },
          },
        ];
      }
      return undefined;
    })
    .with('hoof_check', () => {
      patch.lastHoofCheckYearIndex = clock.yearIndex;
      patch.lastHoofCheckDay = clock.day;
      // The small-ruminant hoof chore is the same foot-care work the wet
      // footbath clock reads: refresh the shared stamp so a fresh chore cycle
      // clears the wet-weather lameness penalty instead of accrueing it.
      tickPatch = {
        parasiteProgramme: recordFootbath(herd, clock).parasiteProgramme,
      };
      careState = recordCareTask(state, herdId, 'foot_trim', clock);
    })
    .with('parasite_check', () => {
      patch.lastParasiteCheckYearIndex = clock.yearIndex;
      patch.lastParasiteCheckDay = clock.day;
      // A completed parasite check is a FEC-style programme observation:
      // stamp the dated FEC so the "no FEC-driven drench plan" penalty clears.
      tickPatch = {
        parasiteProgramme: {
          ...(herd.parasiteProgramme ?? {}),
          lastFecYearIndex: clock.yearIndex,
          lastFecDay: clock.day,
        },
      };
      careState = recordCareTask(state, herdId, 'deworm', clock);
    })
    .with('walk_guardian_dogs', (): SpeciesChoreResult | undefined => {
      // A dead guard cannot be walked; stamping an empty herd would create the
      // invalid state the predation invariant rejects.
      if (herd.head <= 0) {
        return {
          ok: false,
          code: 'PRECONDITION_FAILED',
          data: { reason: 'no live guard to walk' },
        };
      }
      patch.lastGuardianWalkYearIndex = clock.yearIndex;
      patch.lastGuardianWalkDay = clock.day;
      if (herd.predation !== undefined) {
        careState = {
          ...careState,
          livestock: careState.livestock.map((candidate) =>
            candidate.id === herdId && candidate.predation !== undefined
              ? {
                  ...candidate,
                  predation: {
                    ...candidate.predation,
                    guardianWalkYearIndex: clock.yearIndex,
                    guardianWalkDay: clock.day,
                  },
                }
              : candidate,
          ),
        };
      }
      return undefined;
    })
    .with('repair_yard', (): SpeciesChoreResult | undefined => {
      // Paid yard recovery: only a housed/secure structure can be re-sited, and
      // the single writer below rewrites the whole siting record at once. Water
      // is preserved when already true, otherwise derived from a live reserve so
      // the chore cannot mint water.
      if (herd.housing !== 'confined' && herd.housingId === undefined) {
        return {
          ok: false,
          code: 'PRECONDITION_FAILED',
          data: {
            reason:
              'yard repair needs confined housing or an assigned structure',
          },
        };
      }
      tickPatch = {
        yardSiting: {
          secured: true,
          sheltered: true,
          water: herd.yardSiting?.water ?? (herd.waterReserveL ?? 0) > 0,
        },
      };
      return undefined;
    })
    .with('water_yard', () => {
      // Paid yard watering: tops the reserve, refreshes the water-care stamp and
      // rewrites the siting water flag through the same single writer. The
      // live-reserve derivation in `guardianWalkReduction` reads this back.
      tickPatch = {
        waterReserveL: (herd.waterReserveL ?? 0) + GUARDIAN_YARD_WATER_L,
        yardSiting: {
          secured: herd.yardSiting?.secured ?? herd.housing === 'confined',
          sheltered: herd.yardSiting?.sheltered ?? herd.housingId !== undefined,
          water: true,
        },
      };
      careState = recordCareTask(careState, herdId, 'water', clock);
    })
    .with('mortality_pickup', () => {
      // A paid mortality pickup is a real disposal: record the `dispose` care
      // duty so the disposal clock stops compounding and the death movement is
      // stamped cleared, then retire dead individual rows so the deadstock sale
      // gate clears exactly as `husbandry_task action=dispose` does.
      careState = recordCareTask(careState, herdId, 'dispose', clock);
      if (herd.individuals !== undefined) {
        const living = herd.individuals.filter(
          (animal) =>
            animal.status !== 'dead' && animal.healthStatus !== 'dead',
        );
        if (living.length !== herd.individuals.length) {
          individualsAfter = living;
        }
      }
    })
    .exhaustive();
  if (earlyResult !== undefined) return earlyResult;
  const careHerd = careState.livestock[index] ?? herd;
  const livestock = [...careState.livestock];
  const existingStamps =
    (careHerd.speciesDetail ?? detail)?.choreStamps ??
    detail?.choreStamps ??
    {};
  livestock[index] = {
    ...careHerd,
    ...tickPatch,
    ...(detail === undefined
      ? {}
      : {
          speciesDetail: {
            ...detail,
            ...patch,
            choreStamps: {
              ...existingStamps,
              [choreId]: {
                yearIndex: clock.yearIndex,
                day: clock.day,
                phase: clock.phase,
              },
            },
            lastChoreId: choreId,
            lastChoreYearIndex: clock.yearIndex,
            lastChoreDay: clock.day,
            lastChorePhase: clock.phase,
          },
        }),
    productUnits: unitsAfter,
    ...(byProductAfter === undefined
      ? {}
      : { productUnitsByProductId: byProductAfter }),
    ...(individualsAfter === undefined
      ? {}
      : { individuals: individualsAfter }),
    // Species-chore profile delta replaces any care-task delta; hoof_check
    // therefore grants its published +2 (not CARE_TASK_SPECS.foot_trim +1).
    healthPct: Math.min(100, (herd.healthPct ?? 100) + profile.healthDelta),
  };
  let ledger = postLedgerEntry(
    careState.ledger,
    clock,
    `Species chore: ${profile.label} on ${herdId}`,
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
  if (eggLotValueCents > 0) {
    ledger = postLedgerEntry(ledger, clock, `Egg collection: ${herdId}`, [
      {
        accountId: 'inventory',
        direction: 'debit',
        amountCents: eggLotValueCents,
      },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: eggLotValueCents,
      },
    ]);
  }
  const updatedHerd = livestock[index] ?? herd;
  return {
    ok: true,
    state: {
      ...careState,
      livestock,
      inventory,
      ledger,
      finance: {
        ...careState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      herdId,
      costCents: profile.costCents,
      ...(choreId === 'walk_guardian_dogs'
        ? { deterrencePct: guardianWalkReduction(updatedHerd, clock) }
        : {}),
      ...(eggLotId === undefined
        ? {}
        : {
            eggLotId,
            ...(floorContaminationPct > 0
              ? { floorEggContaminationPct: floorContaminationPct }
              : {}),
          }),
    },
  };
}

/**
 * Freshness-backed guardian-walk efficacy for one dog herd, so a dead, ill,
 * stale-walked or badly sited dog cannot keep a deterrence it no longer earns. The
 * 0.55 ceiling and 30-day window must match the guardian profile.
 */
export function guardianWalkReduction(
  herd: HerdState,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  // The predation seam stamp is preferred, but a walked dog whose herd was never
  // opted into predation still persists its walk on the species detail; read that
  // fallback so paying for a walk never leaves the deterrence invisible (GD-04).
  const walkYear =
    herd.predation?.guardianWalkYearIndex ??
    herd.speciesDetail?.lastGuardianWalkYearIndex;
  const walkDay =
    herd.predation?.guardianWalkDay ?? herd.speciesDetail?.lastGuardianWalkDay;
  const day =
    walkYear === undefined || walkDay === undefined
      ? undefined
      : walkYear * 365 + walkDay;
  if (day === undefined) return 0;
  const ageDays = Math.max(0, clock.yearIndex * 365 + clock.day - day);
  const freshness = Math.max(0, 1 - ageDays / GUARDIAN_WALK_FRESH_DAYS);
  // Live, fit stock only: a killed dog (head 0) or one below 40% health has no
  // protective presence regardless of how recent its last walk was.
  const head = Math.max(0, herd.head);
  const healthFactor = Math.max(
    0,
    Math.min(1, ((herd.healthPct ?? 100) - GUARDIAN_MIN_HEALTH_PCT) / 30),
  );
  if (head === 0 || healthFactor === 0) return 0;
  // Persisted yard siting is authoritative for working animals: an unsecured, unshaded or waterless yard fails closed.
  // The water flag derives from live care (a purchase-time flag goes stale): deterrence needs a topped reserve plus a water-care stamp in the published window (or a paid yard-watering chore).
  // Legacy herds without siting keep their prior behavior.
  const siting = herd.yardSiting;
  if (siting !== undefined) {
    if (!siting.secured || !siting.sheltered) return 0;
    const now = clock.yearIndex * 365 + clock.day;
    const waterYear = herd.care?.lastWaterCheckYearIndex;
    const waterDay = herd.care?.lastWaterCheckDay;
    const waterAge =
      waterYear === undefined || waterDay === undefined
        ? undefined
        : Math.max(0, now - (waterYear * 365 + waterDay));
    const waterFresh =
      waterAge !== undefined &&
      waterAge <= GUARDIAN_WATER_FRESH_DAYS &&
      (herd.waterReserveL ?? 0) > 0;
    if (!siting.water || !waterFresh) return 0;
  }
  // Each live working dog carries the 0.55 per-head ceiling; a multi-dog team
  // combines multiplicatively (1 - (1 - p)^head) so buying a second to fourth
  // dog measurably raises deterrence instead of saturating at one head (GD-06).
  const perHead = 0.55 * freshness * healthFactor;
  const combined = 1 - (1 - perHead) ** head;
  return Math.round(Math.min(1, combined) * 1000) / 1000;
}

/**
 * Explains why a resident guardian dog currently contributes zero deterrence,
 * so `assign_guardian` can return a specific, actionable refusal instead of a
 * single misleading `GUARDIAN_WALK_STALE`. Returns null when deterrence is > 0.
 */
export type GuardianWalkRefusal =
  | 'GUARDIAN_NOT_LIVE'
  | 'GUARDIAN_UNHEALTHY'
  | 'GUARDIAN_YARD_UNSAFE'
  | 'GUARDIAN_WATER_STALE'
  | 'GUARDIAN_WALK_STALE';

export function guardianWalkRefusal(
  herd: HerdState,
  clock: { readonly yearIndex: number; readonly day: number },
): GuardianWalkRefusal | null {
  if (Math.max(0, herd.head) === 0) return 'GUARDIAN_NOT_LIVE';
  if ((herd.healthPct ?? 100) <= GUARDIAN_MIN_HEALTH_PCT) {
    return 'GUARDIAN_UNHEALTHY';
  }
  if (guardianWalkReduction(herd, clock) > 0) return null;
  const walkYear =
    herd.predation?.guardianWalkYearIndex ??
    herd.speciesDetail?.lastGuardianWalkYearIndex;
  const walkDay =
    herd.predation?.guardianWalkDay ?? herd.speciesDetail?.lastGuardianWalkDay;
  if (walkYear === undefined || walkDay === undefined) {
    return 'GUARDIAN_WALK_STALE';
  }
  const siting = herd.yardSiting;
  if (siting !== undefined) {
    if (!siting.secured || !siting.sheltered) return 'GUARDIAN_YARD_UNSAFE';
    const now = clock.yearIndex * 365 + clock.day;
    const waterYear = herd.care?.lastWaterCheckYearIndex;
    const waterDay = herd.care?.lastWaterCheckDay;
    const waterAge =
      waterYear === undefined || waterDay === undefined
        ? undefined
        : Math.max(0, now - (waterYear * 365 + waterDay));
    const waterFresh =
      waterAge !== undefined &&
      waterAge <= GUARDIAN_WATER_FRESH_DAYS &&
      (herd.waterReserveL ?? 0) > 0;
    if (!siting.water || !waterFresh) return 'GUARDIAN_WATER_STALE';
  }
  return 'GUARDIAN_WALK_STALE';
}

/** Recovery tool for each guardian-walk refusal code. */
export function guardianRefusalEnablingTool(code: string): string {
  switch (code) {
    case 'GUARDIAN_WATER_STALE':
      return 'perform_species_chore choreId=water_yard';
    case 'GUARDIAN_YARD_UNSAFE':
      return 'perform_species_chore choreId=repair_yard';
    default:
      return 'perform_species_chore choreId=walk_guardian_dogs';
  }
}

/**
 * Removes the guardian-walk stamp from a predation seam.
 * Purpose: a killed or dead dog must invalidate its walk immediately; used by
 * both the predation kill path and the daily mortality path.
 * Owner: species husbandry; Sync: omits the optional keys rather than setting
 * them to undefined so `exactOptionalPropertyTypes` states stay valid.
 */
export function withoutGuardianWalkStamp(
  predation: HerdPredationState,
): HerdPredationState {
  const {
    guardianWalkYearIndex: _year,
    guardianWalkDay: _day,
    ...rest
  } = predation;
  void _year;
  void _day;
  return rest;
}

/** Chores whose interval has elapsed for any eligible herd. */
/** One overdue-shear alert for a sheep herd, or null when current. */
export function sheepShearDueAlert(
  herd: HerdState,
  clock: SimClock,
): {
  readonly id: string;
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: 'shear_wool';
  readonly dueDay: number;
  readonly herdId: string;
} | null {
  if (herd.speciesId !== 'sheep' || herd.head <= 0) return null;
  if (herd.woolLastShearYearIndex === clock.yearIndex) return null;
  const now = choreOrdinal(clock.yearIndex, clock.day);
  const days = daysSinceShearFor(herd, now);
  const severity: 'low' | 'medium' | 'high' =
    days === null || days < SHEAR_RELIEF_DAYS
      ? 'low'
      : days < 365
        ? 'medium'
        : 'high';
  const dueDay =
    days === null ? now : now - Math.max(0, days - SHEAR_RELIEF_DAYS);
  return {
    id: `sheep:${herd.id}:shear_due`,
    message:
      days === null
        ? `${herd.id} has no recorded shear; call shear_wool to take the annual clip`
        : `${herd.id} overdue for shearing (${days}d since last clip; fleece grade steps down at ${SHEAR_RELIEF_DAYS}d/365d): call shear_wool`,
    severity,
    enablingTool: 'shear_wool',
    dueDay,
    herdId: herd.id,
  };
}

/** Overdue-shear alerts for every sheep herd with an unclipped year. */
export function sheepShearAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: 'shear_wool';
  readonly dueDay: number;
  readonly herdId: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: 'shear_wool';
    dueDay: number;
    herdId: string;
  }[] = [];
  for (const herd of state.livestock) {
    const alert = sheepShearDueAlert(herd, state.clock);
    if (alert !== null) alerts.push({ ...alert, kind: 'event' });
  }
  return alerts;
}

export function speciesChoreAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
  readonly dueDay?: number;
  readonly choreId?: string;
  readonly herdId?: string;
  readonly deterrencePct?: number;
}[] {
  const now = choreOrdinal(state.clock.yearIndex, state.clock.day);
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool?: string;
    dueDay?: number;
    choreId?: string;
    herdId?: string;
    deterrencePct?: number;
  }[] = [];
  for (const herd of state.livestock) {
    const penOverdue = penCleaningDueDays(herd, state.clock);
    if (penOverdue !== null) {
      alerts.push({
        id: `species:${herd.id}:pen_cleaning`,
        kind: 'event',
        message: `Pen cleaning ${penOverdue}d overdue on ${herd.id} (procedureId=pen_cleaning)`,
        severity: 'medium',
        enablingTool: 'manage_livestock action=pen_cleaning',
        dueDay: now - penOverdue,
      });
    }
    const detail = herd.speciesDetail;
    const kind = detail?.kind ?? detailKindFor(herd.speciesId);
    if (kind === null || kind === undefined) continue;
    const unregistered = detail === undefined;
    const unhealthy = (herd.healthPct ?? 100) < 70;
    if (herdIsNeglected(herd, state.clock)) {
      alerts.push({
        id: `species:${herd.id}:neglected`,
        kind: 'event',
        message: `${herd.id} is neglected: restore feed and water (manage_livestock action=feed)`,
        severity: 'medium',
        enablingTool: 'manage_livestock action=feed',
      });
    }
    // A working dog bought into a poor yard cannot deter predators, so surface
    // the unmet siting requirement with the tool that creates the seam.
    if (kind === 'working_dog') {
      const siting = herd.yardSiting;
      const missing: string[] = [];
      if (siting === undefined || !siting.secured) missing.push('secured yard');
      if (siting === undefined || !siting.sheltered)
        missing.push('shade/shelter');
      if (siting === undefined || !siting.water) missing.push('water');
      const assigned = state.livestock.some((other) =>
        (other.predation?.guardianHerdIds ?? []).includes(herd.id),
      );
      if (!assigned) missing.push('guardian assignment');
      if (missing.length > 0) {
        const needsYardWork = missing.some(
          (item) =>
            item === 'secured yard' ||
            item === 'shade/shelter' ||
            item === 'water',
        );
        alerts.push({
          id: `species:${herd.id}:yard_siting`,
          kind: 'event',
          message: `Guardian dog ${herd.id} cannot protect until ${missing.join(', ')}; use perform_species_chore choreId=repair_yard (confined housing) or choreId=water_yard, then manage_predation action=assign_guardian`,
          severity: 'medium',
          enablingTool: needsYardWork
            ? 'perform_species_chore choreId=repair_yard'
            : 'manage_predation action=assign_guardian',
          deterrencePct: guardianWalkReduction(herd, state.clock),
        });
      }
    }
    for (const [choreId, profile] of Object.entries(SPECIES_CHORES)) {
      if (choreId === 'mortality_pickup') {
        // Mortality pickup is only due when a carcass is actually waiting.
        if (outstandingDisposalDeaths(herd).length === 0) continue;
      } else if (profile.species !== kind) {
        continue;
      }
      const last =
        detail === undefined ? undefined : lastChoreOrdinal(detail, choreId);
      const dueDay = last === undefined ? now : last + profile.intervalDays;
      if (now < dueDay) continue;
      const daysSince = last === undefined ? profile.intervalDays : now - last;
      // An unregistered layer flock can now collect eggs through the legacy
      // accrual, so only a broiler (no laying hens) needs the poultry program.
      const needsPoultryCycle =
        choreId === 'collect_eggs' &&
        herd.poultryCycle === undefined &&
        herd.speciesId === 'broiler';
      const enablingTool = needsPoultryCycle
        ? 'manage_poultry action=register'
        : unregistered
          ? 'register_species_detail'
          : `perform_species_chore choreId=${choreId}`;
      const prerequisite = needsPoultryCycle
        ? '; register the poultry cycle with manage_poultry action=register'
        : unregistered
          ? '; use register_species_detail'
          : '';
      alerts.push({
        id: `species:${herd.id}:${choreId}`,
        kind: 'event',
        message: `${profile.label} due on ${herd.id} (${daysSince}d, ${profile.costCents}c, +${profile.healthDelta} health)${prerequisite}`,
        severity: unhealthy && profile.healthDelta > 0 ? 'medium' : 'low',
        enablingTool,
        choreId,
        herdId: herd.id,
        dueDay,
      });
      if (daysSince >= profile.intervalDays * 2) {
        alerts.push({
          id: `species:${herd.id}:${choreId}:missed`,
          kind: 'event',
          message: `${profile.label} (${choreId}) missed on ${herd.id}: ${daysSince}d since due day ${dueDay} (${needsPoultryCycle ? 'manage_poultry action=register' : `perform_species_chore choreId=${choreId}`})`,
          severity: 'medium',
          enablingTool: needsPoultryCycle
            ? 'manage_poultry action=register'
            : `perform_species_chore choreId=${choreId}`,
          choreId,
          herdId: herd.id,
          dueDay,
        });
      }
    }
  }
  return alerts;
}

/** Maximum due-chore rows published in a single species-chore projection. */
export const MAX_SPECIES_CHORE_PROJECTION = 8;

/** Bounded, structured due-chore projection for read-only observation rows. */
export function speciesChoreProjection(state: FarmState): readonly {
  readonly id: string;
  readonly choreId: string;
  readonly herdId?: string;
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
  readonly dueDay: number;
}[] {
  const severityRank: Readonly<Record<'low' | 'medium' | 'high', number>> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  return speciesChoreAlerts(state)
    .filter((alert) => alert.choreId !== undefined)
    .sort(
      (left, right) =>
        (left.dueDay ?? 0) - (right.dueDay ?? 0) ||
        severityRank[left.severity] - severityRank[right.severity] ||
        (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
    )
    .slice(0, MAX_SPECIES_CHORE_PROJECTION)
    .map((alert) => ({
      id: alert.id,
      choreId: alert.choreId ?? '',
      ...(alert.herdId === undefined ? {} : { herdId: alert.herdId }),
      message: alert.message,
      severity: alert.severity,
      requires: alert.choreId ?? '',
      enablingTool: alert.enablingTool ?? 'perform_species_chore',
      dueDay: alert.dueDay ?? state.clock.day,
    }));
}

/** True when the bounded projection dropped at least one due chore row. */
export function speciesChoreProjectionTruncated(state: FarmState): boolean {
  return (
    speciesChoreAlerts(state).filter((alert) => alert.choreId !== undefined)
      .length > MAX_SPECIES_CHORE_PROJECTION
  );
}

/** Initializes species detail for a compatible herd so chores become reachable. */
export function registerSpeciesDetail(
  state: FarmState,
  herdId: string,
):
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string } {
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const kind = detailKindFor(herd.speciesId);
  if (kind === null) return { ok: false, code: 'WRONG_SPECIES' };
  if (herd.speciesDetail !== undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, speciesDetail: { kind } };
  return { ok: true, state: { ...state, livestock } };
}

/** Clamps a persisted floor-egg percentage onto the published 0..max band. */
function floorEggPct(value: number): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.min(FLOOR_EGG_BOUNDS.maxPct, value))
    : 0;
}

/** Drawable egg units after the Night breakage deduction; never minted. */
export function collectableFloorEggUnits(
  herd: HerdState,
  stockUnits: number,
): number {
  const units = Math.max(0, Math.floor(stockUnits));
  const nightDeducted =
    herd.floorEggNightYearIndex !== undefined ||
    herd.floorEggNightDay !== undefined;
  return collectableEggUnits(
    units,
    nightDeducted ? 0 : floorEggPct(herd.floorEggBrokenPct ?? 0),
  );
}

/** True when a collected egg lot must carry a contamination refusal stamp. */
export function floorEggContaminated(herd: HerdState): boolean {
  return floorEggPct(herd.floorEggContaminationPct ?? 0) > 0;
}

/** Clamped floor-egg contamination share (0..1) for an egg-lot stamp. */
export function floorEggContaminationShare(herd: HerdState): number {
  return floorEggPct(herd.floorEggContaminationPct ?? 0) / 100;
}

/** Floor-egg accrual state written once a collected pool is drawn. */
export const CLEARED_FLOOR_EGG_STATE = {
  floorEggAgeDays: 0,
  floorEggBrokenPct: 0,
  floorEggContaminationPct: 0,
  broodyHead: 0,
} as const;

/** Ages one layer herd's uncollected eggs and returns the bounded state patch. */
function floorEggNightPatch(
  herd: HerdState,
  clock: SimClock,
  litterPct: number,
  notices: NoticeState[],
): Partial<HerdState> | undefined {
  if (herd.speciesId !== 'layer') return undefined;
  if (
    herd.floorEggNightYearIndex === clock.yearIndex &&
    herd.floorEggNightDay === clock.day
  ) {
    return undefined;
  }
  const accrued = Math.max(0, Math.floor(herd.productUnits ?? 0));
  if (accrued <= 0) return undefined;
  const ageDays = Math.min(
    FLOOR_EGG_BOUNDS.maxAgeDays,
    Math.max(0, Math.floor(herd.floorEggAgeDays ?? 0)) + 1,
  );
  const degradation = floorEggDegradationFor(
    ageDays,
    floorEggPct(litterPct),
    FLOOR_EGG_COOP_TEMP_C,
  );
  const brokenPct = floorEggPct(degradation.brokenPct);
  const contaminationPct = floorEggPct(degradation.contaminationPct);
  const collectable = collectableEggUnits(accrued, brokenPct);
  const lostUnits = accrued - collectable;
  const suppression = broodinessSuppressionFor(accrued, herd.head);
  const broodyShare = Math.max(
    0,
    Math.min(1, (1 - suppression) / BROODINESS_MAX_SUPPRESSION),
  );
  const broodyHead = Math.min(
    FLOOR_EGG_BOUNDS.maxBroodyHead,
    Math.max(0, Math.floor(Math.max(0, herd.head) * broodyShare)),
  );
  const patch: Partial<HerdState> = {
    floorEggAgeDays: ageDays,
    floorEggBrokenPct: brokenPct,
    floorEggContaminationPct: contaminationPct,
    floorEggNightYearIndex: clock.yearIndex,
    floorEggNightDay: clock.day,
    broodyHead,
  };
  if (lostUnits > 0 || contaminationPct > 0) {
    patch.productUnits = collectable;
    const bucket = herd.productUnitsByProductId?.['eggs'];
    if (bucket !== undefined) {
      patch.productUnitsByProductId = {
        ...herd.productUnitsByProductId,
        eggs: Math.max(
          0,
          Math.min(collectable, Math.floor(bucket) - lostUnits),
        ),
      };
    }
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-FLOOR-EGG-${herd.id}-${clock.yearIndex}-${clock.day}`,
        notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'FLOOR_EGG_DEGRADED',
      message:
        `${herd.id} floor eggs aged ${ageDays}d: ${lostUnits} broken unit(s) discarded, ` +
        `${contaminationPct}% contaminated; ` +
        `perform_species_chore chore=collect_eggs to collect the remaining ${collectable}`,
    });
  }
  return patch;
}

/** Night pass: litter decay, brooder expiry and bounded missed-chore notices. */
export function advanceSpeciesChoresNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.phase !== 'night') return state;
  const now = choreOrdinal(clock.yearIndex, clock.day);
  const notices = [...state.notices];
  let changed = false;
  const livestock = state.livestock.map((herd) => {
    const floorPatch = floorEggNightPatch(
      herd,
      clock,
      herd.speciesDetail?.litterConditionPct ?? 60,
      notices,
    );
    const detail = herd.speciesDetail;
    if (detail === undefined) {
      if (floorPatch === undefined) return herd;
      changed = true;
      return { ...herd, ...floorPatch };
    }
    let next: SpeciesDetailState = detail;
    let healthDelta = 0;
    let clearTopBrooder = false;
    if (detail.kind === 'poultry') {
      const litter = detail.litterConditionPct ?? 60;
      const decayed = Math.max(0, litter - LITTER_DECAY_PER_NIGHT);
      if (decayed !== litter) {
        next = { ...next, litterConditionPct: decayed };
        changed = true;
      }
      if (decayed < LOW_LITTER_PCT) {
        healthDelta -= LOW_LITTER_HEALTH_PENALTY;
      }
      const brooderCheck = lastChoreOrdinal(detail, 'check_brooder');
      if (
        detail.brooderTempC !== undefined &&
        brooderCheck !== undefined &&
        now - brooderCheck >= SPECIES_CHORES.check_brooder.intervalDays
      ) {
        const { brooderTempC: _expired, ...rest } = next;
        void _expired;
        next = rest;
        clearTopBrooder = true;
        changed = true;
      } else if (
        detail.brooderTempC !== undefined &&
        (detail.brooderTempC < BROODER_TEMP_MIN_C ||
          detail.brooderTempC > BROODER_TEMP_MAX_C)
      ) {
        healthDelta -= BROODER_HEALTH_PENALTY;
      }
    }
    for (const [choreId, profile] of Object.entries(SPECIES_CHORES)) {
      if (choreId !== 'mortality_pickup' && profile.species !== detail.kind) {
        continue;
      }
      const last = lastChoreOrdinal(detail, choreId);
      if (last === undefined) continue;
      const daysSince = now - last;
      const missed =
        choreId === 'collect_eggs'
          ? daysSince === 1
          : daysSince >= profile.intervalDays &&
            daysSince % profile.intervalDays === 0;
      if (!missed) continue;
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-SPECIES-MISSED-${herd.id}-${choreId}-${clock.yearIndex}-${clock.day}`,
          notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'SPECIES_CHORE_MISSED',
        message: `${profile.label} (${choreId}) missed on ${herd.id} (${daysSince}d overdue)`,
      });
    }
    const healthPct =
      healthDelta === 0
        ? (herd.healthPct ?? 100)
        : Math.max(0, Math.min(100, (herd.healthPct ?? 100) + healthDelta));
    if (
      next === detail &&
      healthPct === herd.healthPct &&
      floorPatch === undefined &&
      !(clearTopBrooder && herd.brooderTempC !== undefined)
    ) {
      return herd;
    }
    changed = true;
    const { brooderTempC: _herdBrooder, ...herdWithoutBrooder } = herd;
    return {
      ...(clearTopBrooder ? herdWithoutBrooder : herd),
      ...floorPatch,
      speciesDetail: next,
      healthPct,
    };
  });
  // Egg cold chain: warm- or long-stored lots step the settled grade down
  // (never up), with a failed-cold-chain notice naming the lot and the sale
  // outlet. Replay-safe: an already-stepped grade never re-fires for the same
  // age, and the notice id is day-unique.
  let inventoryChanged = false;
  const inventory = state.inventory.map((lot) => {
    if (lot.productId !== 'eggs' || lot.quantity <= 0) return lot;
    const stored = lot.storageQuality;
    if (stored?.storedDay === undefined) return lot;
    const storedOrdinal =
      (stored.storedYearIndex ?? clock.yearIndex) * 365 + stored.storedDay;
    const ageDays = Math.max(0, now - storedOrdinal);
    const warm =
      (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) >
      EGG_SAFE_STORAGE_TEMP_C;
    const target: 'B' | 'C' | null = warm
      ? ageDays >= EGG_WARM_SPOIL_DAYS
        ? 'C'
        : ageDays >= EGG_WARM_HAIRCUT_DAYS
          ? 'B'
          : null
      : ageDays >= EGG_STALE_DAYS
        ? 'B'
        : null;
    if (target === null) return lot;
    const current = eggStoredGradeRank(lot.grade);
    const stepped = eggStoredGradeRank(target);
    if (current === null || stepped === null || current >= stepped) return lot;
    const noticeId = `NOTICE-EGG-COLD-CHAIN-${lot.id}-${clock.yearIndex}-${clock.day}`;
    if (!notices.some((notice) => notice.id === noticeId)) {
      notices.push({
        id: noticeId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: warm ? 'EGG_COLD_CHAIN' : 'EGG_STALE',
        message:
          (warm
            ? `Egg lot ${lot.id} held above ${EGG_SAFE_STORAGE_TEMP_C} C for ${ageDays}d`
            : `Egg lot ${lot.id} stored ${ageDays}d`) +
          `: settled grade ${lot.grade ?? 'A'} to ${target}. Sell the eggs on the market desk before the next step down.`,
      });
    }
    inventoryChanged = true;
    return { ...lot, grade: target };
  });
  if (
    !changed &&
    !inventoryChanged &&
    notices.length === state.notices.length
  ) {
    return state;
  }
  return { ...state, livestock, inventory, notices };
}

/* ---------------- Herd fire/spill incident seam (explicit persisted damage only) ----------------
 *
 * Engine-owned damage: `registerHerdIncident` persists severity and Night
 * consumes it into health/condition/feed with bounded history. Never infer an
 * incident from manure, litter decay, graze output, mineral ticks, predation
 * or smoke index. Fish ponds use the spill-containment helper below.
 */

/** One persisted herd fire/spill incident. */
export interface HerdIncidentState {
  readonly kind: 'fire' | 'spill';
  readonly severityPoints: number;
  readonly history: readonly number[];
}

declare module './state/herd-state.ts' {
  interface HerdState {
    readonly incident?: HerdIncidentState;
  }
}

/** Paid cleanup charge per severity point removed (integer cents, provisional). */
export const HERD_INCIDENT_CLEANUP_CENTS_PER_POINT = 450;
/** Bound on retained incident severity history entries. */
export const HERD_INCIDENT_HISTORY_CAP = 8;
/** Severity clamp ceiling (0..100 points). */
export const HERD_INCIDENT_MAX_SEVERITY = 100;

/** Cost in integer cents to clean `points` of incident severity. */
export function herdIncidentCleanupCostCents(points: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0;
  const clamped = Math.max(
    0,
    Math.min(HERD_INCIDENT_MAX_SEVERITY, Math.floor(points)),
  );
  return clamped * HERD_INCIDENT_CLEANUP_CENTS_PER_POINT;
}

/**
 * Deterministic 0..1 draw from a seed/herd/day key (no RNG stream —
 * isolation-safe). Swine/dog/apiary-facing callers seed incident severity
 * through this helper instead of a caller-supplied label.
 */
export function seededIncidentDraw01(
  seed: string,
  herdId: string,
  yearIndex: number,
  day: number,
): number {
  const key = `${seed}:${herdId}:${yearIndex}:${day}`;
  let hash = 5381;
  for (let index = 0; index < key.length; index += 1) {
    hash = ((hash << 5) + hash + key.charCodeAt(index)) | 0;
  }
  return (Math.abs(hash) % 1000) / 1000;
}

/**
 * Registers one persisted herd incident (broiler/layer/sheep, swine, dog or
 * apiary-facing herd). Bounded: a live incident is not overwritten, severity
 * is clamped to 0..100, history is appended under its cap.
 */
export function registerHerdIncident(
  state: FarmState,
  herdId: string,
  kind: 'fire' | 'spill',
  severityPoints: number,
): FarmState {
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined || herd.incident !== undefined) return state;
  if (!Number.isFinite(severityPoints) || severityPoints <= 0) return state;
  const severity = Math.max(
    0,
    Math.min(HERD_INCIDENT_MAX_SEVERITY, Math.floor(severityPoints)),
  );
  if (severity <= 0) return state;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    incident: { kind, severityPoints: severity, history: [severity] },
  };
  return { ...state, livestock };
}

/** Consumed per-Night incident outcome exchanged between incident callers. */
export interface HerdIncidentTickResult {
  readonly healthDebit: number;
  readonly conditionDebit: number;
  readonly feedLossKg: number;
  readonly gradeWriteDownShare: number;
  readonly residualSeverity: number;
  readonly history: readonly number[];
}

/**
 * One Night of incident consumption for a persisted severity. Health takes
 * 0.2 points per severity point, condition 0.01 per point, feed reserves lose
 * 0.5 kg per point, and sale lots carry a grade write-down share of
 * severity/200. Residual decays 25% per Night; history stays bounded.
 */
export function applyHerdIncidentTick(
  severityPoints: number,
  history: readonly number[] = [],
): HerdIncidentTickResult {
  const severity =
    Number.isFinite(severityPoints) && severityPoints > 0
      ? Math.min(HERD_INCIDENT_MAX_SEVERITY, severityPoints)
      : 0;
  if (severity <= 0) {
    return {
      healthDebit: 0,
      conditionDebit: 0,
      feedLossKg: 0,
      gradeWriteDownShare: 0,
      residualSeverity: 0,
      history,
    };
  }
  const residualSeverity = Math.round(Math.max(0, severity * 0.75) * 100) / 100;
  const nextHistory = [...history, residualSeverity].slice(
    -HERD_INCIDENT_HISTORY_CAP,
  );
  return {
    healthDebit: Math.round(severity * 0.2 * 100) / 100,
    conditionDebit: Math.round(severity * 0.01 * 100) / 100,
    feedLossKg: Math.round(severity * 0.5 * 100) / 100,
    gradeWriteDownShare:
      Math.round(Math.min(0.5, severity / 200) * 1000) / 1000,
    residualSeverity,
    history: nextHistory,
  };
}

/** Production species that can carry a persisted fire/spill incident (bees excluded). */
const HERD_INCIDENT_SPECIES: ReadonlySet<string> = new Set([
  'beef_cow_calf',
  'feedlot',
  'dairy_cow',
  'sheep',
  'swine',
  'guardian_dog',
  'dog',
  'layer',
  'broiler',
]);
/** Deterministic exposure share: herds below this seeded draw take the incident. */
const HERD_INCIDENT_DRAW_LIMIT = 0.4;
/** Severity points by published catalog event severity band. */
const EVENT_INCIDENT_SEVERITY: Readonly<Record<string, number>> = {
  low: 12,
  medium: 25,
  high: 40,
};
/** Severity points for an operator-opened fire/spill incident. */
const OPEN_INCIDENT_SEVERITY: Readonly<Record<string, number>> = {
  barn_fire: 40,
  chemical_spill: 25,
};
/** Notice prefix that records a seeded incident source once per herd. */
const HERD_INCIDENT_SOURCE_NOTICE = 'NOTICE-HERD-INCIDENT-SOURCE-';

/** One fire/spill trigger derived from persisted event or incident state. */
interface HerdIncidentTrigger {
  readonly sourceId: string;
  readonly kind: 'fire' | 'spill';
  readonly severityPoints: number;
}

// @lat: [[livestock-systems#Livestock systems#Disease and health#Aggregate tick exposure and material-vector episodes]]
/**
 * Night writer: a live catalog fire event or an operator-opened barn-fire /
 * chemical-spill incident seeds a bounded persisted incident on exposed
 * production herds. Only the event/incident state and a seeded draw decide the
 * outcome; caller labels and care stamps never write or clear damage.
 */
export function seedHerdIncidentsFromEvents(
  state: FarmState,
  clock: SimClock,
  seed: string = state.configId,
): FarmState {
  if (clock.phase !== 'night') return state;
  const triggers: HerdIncidentTrigger[] = [];
  for (const event of state.events) {
    if (
      event.eventId !== 'fire' ||
      event.yearIndex !== clock.yearIndex ||
      event.day !== clock.day
    ) {
      continue;
    }
    triggers.push({
      sourceId: event.id,
      kind: 'fire',
      severityPoints: EVENT_INCIDENT_SEVERITY[event.severity] ?? 25,
    });
  }
  const openedOrdinal = clock.yearIndex * 365 + clock.day;
  for (const incident of state.extendedSystems?.incidents ?? []) {
    if (incident.kind !== 'barn_fire' && incident.kind !== 'chemical_spill') {
      continue;
    }
    if (incident.status === 'contained') continue;
    const age =
      openedOrdinal - (incident.openedYearIndex * 365 + incident.openedDay);
    if (!Number.isFinite(age) || age < 0 || age > 1) continue;
    triggers.push({
      sourceId: incident.id,
      kind: incident.kind === 'barn_fire' ? 'fire' : 'spill',
      severityPoints: OPEN_INCIDENT_SEVERITY[incident.kind] ?? 25,
    });
  }
  if (triggers.length === 0) return state;
  let next = state;
  for (const trigger of triggers) {
    for (const herd of state.livestock) {
      if (!HERD_INCIDENT_SPECIES.has(herd.speciesId) || (herd.head ?? 0) <= 0) {
        continue;
      }
      const noticeId = `${HERD_INCIDENT_SOURCE_NOTICE}${trigger.sourceId}-${herd.id}`;
      if (next.notices.some((notice) => notice.id === noticeId)) continue;
      if (
        seededIncidentDraw01(seed, herd.id, clock.yearIndex, clock.day) >=
        HERD_INCIDENT_DRAW_LIMIT
      ) {
        continue;
      }
      const seeded = registerHerdIncident(
        next,
        herd.id,
        trigger.kind,
        trigger.severityPoints,
      );
      if (seeded === next) continue;
      const damaged =
        trigger.kind === 'fire' && herd.speciesId === 'dairy_cow'
          ? applyDairyFireConsequences(seeded, herd.id, clock)
          : seeded;
      next = {
        ...damaged,
        notices: [
          ...damaged.notices,
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code:
              trigger.kind === 'fire'
                ? 'HERD_FIRE_INCIDENT'
                : 'HERD_SPILL_INCIDENT',
            message: `${herd.id}: ${trigger.kind} incident persisted; clean with manage_livestock action=clean_incident`,
            enablingTool: 'manage_livestock action=clean_incident',
          },
        ],
      };
    }
  }
  return next;
}

/**
 * Bounded dairy consequences of a fire incident: a small head loss, damage to
 * the bound tank/milking parlor, and a quarantine on the herd's milk lots that
 * the paid `repair_fire` cleanup clears. One-time on seeding, never per Night.
 */
function applyDairyFireConsequences(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): FarmState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined || (herd.head ?? 0) <= 0) return state;
  const headLoss = Math.min(
    Math.max(0, herd.head - 1),
    Math.max(1, Math.ceil(herd.head * 0.05)),
  );
  const livestock = state.livestock.map((candidate) =>
    candidate.id === herdId
      ? removeHeadAndValue(candidate, headLoss).herd
      : candidate,
  );
  const inventory = state.inventory.map((lot) => {
    if (
      lot.productId !== 'milk' ||
      lot.quantity <= 0 ||
      lot.origin?.herdId !== herdId
    ) {
      return lot;
    }
    return { ...lot, quarantined: true, fireQuarantinedBy: herdId };
  });
  const lossPct = MACHINE_FIRE_LOSS_BY_SEVERITY.medium;
  const machines = state.machinery.machines.map((machine) => {
    if (
      (herd.tankMachineId !== undefined &&
        machine.machineId === herd.tankMachineId) ||
      machine.equipmentId === 'milking_parlor'
    ) {
      return applyMachineFireDamage(machine, lossPct, clock.ticks);
    }
    return machine;
  });
  return {
    ...state,
    livestock,
    inventory,
    machinery: { ...state.machinery, machines },
  };
}

/**
 * Night pass: seeds live fire/spill events, then consumes each persisted herd
 * incident into health, condition score and feed reserves with bounded
 * history. Severity is retained until paid cleanup, so caller labels cannot
 * clear damage that was never cleaned.
 */
export function advanceHerdIncidentsNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.phase !== 'night') return state;
  const seeded = seedHerdIncidentsFromEvents(state, clock);
  let changed = seeded !== state;
  const livestock = seeded.livestock.map((herd) => {
    const incident = herd.incident;
    if (incident === undefined) return herd;
    const tick = consumeHerdIncidentTick({
      ...(incident.kind === 'fire'
        ? { fireDamage: incident.severityPoints }
        : { spillContamination: incident.severityPoints }),
      history: incident.history,
    });
    changed = true;
    const healthPct = Math.max(
      0,
      Math.min(100, (herd.healthPct ?? 100) - tick.healthDebit),
    );
    const conditionScore = Math.max(
      1,
      Math.min(
        5,
        Math.round(((herd.conditionScore ?? 3) - tick.conditionDebit) * 100) /
          100,
      ),
    );
    const feedReserveKg = Math.max(
      0,
      Math.round(((herd.feedReserveKg ?? 0) - tick.feedLossKg) * 100) / 100,
    );
    // The consumed residual (25% decay per Night) is the live severity
    // authority: persisting the original points re-applied the full hit every
    // Night and never let the incident decay toward zero.
    const residualSeverity =
      incident.kind === 'fire'
        ? tick.residualFireDamage
        : tick.residualSpillContamination;
    // Round to cents of a point; the 25% decay otherwise sticks at 0.02 under
    // two-decimal rounding, so anything below the published floor clears.
    const rounded = Math.round(residualSeverity * 100) / 100;
    const severityPoints = Math.max(
      0,
      Math.min(
        HERD_INCIDENT_MAX_SEVERITY,
        residualSeverity < 0.05 ? 0 : rounded,
      ),
    );
    if (severityPoints <= 0) {
      const { incident: _cleared, ...rest } = herd;
      void _cleared;
      return { ...rest, healthPct, conditionScore, feedReserveKg };
    }
    return {
      ...herd,
      healthPct,
      conditionScore,
      feedReserveKg,
      incident: {
        ...incident,
        severityPoints,
        history: tick.history,
      },
    };
  });
  if (!changed) return state;
  let next: FarmState = { ...seeded, livestock };
  // Guardian-dog bite liability: a handled guardian incident that settles
  // tonight posts one bounded liability via the helper. Read-only
  // `get_owner_status` never posts; this Night settlement path does, once.
  for (const herd of state.livestock) {
    if (herd.incident === undefined) continue;
    if (herd.speciesId !== 'guardian_dog' && herd.speciesId !== 'dog') continue;
    const settled = next.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    if (settled === undefined || settled.incident === undefined) continue;
    if (herd.incident.history.length !== 1) continue;
    if (!guardianHandledFresh(herd, clock)) continue;
    const stamp = `NOTICE-GUARDIAN-LIABILITY-${herd.id}-${clock.yearIndex}-${clock.day}`;
    if (next.notices.some((notice) => notice.id === stamp)) continue;
    const posted = postGuardianDogLiability(next, clock, 1);
    if (posted.liabilityCents <= 0) continue;
    next = {
      ...posted.state,
      notices: [
        ...posted.state.notices,
        {
          id: stamp,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'GUARDIAN_LIABILITY',
          message: `Guardian-dog handling liability settled on ${herd.id}: ${posted.liabilityCents}c`,
        },
      ],
    };
  }
  return next;
}

/**
 * True when a guardian-dog herd was handled within the fresh-walk window.
 * Purpose: the liability above fires only for dogs the owner actually
 * handled, read from the persisted walk stamp the paid chore writes.
 * Owner: species husbandry. Sync: window matches GUARDIAN_WALK_FRESH_DAYS.
 */
function guardianHandledFresh(herd: HerdState, clock: SimClock): boolean {
  if ((herd.head ?? 0) <= 0) return false;
  const year = herd.speciesDetail?.lastGuardianWalkYearIndex;
  const day = herd.speciesDetail?.lastGuardianWalkDay;
  if (year === undefined || day === undefined) return false;
  if (!Number.isSafeInteger(year) || !Number.isSafeInteger(day)) return false;
  const age = clock.yearIndex * 365 + clock.day - (year * 365 + day);
  return age >= 0 && age <= GUARDIAN_WALK_FRESH_DAYS;
}

/** Provisional fish spill-containment charge (integer cents, POND_TREAT basis). */
export const FISH_SPILL_CONTAINMENT_COST_CENTS = 1_200;

// @lat: [[environmental-systems#Environmental systems#Waste handling]]
/**
 * Fish spill-containment quote for one pond: paid aeration-style visit that
 * holds disease pressure without minting lots or inventory. Cost follows the
 * pond treatment convention; callers post it via postLedgerEntry and surface
 * the pond tool as the enabling tool.
 */
export function fishSpillContainmentQuote(input: {
  readonly diseasePressurePct?: number;
}): { readonly costCents: number; readonly contained: boolean } {
  const pressure = Number.isFinite(input.diseasePressurePct ?? 0)
    ? Math.max(0, Math.min(100, input.diseasePressurePct ?? 0))
    : 0;
  if (pressure <= 0) return { costCents: 0, contained: false };
  return { costCents: FISH_SPILL_CONTAINMENT_COST_CENTS, contained: true };
}
