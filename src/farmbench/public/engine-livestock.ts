/** Generated public engine facet: livestock. */
// @lat: [[api-barrels#API barrels#Engine facets#Core runtime facet]]

/** Fish-pond enterprise helpers re-exported for agent tooling and tests. */
export type {
  AnimalEnterpriseResult,
  AquacultureState,
  FishPondState,
} from '../engine/animal-enterprises.ts';
export {
  aerateFishPond,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  FINGERLING_COST_CENTS,
  FISH_CENTS_PER_LB,
  FISH_DAILY_MORTALITY_RATE,
  FISH_FEED_CENTS_PER_FINGERLING,
  FISH_GRADE_MULTIPLIER,
  FISH_GRADE_MULTIPLIERS,
  FISH_GROWTH_DAYS,
  FISH_LB_PER_FINGERLING,
  fishGrade,
  fishPondStatus,
  fishProvisionalPrice,
  harvestFishPond,
  MAX_FINGERLINGS_PER_ACRE,
  MAX_FISH_PONDS,
  POND_AERATE_COST_CENTS,
  POND_CARE_COST_CENTS,
  POND_DISEASE_ALERT_PCT,
  POND_MASS_MORTALITY_SHARE,
  POND_MORTALITY_DISPOSAL_CENTS_PER_FISH,
  POND_OXYGEN_ALERT_PCT,
  POND_REPAIR_CENTS_PER_POINT,
  POND_RESIDUE_LB_PER_FISH,
  POND_TREAT_COST_CENTS,
  POND_WATER_L_PER_ACRE_DAY,
  pondDiseasePressure,
  pondOxygenPct,
  repairFishPond,
  sellFish,
  stockFishPond,
  treatFishPond,
} from '../engine/animal-enterprises.ts';
export { colonyDisposalGrade } from '../engine/apiary-quality.ts';
export type { ColonyRemovalResult, ColonyState } from '../engine/bees.ts';
export {
  disposeColony,
  pollinationContribution,
  sellHiveColony,
  updateColony,
} from '../engine/bees.ts';
/** Fish-lien and pond-structure helpers for the lender and scoring seams. */
export { fishLienSaleGuard } from '../engine/lender.ts';
export type { LivestockGroup, LivestockUpdate } from '../engine/livestock.ts';
export { productionEstimate, updateLivestock } from '../engine/livestock.ts';
export {
  COLD_DANGER_WINDCHILL_C,
  coldStressIndex,
  HEAT_DANGER_THI,
  heatStressIndex,
  stressIsDangerous,
} from '../engine/livestock-depth.ts';
export {
  heatFertilityFactor,
  heatIntakeFactor,
} from '../engine/livestock-ration.ts';
export { pondStructureConditionCents } from '../engine/scoring.ts';
/** Guardian-dog handling seam published by `get_owner_status`. */
export type { GuardianDogDisposition } from '../engine/wellbeing-system.ts';
export {
  GUARDIAN_DOG_BITE_BASE_PROBABILITY,
  GUARDIAN_DOG_BITE_LIABILITY_CENTS,
  GUARDIAN_DOG_DISPOSITION_MULTIPLIER,
  GUARDIAN_DOG_LIABILITY_CAP_CENTS,
  guardianDogBiteProbability,
  guardianDogDisposition,
  guardianDogLiabilityCents,
  postGuardianDogLiability,
} from '../engine/wellbeing-system.ts';
