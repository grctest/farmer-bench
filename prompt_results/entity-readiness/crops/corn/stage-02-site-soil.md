# Stage 2 — Site and soil: best and worst ground

**Outcome:** fully functional (source-verified); no new finding. Corn has no stone-lifter
dock by design, so the "stone ceiling" leg applies to root/small-grain crops rather than
corn, and compaction, pH, trafficability, frost-pocket and hail swath all reach the corn
decision path.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Soil-class ceiling multiplier read at planting and published | source-verified | `engine/soil-grading.ts#soilClassYieldMultiplier`; `engine/crop-completion.ts` (`soilClassMultiplier`); `engine/observe-views.ts` (soilClassMultiplier observation) | pass |
| `phQualityFactor` folded into the daily nutrient quality channel | source-verified | `engine/soil.ts#phQualityFactor`; `engine/agronomy.ts` (`nutrientQuality * phQualityFactor`) | pass |
| `isTrafficable` + `soilTrafficabilityReason` block plant/harvest unless `trafficOverride` | source-verified | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `tools/registry-work-order-planting.ts`; `tools/harvest-gates.ts#harvestGateOutcome` | pass |
| Field compaction penalises the daily physical quality channel | source-verified | `engine/agronomy.ts` (`1 - 0.2 * settledTillage.compaction`); `engine/observe-views.ts#compactionYieldFactor` readout | pass |
| Stone penalty: `isStoneSensitiveCrop` covers potato, sugar beet, dry bean, small grains, pumpkin, oilseeds — not corn | source-verified | `engine/soil-grading.ts#STONE_SENSITIVE_CROPS`, `#SMALL_GRAIN_STONE_SENSITIVE_CROPS`; `engine/crop-completion-harvest.ts` | pass (N/A for corn) |
| Elevation / frost-pocket microclimate read by field settlement and observation | source-verified | `engine/weather.ts#frostPocketOffsetForProfile`; `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `engine/observe-views.ts#frostEscapeProjectionFor` | pass |
| Per-field rain/hail variation | source-verified | `engine/weather.ts#fieldWeather`, `#hailDamageForField`; `engine/spatial/weather-field.ts#hailSwathForDay`, `#cellWeatherInputs` | pass |
| Continuous-corn penalty 5% / 10% / 15% by consecutive seasons applied at harvest | source-verified | `engine/yield.ts#continuousCornYieldFactor`, `#consecutiveCornSeasons`, `#continuousCornFactorForHistory`, `#harvestedYield`; `engine/field-history.ts#cropHistorySequence` | pass |
| Rotation quality/previous-crop memory reaches the daily quality channel | source-verified | `engine/field-history.ts#refinedRotationQualityFactor`, `#zoneRotationPenaltyFactor`; `engine/agronomy.ts` (`managementQuality`) | pass |
| Perennial/legume N credit path persisted in soil organic pools | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` (returned residues); `engine/soil.ts#residueFateNitrogenCreditKgHa` | pass |
| Sensitive neighbour / downwind apiary avoided at spray booking | source-verified | `engine/crop-interventions.ts#applySprayDriftComplaints`; `tools/registry/field-work.ts#fieldWorkToolEntries` (`spray_field`); `get_drift_risk` | pass |

## End-to-end trace

- **Tool**: `plant_field` (`field_work`, phase `*`), `harvest_field` (phase `*`),
  `spray_field` (phase `M/A/E`); read via `get_field_status` and `get_crop_guide`.
- **Handler**: `createPlantingWorkOrder` reads `soilTrafficabilityReason(field.soil)`;
  `applyPlantCompletion` computes `soilClassMultiplier` and the planting fitness chain
  (date slope × herbicide carryover × unharvested carryover).
- **Engine mutation**: `engine/agronomy.ts` per-tick pass updates soil water, WFPS,
  `physicalQuality` (waterlogging × compaction × spray damage × lodging × soil memory).
- **Scheduler/Night**: planting runs through `createWorkOrder`; Night recomputes weather,
  soil water, drainage and crop-kill.
- **Persisted state**: field soil (N/P/K, pH, water, temperature), `soilClass`,
  `compaction`, `stoneLoad`, `fieldHistory`, `tillageSystem`, `residueKgHa`.
- **Observation/alert**: `get_field_status` publishes soil chemistry, trafficability,
  soil class, compaction band + yield factor, stone load, frost pocket risk, hail damage.
- **Ledger/NAV**: soil is embedded in land value/NAV; no direct soil posting on
  planting (seed and fuel post).
- **Invariants**: soil pools remain non-negative (`nutrientMassBalance`).
