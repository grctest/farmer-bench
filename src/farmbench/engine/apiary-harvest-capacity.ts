// @lat: [[enterprise-economics#Enterprise economics#Apiary quality]]
/** Extraction/storage capacity preview shared by the harvest ticket and its quote. */

import {
  DEFAULT_EXTRACTION_CAPACITY_KG,
  DEFAULT_STORAGE_CAPACITY_KG,
  harvestCapacity,
} from './apiary-quality.ts';
import { activePollinationContractColonyIds } from './bees.ts';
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
 * both call this instead of re-deriving booked/default capacity.
 */
export function harvestCapacityPreview(
  state: FarmState,
): HarvestCapacityPreview {
  const rentedColonyIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    state.clock.yearIndex,
    state.clock.day,
  );
  const harvestableApiary = state.apiary.filter(
    (entry) => !rentedColonyIds.has(entry.colony.id),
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
  const gates = harvestCapacity({
    honeyKg: totalHoneyKg,
    bookedExtractionKg:
      bookedExtractionKg +
      (unbookedCount > 0 ? DEFAULT_EXTRACTION_CAPACITY_KG : 0),
    bookedStorageKg:
      bookedStorageKg + (unbookedCount > 0 ? DEFAULT_STORAGE_CAPACITY_KG : 0),
  });
  return { rentedColonyIds, harvestableApiary, totalHoneyKg, gates };
}
