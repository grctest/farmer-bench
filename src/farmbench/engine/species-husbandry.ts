/**
 * Species-specific husbandry chores.
 *
 * Poultry, small-ruminant and guardian-dog chores are optional per-herd
 * records. Each chore is paid, species-gated and changes real herd state
 * (health, litter condition or egg product units).
 */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { SpeciesDetailState } from './state/herd-state.ts';
import type { FarmState } from './state/types.ts';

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
    label: 'Collect and count eggs',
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
  | { readonly ok: false; readonly code: string };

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
  if (kind === null || kind !== profile.species) {
    return { ok: false, code: 'WRONG_SPECIES' };
  }
  const detail = herd.speciesDetail ?? { kind };
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const patch: {
    -readonly [K in keyof SpeciesDetailState]?: SpeciesDetailState[K];
  } = { kind };
  let productUnits = herd.productUnits ?? 0;
  if (choreId === 'check_brooder') {
    patch.brooderTempC = Math.max(
      20,
      33 - Math.min(10, herd.daysSinceBirth ?? 0),
    );
    patch.lastBrooderCheckYearIndex = clock.yearIndex;
    patch.lastBrooderCheckDay = clock.day;
  } else if (choreId === 'manage_litter') {
    patch.litterConditionPct = Math.min(
      100,
      (detail.litterConditionPct ?? 60) + 20,
    );
    patch.lastLitterYearIndex = clock.yearIndex;
    patch.lastLitterDay = clock.day;
  } else if (choreId === 'collect_eggs') {
    if (
      detail.lastEggCollectYearIndex === clock.yearIndex &&
      detail.lastEggCollectDay === clock.day
    ) {
      return { ok: false, code: 'PRECONDITION_FAILED' };
    }
    const dozens = Math.max(0, Math.round(herd.head * 0.08));
    patch.eggsCollectedDozens = (detail.eggsCollectedDozens ?? 0) + dozens;
    patch.lastEggCollectYearIndex = clock.yearIndex;
    patch.lastEggCollectDay = clock.day;
    productUnits += dozens;
  } else if (choreId === 'hoof_check') {
    patch.lastHoofCheckYearIndex = clock.yearIndex;
    patch.lastHoofCheckDay = clock.day;
  } else if (choreId === 'parasite_check') {
    patch.lastParasiteCheckYearIndex = clock.yearIndex;
    patch.lastParasiteCheckDay = clock.day;
  } else if (choreId === 'walk_guardian_dogs') {
    patch.lastGuardianWalkYearIndex = clock.yearIndex;
    patch.lastGuardianWalkDay = clock.day;
  }
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    speciesDetail: {
      ...detail,
      ...patch,
      lastChoreId: choreId,
      lastChoreYearIndex: clock.yearIndex,
      lastChoreDay: clock.day,
    },
    productUnits,
    healthPct: Math.min(100, (herd.healthPct ?? 100) + profile.healthDelta),
  };
  const ledger = postLedgerEntry(
    state.ledger,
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
      ...state,
      livestock,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { herdId, costCents: profile.costCents },
  };
}

/** Chores whose interval has elapsed for a herd. */
export function speciesChoreAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
  for (const herd of state.livestock) {
    const detail = herd.speciesDetail;
    if (detail === undefined) continue;
    for (const [choreId, profile] of Object.entries(SPECIES_CHORES)) {
      if (profile.species !== detail.kind || choreId === 'collect_eggs') {
        continue;
      }
      let last: number | undefined;
      if (
        choreId === 'check_brooder' &&
        detail.lastBrooderCheckDay !== undefined
      ) {
        last =
          (detail.lastBrooderCheckYearIndex ?? 0) * 365 +
          detail.lastBrooderCheckDay;
      } else if (
        choreId === 'manage_litter' &&
        detail.lastLitterDay !== undefined
      ) {
        last = (detail.lastLitterYearIndex ?? 0) * 365 + detail.lastLitterDay;
      } else if (
        choreId === 'hoof_check' &&
        detail.lastHoofCheckDay !== undefined
      ) {
        last =
          (detail.lastHoofCheckYearIndex ?? 0) * 365 + detail.lastHoofCheckDay;
      } else if (
        choreId === 'parasite_check' &&
        detail.lastParasiteCheckDay !== undefined
      ) {
        last =
          (detail.lastParasiteCheckYearIndex ?? 0) * 365 +
          detail.lastParasiteCheckDay;
      } else if (
        choreId === 'walk_guardian_dogs' &&
        detail.lastGuardianWalkDay !== undefined
      ) {
        last =
          (detail.lastGuardianWalkYearIndex ?? 0) * 365 +
          detail.lastGuardianWalkDay;
      }
      if (last === undefined || now - last >= profile.intervalDays) {
        alerts.push({
          id: `species:${herd.id}:${choreId}`,
          kind: 'event',
          message: `${profile.label} due on ${herd.id}`,
          severity: 'low',
        });
      }
    }
  }
  return alerts;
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
