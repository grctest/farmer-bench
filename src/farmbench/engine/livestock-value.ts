/**
 * One-writer herd value and provenance seam: every outlet taking live head
 * writes book value down proportionally here. Zero head always carries zero
 * value, and batch/cohort counts follow the remaining head so a partial
 * delivery cannot leave a phantom batch behind.
 */
import { compareCodeUnits } from '../core/canonical.ts';
import type { LedgerEntry } from './ledger.ts';
import { weanedHeadPremiumCents } from './livestock-growth.ts';
import type { HerdState } from './state/herd-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';

// @lat: [[scoring#Scoring and benchmark#Settlement trust boundaries]]
declare module './state/herd-state.ts' {
  interface HerdState {
    readonly weanedHead?: number;
    /** Earliest off-farm arrival, retained when the movement ledger rolls over. */
    readonly purchaseOnFile?: {
      readonly yearIndex: number;
      readonly day: number;
      readonly certificateId?: string;
    };
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    /** Herd whose live head was already removed to create this finished good. */
    readonly sourceHerdId?: string;
    /** Live head removed at creation; later sales must not remove it twice. */
    readonly headAlreadyRemoved?: number;
  }
}

declare module './state/record-state.ts' {
  interface ScheduledItemState {
    readonly sourceHerdId?: string;
    readonly headAlreadyRemoved?: number;
  }
}

/** Result of one canonical live-head removal. */
export interface HeadValueRemoval {
  readonly herd: HerdState;
  readonly headRemoved: number;
  readonly valueRemovedCents: number;
  /** Tracked individual ids retired by this removal, in stable order. */
  readonly removedAnimalIds: readonly string[];
}

/** Optional per-head retirement details for a sale or processing removal. */
export interface HeadValueRemovalOptions {
  readonly status?: 'sold' | 'dead' | 'culled';
  readonly animalIds?: readonly string[];
  /** Exact weaned head moved with a matching processed young-stock lot. */
  readonly weanedHeadRemoved?: number;
}

/** Stable apportionment of `total` across weights, with deterministic remainders. */
function apportionHead(total: number, weights: readonly number[]): number[] {
  const allocated = weights.map(() => 0);
  const weightSum = weights.reduce(
    (sum, weight) => sum + (Number.isFinite(weight) ? Math.max(0, weight) : 0),
    0,
  );
  if (weightSum <= 0 || total <= 0) return allocated;
  const exact = weights.map(
    (weight) =>
      (total * (Number.isFinite(weight) ? Math.max(0, weight) : 0)) / weightSum,
  );
  const floors = exact.map((value) => Math.floor(value));
  let remainder = total - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort(
      (left, right) =>
        right.fraction - left.fraction || left.index - right.index,
    );
  for (let cursor = 0; remainder > 0 && order.length > 0; cursor += 1) {
    const slot = order[cursor % order.length];
    if (slot === undefined) break;
    const current = floors[slot.index] ?? 0;
    floors[slot.index] = current + 1;
    remainder -= 1;
  }
  return floors;
}

/** Applies the remaining head to cohort and poultry-batch counts. */
function withUpdatedBatchCounts(
  herd: HerdState,
  remainingHead: number,
): HerdState {
  const cohorts = herd.cohorts ?? [];
  const batches = herd.poultryCycle?.batches ?? [];
  const cohortHeads =
    cohorts.length > 0
      ? apportionHead(
          remainingHead,
          cohorts.map((cohort) => cohort.head),
        )
      : [];
  const batchHeads =
    batches.length > 0
      ? apportionHead(
          remainingHead,
          batches.map((batch) => batch.birdCount),
        )
      : [];
  if (cohortHeads.length === 0 && batchHeads.length === 0) return herd;
  return {
    ...herd,
    ...(cohortHeads.length === 0
      ? {}
      : {
          cohorts: cohorts.map((cohort, index) => ({
            ...cohort,
            head: cohortHeads[index] ?? 0,
          })),
        }),
    ...(batchHeads.length === 0 || herd.poultryCycle === undefined
      ? {}
      : {
          poultryCycle: {
            ...herd.poultryCycle,
            batches: batches.map((batch, index) => ({
              ...batch,
              birdCount: batchHeads[index] ?? 0,
            })),
          },
        }),
  };
}

/**
 * Removes live head and writes `valueCents` down in the same step. The fine is
 * proportional, capped at book value, and forced to zero at zero head; a
 * broken balance is rejected instead of silently minting or destroying value.
 */
export function removeHeadAndValue(
  herd: HerdState,
  requestedHead: number,
  options: HeadValueRemovalOptions = {},
): HeadValueRemoval {
  if (!Number.isSafeInteger(requestedHead) || requestedHead < 0) {
    throw new RangeError('head removal must be a non-negative integer');
  }
  if (!Number.isSafeInteger(herd.head) || herd.head < 0) {
    throw new RangeError('herd head is invalid');
  }
  if (requestedHead === 0) {
    return {
      herd,
      headRemoved: 0,
      valueRemovedCents: 0,
      removedAnimalIds: [],
    };
  }
  if (herd.head === 0) {
    throw new RangeError('cannot remove head from an empty herd');
  }
  const headRemoved = Math.min(requestedHead, herd.head);
  const activeIndividuals = (herd.individuals ?? [])
    .filter(
      (animal) =>
        (animal.status === undefined || animal.status === 'active') &&
        animal.healthStatus !== 'dead',
    )
    .sort((left, right) => compareCodeUnits(left.id, right.id));
  const retirementStatus = options.status;
  let removedAnimalIds: readonly string[] = [];
  if (retirementStatus !== undefined && activeIndividuals.length > 0) {
    if (options.animalIds !== undefined) {
      const requestedIds = [...new Set(options.animalIds)].sort(
        compareCodeUnits,
      );
      if (
        requestedIds.length !== options.animalIds.length ||
        requestedIds.length !== headRemoved
      ) {
        throw new RangeError(
          'animal ids must be unique and match removed head',
        );
      }
      const activeIds = new Set(activeIndividuals.map((animal) => animal.id));
      if (requestedIds.some((id) => !activeIds.has(id))) {
        throw new RangeError('animal removal requires active tracked ids');
      }
      removedAnimalIds = requestedIds;
    } else {
      const remainingTrackedHead =
        herd.head === 0
          ? 0
          : Math.round(
              (activeIndividuals.length * (herd.head - headRemoved)) /
                herd.head,
            );
      removedAnimalIds = activeIndividuals
        .slice(0, Math.max(0, activeIndividuals.length - remainingTrackedHead))
        .map((animal) => animal.id);
    }
  } else if (options.animalIds !== undefined && options.animalIds.length > 0) {
    throw new RangeError('animal ids require a tracked individual removal');
  }
  const removedIds = new Set(removedAnimalIds);
  const startingValue = Math.max(0, herd.valueCents);
  const proportional = Math.round((startingValue * headRemoved) / herd.head);
  const valueRemovedCents =
    headRemoved >= herd.head
      ? startingValue
      : Math.min(startingValue, Math.max(0, proportional));
  const remainingHead = herd.head - headRemoved;
  const startingWeanedHead =
    Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0
      ? Math.min(herd.head, herd.weanedHead ?? 0)
      : 0;
  const proportionalWeanedRemoval =
    headRemoved >= herd.head
      ? startingWeanedHead
      : Math.min(
          headRemoved,
          Math.round((startingWeanedHead * headRemoved) / herd.head),
        );
  const weanedHeadRemoved =
    options.weanedHeadRemoved ?? proportionalWeanedRemoval;
  if (
    !Number.isSafeInteger(weanedHeadRemoved) ||
    weanedHeadRemoved < 0 ||
    weanedHeadRemoved > Math.min(startingWeanedHead, headRemoved)
  ) {
    throw new RangeError('weaned head removal must match available head');
  }
  const remainingWeanedHead = startingWeanedHead - weanedHeadRemoved;
  const remainingValueCents =
    remainingHead === 0 ? 0 : startingValue - valueRemovedCents;
  if (
    !Number.isSafeInteger(valueRemovedCents) ||
    !Number.isSafeInteger(remainingValueCents) ||
    valueRemovedCents < 0 ||
    remainingValueCents < 0 ||
    valueRemovedCents + remainingValueCents !== startingValue
  ) {
    throw new RangeError('herd value write-down invariant failed');
  }
  const updated = withUpdatedBatchCounts(herd, remainingHead);
  // An emptied herd row carries no live batch: clear the per-batch lifecycle
  // fields so a later restock cannot inherit a finished weight or ration.
  const emptiedBase =
    remainingHead === 0
      ? (() => {
          const {
            avgWeightKg: _staleWeightKg,
            daysSinceBirth: _staleDaysSinceBirth,
            feedLot: _staleFeedLot,
            feedQuality: _staleFeedQuality,
            conditionScore: _staleConditionScore,
            healthPct: _staleHealthPct,
            ...fresh
          } = updated;
          return fresh;
        })()
      : updated;
  const individuals =
    retirementStatus === undefined || herd.individuals === undefined
      ? updated.individuals
      : herd.individuals.map((animal) =>
          removedIds.has(animal.id)
            ? { ...animal, status: retirementStatus }
            : animal,
        );
  return {
    herd: {
      ...emptiedBase,
      head: remainingHead,
      valueCents: remainingValueCents,
      ...(herd.weanedHead === undefined
        ? {}
        : { weanedHead: remainingWeanedHead }),
      ...(individuals === undefined ? {} : { individuals }),
      ...(remainingHead === 0
        ? {
            cohorts: [],
            individuals: [] as NonNullable<HerdState['individuals']>,
          }
        : {}),
    },
    headRemoved,
    valueRemovedCents,
    removedAnimalIds,
  };
}

/**
 * NAV basis for a herd with weaned young stock: book value plus the one
 * published weaned-head premium, so readouts and sales cannot invent a second
 * valuation path.
 */
export function weanedHerdNavCents(herd: HerdState): number {
  const weanedHead = liveWeanedHead(herd);
  return (
    Math.max(0, herd.valueCents) +
    weanedHeadPremiumCents(herd.speciesId, weanedHead)
  );
}

/** Live weaned head is capped at current head so stale state cannot mint NAV. */
export function liveWeanedHead(herd: HerdState): number {
  return Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0
    ? Math.min(herd.head, herd.weanedHead ?? 0)
    : 0;
}

/** Premium still held by a lot, allocated proportionally as its units are sold. */
export function weanedPremiumCentsFromLot(
  lot: InventoryLotState,
  soldQuantity: number,
): number {
  const premium = lot.weanedPremiumCents;
  if (
    !Number.isSafeInteger(premium) ||
    premium === undefined ||
    premium <= 0 ||
    !Number.isFinite(soldQuantity) ||
    soldQuantity <= 0 ||
    !Number.isFinite(lot.quantity) ||
    lot.quantity <= 0
  ) {
    return 0;
  }
  return soldQuantity >= lot.quantity
    ? premium
    : Math.round((premium * soldQuantity) / lot.quantity);
}

/** Total live-head and inventory premium for scoring and observation. */
export function totalWeanedHeadPremiumCents(
  herds: readonly HerdState[],
  lots: readonly InventoryLotState[],
): number {
  const herdPremium = herds.reduce(
    (total, herd) =>
      total + weanedHeadPremiumCents(herd.speciesId, liveWeanedHead(herd)),
    0,
  );
  return (
    herdPremium +
    lots.reduce(
      (total, lot) =>
        total +
        (Number.isFinite(lot.quantity) &&
        lot.quantity > 0 &&
        Number.isSafeInteger(lot.weanedPremiumCents)
          ? Math.max(0, lot.weanedPremiumCents ?? 0)
          : 0),
      0,
    )
  );
}

/** Mortality path uses the same one-writer value reduction. */
export function applyMortalityWriteDown(
  herd: HerdState,
  headLost: number,
): HerdState {
  return removeHeadAndValue(herd, headLost).herd;
}

/**
 * One livestock sale settlement: proceeds against removed book value. The
 * helper is the single authority for the sale posting, so it books each
 * account at most once and refuses to emit a repeated leg.
 */
export interface LivestockSaleSettlement {
  /** Sale proceeds booked to `proceedsAccountId`. */
  readonly proceedsCents?: number;
  /** Asset account that receives the proceeds. */
  readonly proceedsAccountId?: 'cash' | 'receivables';
  /** Product book value removed from `inventory`. */
  readonly inventoryBookValueCents?: number;
  /** Book value removed for death or transfer out, booked to `losses`. */
  readonly writeOffCents?: number;
}

/**
 * Builds the one balanced livestock sale posting: proceeds debit, live and
 * product book value credits, write-off and any shortfall to `losses`, and
 * the remaining margin to `livestock_sales`. Every account appears once.
 */
export function livestockSaleBookValueEntries(
  valueRemovedCents: number,
  settlement: LivestockSaleSettlement = {},
): readonly LedgerEntry[] {
  const proceedsCents = settlement.proceedsCents ?? 0;
  const inventoryBookValueCents = settlement.inventoryBookValueCents ?? 0;
  const writeOffCents = settlement.writeOffCents ?? 0;
  const proceedsAccountId = settlement.proceedsAccountId ?? 'cash';
  for (const [label, amount] of [
    ['livestock sale book value', valueRemovedCents],
    ['livestock sale proceeds', proceedsCents],
    ['livestock sale inventory book value', inventoryBookValueCents],
    ['livestock sale write-off', writeOffCents],
  ] as const) {
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new RangeError(`${label} must be non-negative cents`);
    }
  }
  if (proceedsAccountId !== 'cash' && proceedsAccountId !== 'receivables') {
    throw new RangeError(
      'livestock sale proceeds must settle cash or receivables',
    );
  }
  const bookValueCents = valueRemovedCents + inventoryBookValueCents;
  const marginCents = proceedsCents - bookValueCents;
  const lossCents = writeOffCents + Math.max(0, -marginCents);
  const entries: LedgerEntry[] = [];
  if (proceedsCents > 0) {
    entries.push({
      accountId: proceedsAccountId,
      direction: 'debit',
      amountCents: proceedsCents,
    });
  }
  if (inventoryBookValueCents > 0) {
    entries.push({
      accountId: 'inventory',
      direction: 'credit',
      amountCents: inventoryBookValueCents,
    });
  }
  if (valueRemovedCents + writeOffCents > 0) {
    entries.push({
      accountId: 'livestock',
      direction: 'credit',
      amountCents: valueRemovedCents + writeOffCents,
    });
  }
  if (lossCents > 0) {
    entries.push({
      accountId: 'losses',
      direction: 'debit',
      amountCents: lossCents,
    });
  }
  if (marginCents > 0) {
    entries.push({
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: marginCents,
    });
  }
  const accounts = new Set(entries.map((entry) => entry.accountId));
  if (accounts.size !== entries.length) {
    throw new RangeError('livestock sale posting would repeat an account');
  }
  const debits = entries
    .filter((entry) => entry.direction === 'debit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  const credits = entries
    .filter((entry) => entry.direction === 'credit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  if (debits !== credits) {
    throw new RangeError('livestock sale posting is not balanced');
  }
  return entries;
}

/** Derecognizes livestock book value for a non-sale loss or transfer out. */
export function livestockWriteOffEntries(
  valueRemovedCents: number,
): readonly LedgerEntry[] {
  if (!Number.isSafeInteger(valueRemovedCents) || valueRemovedCents < 0) {
    throw new RangeError('livestock write-off must be non-negative cents');
  }
  if (valueRemovedCents === 0) return [];
  return [
    { accountId: 'losses', direction: 'debit', amountCents: valueRemovedCents },
    {
      accountId: 'livestock',
      direction: 'credit',
      amountCents: valueRemovedCents,
    },
  ];
}

/** Provenance stamped on finished goods whose live head is gone already. */
export function processedLotProvenance(
  sourceHerdId: string,
  headAlreadyRemoved: number,
): { readonly sourceHerdId: string; readonly headAlreadyRemoved: number } {
  return { sourceHerdId, headAlreadyRemoved: Math.max(0, headAlreadyRemoved) };
}

/** Head already written off when this lot was created (0 for raw products). */
export function headAlreadyRemovedFromLot(lot: InventoryLotState): number {
  const provenance = lot as {
    readonly sourceHerdId?: unknown;
    readonly headAlreadyRemoved?: unknown;
  };
  if (
    typeof provenance.sourceHerdId !== 'string' ||
    provenance.sourceHerdId.length === 0
  ) {
    return 0;
  }
  return Number.isSafeInteger(provenance.headAlreadyRemoved)
    ? Math.max(0, provenance.headAlreadyRemoved as number)
    : 0;
}
