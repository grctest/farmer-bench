# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` -> `#heatFactorForHerd` -> live in `src/farmbench/engine/livestock-tick.ts` | source-verified |
| Heat recovery share | `SPECIES_HEAT_RECOVERY_SHARE.broiler = 0.35` | source-verified |
| Heat -> gain | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick`: gain = `feedConversionGainKg(feedConsumedKg/head, growthRatio)` capped by `cohortGrowthPotentialKg`; lower intake from heat lowers gain and therefore sale weight | source-verified |
| Heat -> mortality | `thermalMortality` input to `settleMortality` (`livestock-tick-helpers.ts#settleMortality`) | source-verified |
| Forewarning | `src/farmbench/engine/observe-alerts.ts` publishes poultry flock readout and weather alerts; `poultryFlockObservation` is called live | source-verified |

## Findings

None new. Unlike the layer egg multiplier, broiler weight gain is intake-driven, so heat is consequential for the carcass, not cosmetic.
