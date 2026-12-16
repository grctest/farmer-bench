/** Generated public engine facet: livestock. */
// @lat: [[api-barrels#API barrels#Engine facets#Core runtime facet]]
export type { ColonyState } from '../engine/bees.ts';
export { pollinationContribution, updateColony } from '../engine/bees.ts';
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
