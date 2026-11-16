/** Estimates crop-stand value from its production potential and applicable prices. */
import { FLOOR_PRICED_SEED_COST_SHARE } from '../catalog/economics.ts';
import type { CropStand } from './phenology.ts';

/** Shared provisional harvest cost rate constant used across crop valuation calculations. */
export const PROVISIONAL_HARVEST_COST_RATE = 0.2;
/** Single-sourced 10%-of-gross fallback; alias kept for existing importers. */
export const PROVISIONAL_SEED_COST_SHARE = FLOOR_PRICED_SEED_COST_SHARE;
/** Shared provisional growing crop haircut constant used across crop valuation calculations. */
export const PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85;

/** Calculates the seed expense for a provisional crop planting plan. */
export function provisionalCropSeedCostCents(input: {
  readonly annualYieldPerAcre: number;
  readonly referencePriceCentsPerUnit: number;
  readonly acres: number;
  readonly populationFactor: number;
}): number {
  const costCents = Math.round(
    input.annualYieldPerAcre *
      input.referencePriceCentsPerUnit *
      input.acres *
      input.populationFactor *
      PROVISIONAL_SEED_COST_SHARE,
  );
  if (!Number.isSafeInteger(costCents) || costCents < 0) {
    throw new RangeError('provisional crop seed cost is invalid');
  }
  return costCents;
}

// @lat: [[crop-operations#Crop operations#Valuation and moisture]]
/** Estimates the current asset value of planted crops that have not yet been harvested. */
export function growingCropValueCents(stand: CropStand, acres: number): number {
  if (stand.stage === 'failed') return 0;
  const terms = requireValuation(stand);
  if (terms.kind !== 'annual') {
    return 0;
  }
  const progress = Math.min(1, stand.gddAccrued / stand.gddTarget);
  const netPrice = Math.max(
    0,
    terms.referencePriceCentsPerUnit - terms.harvestCostCentsPerUnit,
  );
  const biologicalYieldPerAcre =
    stand.biologicalYieldPerAcre ??
    stand.yieldPotentialPerAcre * stand.cumulativeQuality * progress;
  return Math.round(
    biologicalYieldPerAcre *
      acres *
      netPrice *
      PROVISIONAL_GROWING_CROP_HAIRCUT,
  );
}

/** Values established perennial crops for farm asset calculations. */
export function perennialStandValueCents(
  stand: CropStand,
  acres: number,
  currentYearIndex: number,
): number {
  const terms = requireValuation(stand);
  if (terms.kind !== 'perennial') {
    return 0;
  }
  const remainingLife = Math.max(
    0,
    terms.standLifeYears - (currentYearIndex - stand.plantingYear),
  );
  const netPrice = Math.max(
    0,
    terms.referencePriceCentsPerUnit - terms.harvestCostCentsPerUnit,
  );
  const annualNetReturnPerAcre = Math.round(
    stand.yieldPotentialPerAcre *
      terms.expectedCutsPerYear *
      netPrice *
      stand.cumulativeQuality,
  );
  const valuePerAcre = Math.min(
    terms.establishmentCostCentsPerAcre,
    Math.round(annualNetReturnPerAcre * remainingLife * 0.5),
  );
  return valuePerAcre * acres;
}

/** Returns a crop valuation or throws when the requested valuation is unavailable. */
function requireValuation(stand: CropStand) {
  if (stand.valuation === undefined) {
    throw new TypeError(`crop stand ${stand.cropId} has no valuation terms`);
  }
  return stand.valuation;
}
