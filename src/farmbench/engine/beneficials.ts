/**
 * Beneficial-insect releases for conservation biological control: paid, bounded
 * field records that suppress named pest guilds for a limited window. With no
 * releases the suppression factor is exactly 1, so standard-run pest pressure
 * is unchanged.
 */
import { uniqueBeneficialReleaseId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { PEST_PROFILES } from './pests.ts';
import type { BeneficialRelease, FieldState } from './state/field-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';

/** Published beneficial-organism profiles (provisional efficacy bands).
 * Purpose: the single authority for targets, efficacy, cost and persistence
 * consumed by release handlers, suppression math and provisional provenance.
 * Owner: this module. Sync: every id must have a row in the provisional and
 * source registers; changes to efficacy bands are calibration changes. */
// @lat: [[precision-agronomy#Precision agronomy#Beneficial insects]]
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
    targetPestIds: ['two_spotted_spider_mite'],
    efficacy: 0.25,
    costCentsPerAcre: 2000,
    persistenceDays: 28,
  },
} as const;

/** One beneficial organism id. */
export type BeneficialId = keyof typeof BENEFICIAL_PROFILES;

/** Upper bound on *active* retained releases per field. */
export const MAX_BENEFICIAL_RELEASES_PER_FIELD = 6;

/** Lower bound on pest pressure from beneficials alone. */
export const MIN_SUPPRESSION = 0.4;

/** Canonical inventory product id for a purchasable beneficial input lot.
 * Purpose: ties an insect release to a persisted, decremented input lot.
 * Owner: this module; Sync: `buy_input` callers and the provisional register
 * must use the same `beneficial:<id>` spelling. */
export function beneficialInputProductId(beneficialId: BeneficialId): string {
  return `beneficial:${beneficialId}`;
}

/** True when a release is active on the supplied clock. Expired or
 * earlier-year records are winter-killed and must not consume the cap. */
export function isActiveBeneficialRelease(
  release: BeneficialRelease,
  clock: SimClock,
): boolean {
  return (
    release.releasedYearIndex === clock.yearIndex &&
    clock.day >= release.releasedDay &&
    clock.day <= release.untilDay
  );
}

/** True when this beneficial has already been released on the field today. */
export function beneficialReleasedToday(
  field: FieldState,
  beneficialId: BeneficialId,
  clock: SimClock,
): boolean {
  return (field.beneficials ?? []).some(
    (release) =>
      release.beneficialId === beneficialId &&
      release.releasedYearIndex === clock.yearIndex &&
      release.releasedDay === clock.day,
  );
}

/** True when a string names a published beneficial organism. */
export function isBeneficialId(value: string): value is BeneficialId {
  return Object.hasOwn(BENEFICIAL_PROFILES, value);
}

/** Result of a beneficial release. */
export type BeneficialResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly costCents: number;
      readonly releaseId: string;
      readonly lotId?: string;
    }
  | { readonly ok: false; readonly code: string };

/** Optional, state-derived inputs for one release. */
export interface BeneficialReleaseOptions {
  /** Explicit inventory lot to consume; must match the beneficial product. */
  readonly lotId?: string;
  /** Crop gate override; defaults to the field's planted crop. */
  readonly cropId?: string;
}

/** Buys and records one beneficial release on a field.
 * Releases do not carry across crop years (winter kill) and expire on spray.
 * Cap counting uses active records only, so a retired six-release season never
 * locks the following season. A matching inventory lot, when present, is
 * consumed exactly once; absent lots leave the legacy cash-only path intact. */
export function releaseBeneficials(
  state: FarmState,
  fieldId: string,
  beneficialId: BeneficialId,
  clock: SimClock,
  options: BeneficialReleaseOptions = {},
): BeneficialResult {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = BENEFICIAL_PROFILES[beneficialId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const cropId = options.cropId ?? field.cropStand?.cropId;
  if (cropId === undefined) return { ok: false, code: 'NO_ACTIVE_CROP' };
  if (!beneficialTargetsCrop(beneficialId, cropId)) {
    return { ok: false, code: 'INCOMPATIBLE_BENEFICIAL' };
  }
  const releases = field.beneficials ?? [];
  const active = releases.filter((release) =>
    isActiveBeneficialRelease(release, clock),
  );
  if (active.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const productId = beneficialInputProductId(beneficialId);
  const lotIndex = state.inventory.findIndex(
    (lot) =>
      lot.productId === productId &&
      (options.lotId === undefined || lot.id === options.lotId),
  );
  const lot = lotIndex >= 0 ? state.inventory[lotIndex] : undefined;
  if (options.lotId !== undefined && lot === undefined) {
    return { ok: false, code: 'INSUFFICIENT_INVENTORY' };
  }
  if (lot !== undefined && !(lot.quantity >= 1)) {
    return { ok: false, code: 'INSUFFICIENT_INVENTORY' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.costCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const taken = state.fields.flatMap(
    (candidate) => candidate.beneficials ?? [],
  );
  const release: BeneficialRelease = {
    id: uniqueBeneficialReleaseId(taken),
    beneficialId,
    releasedYearIndex: clock.yearIndex,
    releasedDay: clock.day,
    untilDay: Math.min(365, clock.day + profile.persistenceDays - 1),
    ...(lot === undefined ? {} : { consumedLotId: lot.id }),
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
  const inventory = consumeBeneficialLot(state.inventory, lotIndex, lot);
  const fields = [...state.fields];
  fields[fieldIndex] = { ...field, beneficials: [...active, release] };
  return {
    ok: true,
    costCents,
    releaseId: release.id,
    ...(lot === undefined ? {} : { lotId: lot.id }),
    state: {
      ...state,
      fields,
      ledger,
      inventory,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}

/** Decrements one persisted beneficial lot by exactly one unit. */
function consumeBeneficialLot(
  inventory: readonly InventoryLotState[],
  lotIndex: number,
  lot: InventoryLotState | undefined,
): readonly InventoryLotState[] {
  if (lot === undefined || lotIndex < 0) return inventory;
  const next = [...inventory];
  next[lotIndex] = { ...lot, quantity: Math.max(0, lot.quantity - 1) };
  return next;
}

/** Provisional-register row backing one organism's efficacy/cost band. */
export function beneficialProvenanceId(beneficialId: BeneficialId): string {
  const registerId: Readonly<Record<BeneficialId, string>> = {
    lady_beetle: 'lady-beetle',
    lacewing: 'lacewing',
    parasitic_wasp: 'parasitic-wasp',
    predatory_mite: 'predatory-mite',
  };
  return `beneficial-${registerId[beneficialId]}-release-band`;
}

/** What a beneficial targets. Every published profile targets pest guilds;
 * disease-targeted beneficials are not published yet. Purpose: lets a surface
 * label a release card as a pest release instead of inventing a target kind. */
export function beneficialTargetKind(
  _beneficialId: BeneficialId,
): 'pest' | 'disease' {
  return 'pest';
}

/** True when the persisted window was clipped at the crop-year boundary. */
export function isBeneficialWindowTruncated(
  release: BeneficialRelease,
): boolean {
  const profile = isBeneficialId(release.beneficialId)
    ? BENEFICIAL_PROFILES[release.beneficialId]
    : undefined;
  if (profile === undefined) return false;
  return release.releasedDay + profile.persistenceDays - 1 > 365;
}

/** Per-field cap summary so a surface can count active releases against the
 * same active-window predicate and constant the handler enforces. */
export function beneficialCapSummary(
  field: FieldState,
  clock: SimClock,
): {
  readonly active: number;
  readonly max: number;
  readonly remaining: number;
} {
  const active = (field.beneficials ?? []).filter((release) =>
    isActiveBeneficialRelease(release, clock),
  ).length;
  return {
    active,
    max: MAX_BENEFICIAL_RELEASES_PER_FIELD,
    remaining: Math.max(0, MAX_BENEFICIAL_RELEASES_PER_FIELD - active),
  };
}

/** The strongest active release on a field (highest efficacy), or undefined
 * when none are active. Purpose: surfaces can name the release carrying the
 * field's suppression instead of leaving overlapping releases unexplained. */
export function strongestBeneficialRelease(
  field: FieldState,
  clock: SimClock,
): {
  readonly id: string;
  readonly beneficialId: string;
  readonly efficacy: number;
  readonly targetPestIds: readonly string[];
} | undefined {
  let best:
    | {
        readonly id: string;
        readonly beneficialId: string;
        readonly efficacy: number;
        readonly targetPestIds: readonly string[];
      }
    | undefined;
  for (const release of (field.beneficials ?? []).filter((candidate) =>
    isActiveBeneficialRelease(candidate, clock),
  )) {
    const profile = isBeneficialId(release.beneficialId)
      ? BENEFICIAL_PROFILES[release.beneficialId]
      : undefined;
    if (profile === undefined) continue;
    if (best === undefined || profile.efficacy > best.efficacy) {
      best = {
        id: release.id,
        beneficialId: release.beneficialId,
        efficacy: profile.efficacy,
        targetPestIds: profile.targetPestIds,
      };
    }
  }
  return best;
}

/** Advisory per-field eligibility for one beneficial, mirroring the handler's
 * gates so a picker can disable incompatible fields with a reason. */
export function beneficialFieldEligibility(
  field: FieldState,
  beneficialId: BeneficialId,
  clock: SimClock,
): {
  readonly eligible: boolean;
  readonly reason?: string;
  readonly cropId?: string;
} {
  if (!isBeneficialId(beneficialId)) {
    return { eligible: false, reason: 'UNKNOWN_PRODUCT' };
  }
  const cropId = field.cropStand?.cropId;
  if (cropId === undefined) {
    return { eligible: false, reason: 'NO_ACTIVE_CROP' };
  }
  if (!beneficialTargetsCrop(beneficialId, cropId)) {
    return { eligible: false, reason: 'INCOMPATIBLE_BENEFICIAL', cropId };
  }
  if (
    beneficialCapSummary(field, clock).remaining <= 0
  ) {
    return { eligible: false, reason: 'RECORD_CAP_EXCEEDED', cropId };
  }
  if (beneficialReleasedToday(field, beneficialId, clock)) {
    return { eligible: false, reason: 'RELEASED_TODAY', cropId };
  }
  return { eligible: true, cropId };
}

/** Agent-facing projection of one field's active releases. Purpose: field
 * status and scouting can disclose release id, targets, days remaining and the
 * same suppression factor settlement uses. Owner: this module; Sync: use the
 * active-window predicate so an expired release never appears. */
export function activeBeneficialReleaseView(
  field: FieldState,
  clock: SimClock,
): readonly {
  readonly id: string;
  readonly beneficialId: string;
  readonly targetPestIds: readonly string[];
  readonly targetKind: 'pest' | 'disease';
  readonly daysRemaining: number;
  readonly untilDay: number;
  readonly windowTruncated: boolean;
  readonly suppression: number;
  readonly provenanceId: string | null;
  readonly provisional: boolean;
  readonly consumedLotId: string | null;
  readonly enablingTool: string;
}[] {
  return (field.beneficials ?? [])
    .filter((release) => isActiveBeneficialRelease(release, clock))
    .map((release) => {
      const profile = isBeneficialId(release.beneficialId)
        ? BENEFICIAL_PROFILES[release.beneficialId]
        : undefined;
      return {
        id: release.id,
        beneficialId: release.beneficialId,
        targetPestIds: profile?.targetPestIds ?? [],
        targetKind: isBeneficialId(release.beneficialId)
          ? beneficialTargetKind(release.beneficialId)
          : ('pest' as const),
        daysRemaining: release.untilDay - clock.day + 1,
        untilDay: release.untilDay,
        windowTruncated: isBeneficialWindowTruncated(release),
        suppression:
          profile === undefined
            ? 1
            : profile.targetPestIds.reduce(
                (factor, pestId) =>
                  Math.min(factor, beneficialSuppression(field, pestId, clock)),
                1,
              ),
        provenanceId:
          isBeneficialId(release.beneficialId)
            ? beneficialProvenanceId(release.beneficialId)
            : null,
        provisional: isBeneficialId(release.beneficialId),
        consumedLotId: release.consumedLotId ?? null,
        enablingTool: 'release_beneficials',
      };
    });
}

/** Damage multiplier from active beneficial releases (1 when none).
 * When `pestId` is supplied, only releases targeting that pest count. */
export function beneficialFieldFactor(
  field: FieldState,
  clock: SimClock,
  pestId?: string,
): number {
  if (pestId !== undefined) return beneficialSuppression(field, pestId, clock);
  const active = (field.beneficials ?? []).filter((release) =>
    isActiveBeneficialRelease(release, clock),
  );
  let strongest = 0;
  for (const release of active) {
    const profile = isBeneficialId(release.beneficialId)
      ? BENEFICIAL_PROFILES[release.beneficialId]
      : undefined;
    if (profile !== undefined)
      strongest = Math.max(strongest, profile.efficacy);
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

/** True when a beneficial targets at least one published guild of the crop.
 * Purpose: the shared crop/pest gate for the field and greenhouse release
 * handlers, so an incompatible paid release is refused before any charge. */
export function beneficialTargetsCrop(
  beneficialId: BeneficialId,
  cropId: string,
): boolean {
  const profile = BENEFICIAL_PROFILES[beneficialId];
  const relevant = new Set(cropRelevantPestIds(cropId));
  return profile.targetPestIds.some((pestId) => relevant.has(pestId));
}

/**
 * One crop-aware suppression path shared by settlement and tool reads: takes
 * the strongest release efficacy among guilds relevant to the crop and
 * returns exactly 1 when the crop has no relevant guild or no active release.
 * `activePestIds`, when supplied, narrows the guilds to the pressure actually
 * present on the field so an unpressured crop never claims a suppression win.
 */
export function cropRelevantBeneficialSuppression(
  field: FieldState,
  cropId: string,
  clock: SimClock,
  activePestIds?: readonly string[],
): number {
  const relevant = new Set(cropRelevantPestIds(cropId));
  if (activePestIds !== undefined) {
    const narrowed = activePestIds.filter((id) => relevant.has(id));
    if (narrowed.length === 0) return 1;
    return narrowed.reduce(
      (factor, pestId) =>
        Math.min(factor, beneficialSuppression(field, pestId, clock)),
      1,
    );
  }
  if (relevant.size === 0) return 1;
  let factor = 1;
  for (const pestId of relevant) {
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
  const active = (field.beneficials ?? []).filter((release) =>
    isActiveBeneficialRelease(release, clock),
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
