/**
 * Beneficial-insect releases for conservation biological control.
 *
 * Releases are paid, bounded field records that suppress named pest guilds for
 * a limited window. With no releases the suppression factor is exactly 1, so
 * standard-run pest pressure is unchanged.
 */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { PEST_PROFILES } from './pests.ts';
import type { BeneficialRelease, FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

/** Published beneficial-organism profiles (provisional efficacy bands). */
// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
export const BENEFICIAL_PROFILES = {
  lady_beetle: {
    id: 'lady_beetle',
    name: 'Lady beetles',
    targetPestIds: ['soybean_aphid'],
    efficacy: 0.35,
    costCentsPerAcre: 1800,
    persistenceDays: 30,
  },
  lacewing: {
    id: 'lacewing',
    name: 'Green lacewings',
    targetPestIds: ['soybean_aphid', 'corn_rootworm'],
    efficacy: 0.3,
    costCentsPerAcre: 2200,
    persistenceDays: 35,
  },
  parasitic_wasp: {
    id: 'parasitic_wasp',
    name: 'Parasitic wasps',
    targetPestIds: ['corn_rootworm'],
    efficacy: 0.4,
    costCentsPerAcre: 2600,
    persistenceDays: 25,
  },
  predatory_mite: {
    id: 'predatory_mite',
    name: 'Predatory mites',
    targetPestIds: ['gray_leaf_spot'],
    efficacy: 0.25,
    costCentsPerAcre: 2000,
    persistenceDays: 28,
  },
} as const;

/** One beneficial organism id. */
export type BeneficialId = keyof typeof BENEFICIAL_PROFILES;

/** Upper bound on retained releases per field. */
export const MAX_BENEFICIAL_RELEASES_PER_FIELD = 6;

/** Lower bound on pest pressure from beneficials alone. */
const MIN_SUPPRESSION = 0.4;

/** True when a string names a published beneficial organism. */
export function isBeneficialId(value: string): value is BeneficialId {
  return Object.hasOwn(BENEFICIAL_PROFILES, value);
}

/** Result of a beneficial release. */
export type BeneficialResult =
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | { readonly ok: false; readonly code: string };

/** Buys and records one beneficial release on a field.
 * Releases do not carry across crop years (winter kill) and expire on spray. */
export function releaseBeneficials(
  state: FarmState,
  fieldId: string,
  beneficialId: BeneficialId,
  clock: SimClock,
): BeneficialResult {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = BENEFICIAL_PROFILES[beneficialId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const releases = field.beneficials ?? [];
  if (releases.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.costCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const release: BeneficialRelease = {
    id: `BEN-${clock.yearIndex}-${clock.day}-${releases.length + 1}`,
    beneficialId,
    releasedYearIndex: clock.yearIndex,
    releasedDay: clock.day,
    untilDay: Math.min(365, clock.day + profile.persistenceDays),
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Beneficial release: ${profile.name}`,
    [
      {
        accountId: 'crop_protection',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const fields = [...state.fields];
  fields[fieldIndex] = { ...field, beneficials: [...releases, release] };
  return {
    ok: true,
    costCents,
    state: {
      ...state,
      fields,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}

/** Damage multiplier from active beneficial releases (1 when none).
 * When `pestId` is supplied, only releases targeting that pest count. */
export function beneficialFieldFactor(
  field: FieldState,
  clock: SimClock,
  pestId?: string,
): number {
  if (pestId !== undefined) return beneficialSuppression(field, pestId, clock);
  const active = field.beneficials ?? [];
  let strongest = 0;
  for (const release of active) {
    if (
      release.releasedYearIndex === clock.yearIndex &&
      clock.day >= release.releasedDay &&
      clock.day <= release.untilDay
    ) {
      const profile = isBeneficialId(release.beneficialId)
        ? BENEFICIAL_PROFILES[release.beneficialId]
        : undefined;
      if (profile !== undefined)
        strongest = Math.max(strongest, profile.efficacy);
    }
  }
  return strongest === 0
    ? 1
    : Math.max(MIN_SUPPRESSION, Math.round((1 - strongest) * 1000) / 1000);
}

/**
 * Pest ids with published profiles for a crop. These are the only guilds a
 * release can suppress on that crop; catalog-wide minima would make every
 * single-release purchase inert.
 */
export function cropRelevantPestIds(cropId: string): readonly string[] {
  return Object.values(PEST_PROFILES)
    .filter((profile) => profile.cropIds?.includes(cropId) === true)
    .map((profile) => profile.id);
}

/**
 * One crop-aware suppression path shared by settlement and tool reads: takes
 * the strongest release efficacy among guilds relevant to the crop and
 * returns exactly 1 when the crop has no relevant guild or no active release.
 */
export function cropRelevantBeneficialSuppression(
  field: FieldState,
  cropId: string,
  clock: SimClock,
): number {
  const pestIds = cropRelevantPestIds(cropId);
  if (pestIds.length === 0) return 1;
  let factor = 1;
  for (const pestId of pestIds) {
    factor = Math.min(factor, beneficialSuppression(field, pestId, clock));
  }
  return factor;
}

/** Pest-pressure multiplier from active beneficial releases (1 when none). */
export function beneficialSuppression(
  field: FieldState,
  pestId: string,
  clock: SimClock,
): number {
  const active = (field.beneficials ?? []).filter(
    (release) =>
      release.releasedYearIndex === clock.yearIndex &&
      clock.day >= release.releasedDay &&
      clock.day <= release.untilDay,
  );
  let strongest = 0;
  for (const release of active) {
    const profile = isBeneficialId(release.beneficialId)
      ? BENEFICIAL_PROFILES[release.beneficialId]
      : undefined;
    if (
      profile !== undefined &&
      (profile.targetPestIds as readonly string[]).includes(pestId)
    ) {
      strongest = Math.max(strongest, profile.efficacy);
    }
  }
  return strongest === 0
    ? 1
    : Math.max(MIN_SUPPRESSION, Math.round((1 - strongest) * 1000) / 1000);
}
