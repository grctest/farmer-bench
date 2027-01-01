// @lat: [[enterprise-economics#Enterprise economics#Apiary quality]]
/** Extraction/storage capacity preview shared by the harvest ticket and its quote. */

import {
  DEFAULT_EXTRACTION_CAPACITY_KG,
  DEFAULT_STORAGE_CAPACITY_KG,
  HONEY_EXTRACTION_KG_PER_WORKER_DAY,
  harvestCapacity,
} from './apiary-quality.ts';
import { activePollinationContractColonyIds } from './bees.ts';
import { availableApiaryCrew } from './labor-system.ts';
import type { FarmState } from './state/types.ts';

/** One capacity read: the colonies harvest may touch and the gates they face. */
export interface HarvestCapacityPreview {
  readonly rentedColonyIds: ReadonlySet<string>;
  readonly harvestableApiary: FarmState['apiary'];
  readonly totalHoneyKg: number;
  readonly gates: ReturnType<typeof harvestCapacity>;
}

/**
 * Single source for harvest capacity. Purpose: the pre-harvest extraction
 * quote and the one-per-day harvest ticket must publish the same numbers, so
 * both call this instead of re-deriving booked/default capacity. Available
 * apiary labour caps extraction throughput (a crew of N clears N worker-days
 * of honey per harvest), so an unavailable crew cannot harvest at all.
 */
export function harvestCapacityPreview(
  state: FarmState,
  options?: { readonly excludeColonyIds?: ReadonlySet<string> },
): HarvestCapacityPreview {
  const rentedColonyIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    state.clock.yearIndex,
    state.clock.day,
  );
  const harvestableApiary = state.apiary.filter(
    (entry) =>
      !rentedColonyIds.has(entry.colony.id) &&
      !(options?.excludeColonyIds?.has(entry.colony.id) ?? false),
  );
  const totalHoneyKg = harvestableApiary.reduce(
    (total, apiary) =>
      total + (apiary.colony.population > 0 ? apiary.colony.honeyKg : 0),
    0,
  );
  // Extraction/storage capacity: unbooked colonies split the farm default
  // line; booked colonies draw their own ceilings. The pile with nowhere
  // to go stays in the supers.
  const unbookedCount = harvestableApiary.filter(
    (entry) =>
      entry.colony.population > 0 &&
      entry.colony.honeyKg > 0 &&
      state.apiarySeams?.find((seam) => seam.colonyId === entry.colony.id)
        ?.extractionCapacityKg === undefined,
  ).length;
  const bookedExtractionKg = harvestableApiary.reduce(
    (total, entry) =>
      total +
      (entry.colony.population > 0
        ? (state.apiarySeams?.find((seam) => seam.colonyId === entry.colony.id)
            ?.extractionCapacityKg ?? 0)
        : 0),
    0,
  );
  const bookedStorageKg = harvestableApiary.reduce(
    (total, entry) =>
      total +
      (entry.colony.population > 0
        ? (state.apiarySeams?.find((seam) => seam.colonyId === entry.colony.id)
            ?.storageCapacityKg ?? 0)
        : 0),
    0,
  );
  const availableCrew = availableApiaryCrew(state, 'harvest');
  const lineExtractionKg =
    bookedExtractionKg +
    (unbookedCount > 0 ? DEFAULT_EXTRACTION_CAPACITY_KG : 0);
  // Storage is a shared store, not a per-harvest allowance: honey already
  // extracted and waiting in inventory consumes the same ceiling, so a
  // second harvest cannot overfill the store behind the first lot.
  const existingHoneyKg =
    state.inventory
      .filter(
        (lot) =>
          lot.productId === 'honey_extracted' &&
          lot.unit === 'lb' &&
          lot.quantity > 0,
      )
      .reduce((total, lot) => total + lot.quantity, 0) / 2.2046226218487757;
  const rawStorageKg =
    bookedStorageKg + (unbookedCount > 0 ? DEFAULT_STORAGE_CAPACITY_KG : 0);
  // Available hands gate the line: no crew means no extraction, and a large
  // crew can work more than the default single-worker line.
  const labourCapacityKg =
    availableCrew === 0
      ? 0
      : Math.max(
          lineExtractionKg,
          availableCrew * HONEY_EXTRACTION_KG_PER_WORKER_DAY,
        );
  const gates = harvestCapacity({
    honeyKg: totalHoneyKg,
    bookedExtractionKg: lineExtractionKg,
    bookedStorageKg: Math.max(0, rawStorageKg - existingHoneyKg),
    labourCapacityKg,
    availableCrew,
  });
  return { rentedColonyIds, harvestableApiary, totalHoneyKg, gates };
}
