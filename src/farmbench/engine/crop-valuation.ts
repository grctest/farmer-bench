/** Estimates crop-stand value from its production potential and applicable prices. */
import { FLOOR_PRICED_SEED_COST_SHARE } from '../catalog/economics.ts';
import type { CropStand } from './phenology.ts';

/**
 * Provisional harvest-cost share of gross crop value (0.2, unitless).
 * Owner: engine/crop-valuation.ts. Sync: provisional until calibrated; keep
 * distinct from PROVISIONAL_SEED_COST_SHARE and the catalog economics rates.
 * Economic-calibration gap (F-CORN-04/F-SOY-02/F-OATS-04): a profitable
 * dual-role baseline needs authoritative fixed-cost/yield inputs (USDA NASS
 * yields, ISU Extension / USDA ERS costs, USDA AMS spot + local basis); the
 * committed reference year is unprofitable on seeds 1-3 under current
 * calibration. Do not retune this rate to force profitability.
 */
export const PROVISIONAL_HARVEST_COST_RATE = 0.2;
/** Single-sourced 10%-of-gross fallback; alias kept for existing importers. */
export const PROVISIONAL_SEED_COST_SHARE = FLOOR_PRICED_SEED_COST_SHARE;
/**
 * Published standing-crop liquidation haircut (0.85).
 * Owner: engine/scoring.ts FORCED_LIQUIDATION_HAIRCUTS.growing. Kept here only
 * as an alias for importers; growingCropValueCents reports the unhaircut mark.
 */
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
  const currentCutValue = Math.round(biologicalYieldPerAcre * acres * netPrice);
  // Purpose: a repeat-cut flower stand still owns every uncut cycle of its
  // annual plan, so its liquidation mark is the current cut scaled by cuts
  // remaining, not a single per-cut crop. Owner: crop valuation. Sync: the
  // counter and plan come from the persisted flowerCutting ledger only.
  if (stand.flowerCutting === undefined) return currentCutValue;
  const remainingCuts = Math.max(
    0,
    stand.flowerCutting.expectedCutsPerYear - stand.flowerCutting.cutsThisYear,
  );
  return Math.round(currentCutValue * remainingCuts);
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
