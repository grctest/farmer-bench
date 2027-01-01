/**
 * One authority for egg shell-quality and housing-premium pricing. Both the
 * sale settlement (`sellLivestockProduct`) and the observation sale quote read
 * these helpers so a displayed egg quote cannot disagree with the cash path.
 */
import { eggLotContaminationShare } from './food-safety.ts';
import {
  eggPremiumHousingKindForHerd,
  eggPremiumMultiplierFor,
  herdHousingSeams,
} from './housing.ts';
import type { FarmState, HerdState } from './state/types.ts';

/** Bird-weighted mean shell quality (0..100) across active laying batches. */
export function layingShellQualityPct(state: FarmState): number {
  const flocks = state.livestock.flatMap((herd) =>
    (herd.poultryCycle?.batches ?? [])
      .filter((batch) => batch.phase === 'laying' && batch.birdCount > 0)
      .map((batch) => ({
        birds: batch.birdCount,
        shell: batch.shellQualityPct ?? 96,
      })),
  );
  if (flocks.length === 0) return 96;
  const birds = flocks.reduce((sum, flock) => sum + flock.birds, 0);
  return birds > 0
    ? flocks.reduce((sum, flock) => sum + flock.shell * flock.birds, 0) / birds
    : 96;
}

/**
 * Egg shell-quality multiplier from live flock shell quality and persisted
 * floor-egg contamination. The lot grade haircut belongs to the canonical
 * `GRADE_DISCOUNTS` table and is applied once by `settledLotPriceCents`, so a
 * B/C lot is never discounted twice for the same shell signal.
 */
export function eggShellQualityMultiplier(
  state: FarmState,
  lots: readonly FarmState['inventory'][number][] = state.inventory,
): number {
  const flocks = state.livestock.flatMap((herd) =>
    (herd.poultryCycle?.batches ?? [])
      .filter((batch) => batch.phase === 'laying' && batch.birdCount > 0)
      .map((batch) => ({
        birds: batch.birdCount,
        shell: batch.shellQualityPct ?? 96,
      })),
  );
  const flockMultiplier =
    flocks.length === 0
      ? 1
      : Math.max(0.5, Math.min(1, layingShellQualityPct(state) / 100));
  const eggLots = lots.filter(
    (lot) => lot.productId === 'eggs' && lot.quantity > 0,
  );
  if (eggLots.length === 0) return flockMultiplier;
  // Persisted floor-egg contamination floors the price even when a caller grade
  // claims premium: the consumption gate refuses these lots at every alternate
  // outlet, and the cash path must not restore the premium the stamp removes.
  const contaminationFloor = Math.min(
    ...eggLots.map((lot) => 1 - eggLotContaminationShare(lot)),
  );
  return Math.min(
    Math.max(0.25, Math.min(1, flockMultiplier)),
    contaminationFloor,
  );
}

/**
 * Housing egg premium for the herd that produced the eggs. Reads the housing
 * kind's own matrix row so pasture (1.0) is not paid the free-range 1.12.
 */
export function eggHousingPremiumMultiplier(
  state: FarmState,
  herd: HerdState | undefined,
): number {
  if (herd === undefined || herd.speciesId !== 'layer') return 1;
  const kind = eggPremiumHousingKindForHerd(state, herd);
  return herdHousingSeams(kind).housing === 'range'
    ? eggPremiumMultiplierFor(kind)
    : eggPremiumMultiplierFor('confinement');
}

/**
 * Bird-weighted mean shell quality (0..100) across one herd's active laying
 * batches. Purpose: a lot's grade follows the flock that produced it rather
 * than an unrelated barn's shell quality.
 */
export function herdLayingShellQualityPct(herd: HerdState): number {
  const laying = (herd.poultryCycle?.batches ?? []).filter(
    (batch) => batch.phase === 'laying' && batch.birdCount > 0,
  );
  const birds = laying.reduce((total, batch) => total + batch.birdCount, 0);
  return birds > 0
    ? laying.reduce(
        (total, batch) =>
          total + (batch.shellQualityPct ?? 96) * batch.birdCount,
        0,
      ) / birds
    : 96;
}

/**
 * Settled shell grade label for one egg collection from one herd (A/B or
 * range A). Purpose: one authority shared by manual `collect`, the automated
 * `egg_collector` lot and observation quotes so a lot's label cannot disagree
 * with the flock's shell quality and housing. Owner: egg pricing; Sync: shell
 * <80 is the published shell alert threshold; the range label follows
 * `herdHousingSeams` on the facility kind.
 */
export function eggGradeForHerd(state: FarmState, herd: HerdState): string {
  if (herdLayingShellQualityPct(herd) < 80) return 'B';
  const kind = eggPremiumHousingKindForHerd(state, herd);
  return herdHousingSeams(kind).housing === 'range' ? 'free-range A' : 'A';
}
