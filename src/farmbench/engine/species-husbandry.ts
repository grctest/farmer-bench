/**
 * Species-specific husbandry chores.
 *
 * Poultry, small-ruminant and guardian-dog chores are optional per-herd
 * records. Each chore is paid, species-gated and changes real herd state
 * (health, litter condition or egg product units).
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { EGG_CENTS_PER_DOZEN } from './automation-effects.ts';
import { herdIsNeglected, penCleaningDueDays, recordCareTask } from './care.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { checkLivestockSaleAllowed } from './livestock-health.ts';
import { layerProductionFactor } from './poultry.ts';
import type { SpeciesDetailState } from './state/herd-state.ts';
import type {
  FarmState,
  HerdPredationState,
  HerdState,
} from './state/types.ts';

declare module './state/herd-state.ts' {
  interface HerdPredationState {
    readonly guardianWalkYearIndex?: number;
    readonly guardianWalkDay?: number;
  }
}

/** Egg units credited per collected dozen. */
const EGG_UNITS_PER_DOZEN = 12;
/** Nightly litter condition loss on an unmanaged poultry floor. */
const LITTER_DECAY_PER_NIGHT = 2;
/** Litter below this level penalizes flock health. */
const LOW_LITTER_PCT = 40;
/** Health penalty applied when litter is below the low threshold. */
const LOW_LITTER_HEALTH_PENALTY = 2;
/** Brooder temperatures outside this band penalize chick health. */
const BROODER_TEMP_MIN_C = 24;
const BROODER_TEMP_MAX_C = 35;
/** Health penalty applied when the brooder is out of band. */
const BROODER_HEALTH_PENALTY = 1;
/** Days a guardian walk keeps full freshness; efficacy decays to zero after this. */
const GUARDIAN_WALK_FRESH_DAYS = 30;
/** Health floor for any deterrence; full efficacy is reached at +30 points. */
const GUARDIAN_MIN_HEALTH_PCT = 40;

/** Absolute day used for chore interval comparisons. */
function choreOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Last recorded day ordinal for one chore, when a stamp exists. */
function lastChoreOrdinal(
  detail: SpeciesDetailState,
  choreId: string,
): number | undefined {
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

// @lat: [[livestock-systems#Species-specific husbandry]]
/** Published species chores with costs, intervals and health effects. */
export const SPECIES_CHORES = {
  check_brooder: {
    label: 'Check and adjust brooder temperature',
    species: 'poultry',
    costCents: 900,
    intervalDays: 7,
    healthDelta: 1,
  },
  manage_litter: {
    label: 'Turn and top up poultry litter',
    species: 'poultry',
    costCents: 1_400,
    intervalDays: 14,
    healthDelta: 2,
  },
  collect_eggs: {
    label: 'Count collected eggs (no saleable lot minted)',
    species: 'poultry',
    costCents: 700,
    intervalDays: 1,
    healthDelta: 0,
  },
  hoof_check: {
    label: 'Check and trim hooves',
    species: 'small_ruminant',
    costCents: 1_600,
    intervalDays: 60,
    healthDelta: 2,
  },
  parasite_check: {
    label: 'Score parasites and treat if needed',
    species: 'small_ruminant',
    costCents: 1_800,
    intervalDays: 45,
    healthDelta: 3,
  },
  walk_guardian_dogs: {
    label: 'Exercise and check guardian dogs',
    species: 'working_dog',
    costCents: 800,
    intervalDays: 7,
    healthDelta: 1,
  },
  mortality_pickup: {
    label: 'Collect and dispose of mortalities',
    species: 'any',
    costCents: 1_200,
    intervalDays: 7,
    healthDelta: 0,
  },
} as const;

/** One species-chore id. */
export type SpeciesChoreId = keyof typeof SPECIES_CHORES;

/** True when a string names a published species chore. */
export function isSpeciesChoreId(value: string): value is SpeciesChoreId {
  return Object.hasOwn(SPECIES_CHORES, value);
}

/** Result of a species-chore action. */
export type SpeciesChoreResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly herdId: string; readonly costCents: number };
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
  if (kind === null) return { ok: false, code: 'WRONG_SPECIES' };
  if (choreId !== 'mortality_pickup' && kind !== profile.species) {
    return { ok: false, code: 'WRONG_SPECIES' };
  }
  const detail = herd.speciesDetail ?? { kind };
  // One claim per chore per phase tick: a second call in the same tick must
  // not pay twice or stack the health benefit. Mirrors the collect_eggs guard.
  if (
    detail.lastChoreId === choreId &&
    detail.lastChoreYearIndex === clock.yearIndex &&
    detail.lastChoreDay === clock.day &&
    detail.lastChorePhase === clock.phase
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (
    choreId === 'mortality_pickup' &&
    detail.lastChoreId === 'mortality_pickup' &&
    detail.lastChoreYearIndex === clock.yearIndex &&
    detail.lastChoreDay === clock.day
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const patch: {
    -readonly [K in keyof SpeciesDetailState]?: SpeciesDetailState[K];
  } = { kind };
  let careState = state;
  let inventory = state.inventory;
  let eggLotId: string | undefined;
  // Top-level fields the live discipline path reads; speciesDetail alone is
  // advisory and would leave the advertised penalty untouched.
  let tickPatch: Partial<HerdState> = {};
  const productUnits = herd.productUnits ?? 0;
  if (choreId === 'check_brooder') {
    const brooderTempC = Math.max(
      20,
      33 - Math.min(10, herd.daysSinceBirth ?? 0),
    );
    patch.brooderTempC = brooderTempC;
    tickPatch = { brooderTempC };
    patch.lastBrooderCheckYearIndex = clock.yearIndex;
    patch.lastBrooderCheckDay = clock.day;
  } else if (choreId === 'manage_litter') {
    patch.litterConditionPct = Math.min(
      100,
      (detail.litterConditionPct ?? 60) + 20,
    );
    patch.lastLitterYearIndex = clock.yearIndex;
    patch.lastLitterDay = clock.day;
    careState = recordCareTask(careState, herdId, 'bedding', clock);
  } else if (choreId === 'collect_eggs') {
    if (
      detail.lastEggCollectYearIndex === clock.yearIndex &&
      detail.lastEggCollectDay === clock.day
    ) {
      return { ok: false, code: 'PRECONDITION_FAILED' };
    }
    const laying = layerProductionFactor(herd, clock);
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
    const dozens = Math.min(
      Math.floor(available / EGG_UNITS_PER_DOZEN),
      Math.floor((laying.layingHead * 0.08 * 100) / 100),
    );
    if (dozens <= 0) {
      return {
        ok: false,
        code: 'INSUFFICIENT_PRODUCTION',
        data: { reason: 'no accrued egg units to collect' },
      };
    }
    patch.eggsCollectedDozens = (detail.eggsCollectedDozens ?? 0) + dozens;
    patch.lastEggCollectYearIndex = clock.yearIndex;
    patch.lastEggCollectDay = clock.day;
    eggLotId = `EGG-CHORE-${herdId}-${clock.yearIndex}-${clock.day}`;
    if (!state.inventory.some((lot) => lot.id === eggLotId)) {
      inventory = [
        ...state.inventory,
        {
          id: eggLotId,
          productId: 'eggs',
          quantity: dozens * EGG_UNITS_PER_DOZEN,
          unit: 'egg',
          valueCents: dozens * EGG_CENTS_PER_DOZEN,
          grade: 'A',
        },
      ];
    }
  } else if (choreId === 'hoof_check') {
    patch.lastHoofCheckYearIndex = clock.yearIndex;
    patch.lastHoofCheckDay = clock.day;
    careState = recordCareTask(state, herdId, 'foot_trim', clock);
  } else if (choreId === 'parasite_check') {
    patch.lastParasiteCheckYearIndex = clock.yearIndex;
    patch.lastParasiteCheckDay = clock.day;
    careState = recordCareTask(state, herdId, 'deworm', clock);
  } else if (choreId === 'walk_guardian_dogs') {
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
  }
  const careHerd = careState.livestock[index] ?? herd;
  const livestock = [...careState.livestock];
  livestock[index] = {
    ...careHerd,
    ...tickPatch,
    speciesDetail: {
      ...detail,
      ...patch,
      lastChoreId: choreId,
      lastChoreYearIndex: clock.yearIndex,
      lastChoreDay: clock.day,
      lastChorePhase: clock.phase,
    },
    productUnits,
    healthPct: Math.min(100, (herd.healthPct ?? 100) + profile.healthDelta),
  };
  const ledger = postLedgerEntry(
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
      ...(eggLotId === undefined ? {} : { eggLotId }),
    },
  };
}

/**
 * Freshness-backed guardian-walk efficacy for one dog herd.
 * Purpose: consumed by the Night predation risk product for every herd that
 * references this dog through `guardianHerdIds`, so a dead, ill, stale-walked
 * or badly sited dog cannot keep a deterrence it no longer earns.
 * Owner: species husbandry; Sync: the 0.55 ceiling and 30-day freshness window
 * must match the published guardian profile and the assignment gate.
 */
export function guardianWalkReduction(
  herd: HerdState,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  const stamp = herd.predation;
  const day =
    stamp?.guardianWalkYearIndex === undefined ||
    stamp.guardianWalkDay === undefined
      ? undefined
      : stamp.guardianWalkYearIndex * 365 + stamp.guardianWalkDay;
  if (day === undefined) return 0;
  const ageDays = Math.max(0, clock.yearIndex * 365 + clock.day - day);
  const freshness = Math.max(0, 1 - ageDays / GUARDIAN_WALK_FRESH_DAYS);
  // Live, fit stock only: a killed dog (head 0) or one below 40% health has no
  // protective presence regardless of how recent its last walk was.
  const headFactor = Math.max(0, Math.min(1, herd.head));
  const healthFactor = Math.max(
    0,
    Math.min(1, ((herd.healthPct ?? 100) - GUARDIAN_MIN_HEALTH_PCT) / 30),
  );
  if (headFactor === 0 || healthFactor === 0) return 0;
  // Persisted yard siting is authoritative for working animals: an unsecured,
  // unshaded or waterless yard fails closed instead of assuming an ideal post.
  const siting = herd.yardSiting;
  if (
    siting !== undefined &&
    (!siting.secured || !siting.sheltered || !siting.water)
  ) {
    return 0;
  }
  return Math.round(0.55 * freshness * headFactor * healthFactor * 1000) / 1000;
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
export function speciesChoreAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
  readonly dueDay?: number;
  readonly choreId?: string;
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
        alerts.push({
          id: `species:${herd.id}:yard_siting`,
          kind: 'event',
          message: `Guardian dog ${herd.id} cannot protect until ${missing.join(', ')}; use buy_livestock housing=confined then manage_predation action=assign_guardian`,
          severity: 'medium',
          enablingTool: 'manage_predation action=assign_guardian',
        });
      }
    }
    for (const [choreId, profile] of Object.entries(SPECIES_CHORES)) {
      if (choreId !== 'mortality_pickup' && profile.species !== kind) continue;
      const last =
        detail === undefined ? undefined : lastChoreOrdinal(detail, choreId);
      const dueDay = last === undefined ? now : last + profile.intervalDays;
      if (now < dueDay) continue;
      const daysSince = last === undefined ? profile.intervalDays : now - last;
      alerts.push({
        id: `species:${herd.id}:${choreId}`,
        kind: 'event',
        message: `${profile.label} due on ${herd.id} (${daysSince}d, ${profile.costCents}c, +${profile.healthDelta} health)${unregistered ? '; use register_species_detail' : ''}`,
        severity: unhealthy && profile.healthDelta > 0 ? 'medium' : 'low',
        enablingTool: unregistered
          ? 'register_species_detail'
          : `perform_species_chore choreId=${choreId}`,
        choreId,
        dueDay,
      });
      if (daysSince >= profile.intervalDays * 2) {
        alerts.push({
          id: `species:${herd.id}:${choreId}:missed`,
          kind: 'event',
          message: `${profile.label} (${choreId}) missed on ${herd.id}: ${daysSince}d since due day ${dueDay} (perform_species_chore choreId=${choreId})`,
          severity: 'medium',
          enablingTool: `perform_species_chore choreId=${choreId}`,
          choreId,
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
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires: string;
  readonly enablingTool: string;
  readonly dueDay: number;
}[] {
  return speciesChoreAlerts(state)
    .filter((alert) => alert.choreId !== undefined)
    .slice(0, MAX_SPECIES_CHORE_PROJECTION)
    .map((alert) => ({
      id: alert.id,
      choreId: alert.choreId ?? '',
      message: alert.message,
      severity: alert.severity,
      requires: alert.choreId ?? '',
      enablingTool: alert.enablingTool ?? 'perform_species_chore',
      dueDay: alert.dueDay ?? state.clock.day,
    }));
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
    const detail = herd.speciesDetail;
    if (detail === undefined) return herd;
    let next: SpeciesDetailState = detail;
    let healthDelta = 0;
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
    if (next === detail && healthPct === herd.healthPct) return herd;
    changed = true;
    return { ...herd, speciesDetail: next, healthPct };
  });
  if (!changed && notices.length === state.notices.length) return state;
  return { ...state, livestock, notices };
}
