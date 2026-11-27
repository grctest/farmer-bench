/**
 * One-writer herd value and provenance seam.
 *
 * Every outlet that takes live head out of a herd writes the book value down
 * proportionally here. Zero head always carries zero value, and batch/cohort
 * counts follow the same remaining head so a partial delivery cannot leave a
 * phantom batch behind.
 */
import { weanedHeadPremiumCents } from './livestock-growth.ts';
import type { HerdState } from './state/herd-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';

declare module './state/herd-state.ts' {
  interface HerdState {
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

// @lat: [[v6-remediation#Settlement trust boundaries]]
/**
 * Removes live head and writes `valueCents` down in the same step. The fine is
 * proportional, capped at book value, and forced to zero at zero head; a
 * broken balance is rejected instead of silently minting or destroying value.
 */
export function removeHeadAndValue(
  herd: HerdState,
  requestedHead: number,
): HeadValueRemoval {
  if (!Number.isSafeInteger(requestedHead) || requestedHead < 0) {
    throw new RangeError('head removal must be a non-negative integer');
  }
  if (!Number.isSafeInteger(herd.head) || herd.head < 0) {
    throw new RangeError('herd head is invalid');
  }
  if (requestedHead === 0) {
    return { herd, headRemoved: 0, valueRemovedCents: 0 };
  }
  const headRemoved = Math.min(requestedHead, herd.head);
  const startingValue = Math.max(0, herd.valueCents);
  const proportional = Math.round((startingValue * headRemoved) / herd.head);
  const valueRemovedCents =
    headRemoved >= herd.head
      ? startingValue
      : Math.min(startingValue, Math.max(0, proportional));
  const remainingHead = herd.head - headRemoved;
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
  return {
    herd: {
      ...updated,
      head: remainingHead,
      valueCents: remainingValueCents,
      ...(remainingHead === 0
        ? {
            cohorts: [],
            individuals: [] as NonNullable<HerdState['individuals']>,
          }
        : {}),
    },
    headRemoved,
    valueRemovedCents,
  };
}

/**
 * NAV basis for a herd with weaned young stock: book value plus the one
 * published weaned-head premium, so readouts and sales cannot invent a second
 * valuation path.
 */
export function weanedHerdNavCents(herd: HerdState): number {
  const weanedHead =
    Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead as number) > 0
      ? Math.min(herd.head, herd.weanedHead as number)
      : 0;
  return (
    Math.max(0, herd.valueCents) +
    weanedHeadPremiumCents(herd.speciesId, weanedHead)
  );
}

/** Mortality path uses the same one-writer value reduction. */
export function applyMortalityWriteDown(
  herd: HerdState,
  headLost: number,
): HerdState {
  return removeHeadAndValue(herd, headLost).herd;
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
