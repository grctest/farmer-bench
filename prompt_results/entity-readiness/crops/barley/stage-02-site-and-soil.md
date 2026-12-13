# Stage 2 - Site and soil: best and worst ground

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime behavior **not re-probed**.

## Intended reality

Spring barley does best on well-drained, trafficable ground with moderate fertility, a pH inside the
sufficiency band and no compaction or stone ceiling. The worst ground is waterlogged, crusted, compacted,
shallow or stony, with a frost-pocket or hail-swath microclimate. Soil-class yield multipliers, the pH
quality factor, trafficability, compaction, stone penalty, frost/elevation and per-field rain/hail must be
read by the crop decision path *before* the agent commits. Rotation memory must keep Fusarium pressure from
a preceding cereal and return a credit after soybean/alfalfa/cover. The mulch bonus for a stubble/straw
system must reach soil state.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Soil-class multiplier prices planting yield | `src/farmbench/engine/crop-completion.ts` (`soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)`); `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | source-verified |
| It is published before commit | `src/farmbench/engine/observe-views.ts` (soil multiplier in field view), `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `get_field_status` | source-verified |
| pH quality factor is live in crop settlement | `src/farmbench/engine/agronomy.ts` (`phQualityFactor(cropNutrients.soil.ph)` in the daily quality product); `src/farmbench/engine/nutrient-demand.ts#cropNutrientSufficiencyProfile` | source-verified |
| Trafficability gates work | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`isTrafficable(field.soil) || trafficOverride`) | source-verified |
| Compaction and stone load price harvest | `src/farmbench/engine/crop-completion-harvest.ts` (`field.compaction`, `stoneBruiseDockagePct`, `stoneDockageSensitivityForCrop`) | source-verified |
| Frost-pocket microclimate | `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (frost floor clamped `[-5.5, -0.5]`) | source-verified |
| Per-field hail | `src/farmbench/engine/weather.ts#hailDamageForField`, `#hailSwathIntensity`, `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` | source-verified |
| Rotation interval is handled | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (`barley: 1`, BAR-09), `#refinedRotationQualityFactor`, `#rotationPathogenPressure`; consumed in `src/farmbench/engine/agronomy.ts` and `src/farmbench/engine/spatial/grid-tick.ts` | source-verified |
| Barley shares the small-grain host group | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`barley: 'sorghum_small_grain'`, shared with wheat/oats/sorghum/rye) | source-verified |
| Legume predecessor credit | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (+2% after soybean/alfalfa/cover for eligible successors); `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` | source-verified |
| Mulch-before-cultivate bonus reaches settlement | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` (contains `barley`), consumed in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`mulchBeforeTill`, `establishmentBonusPct`); `src/farmbench/engine/observe-alerts.ts#mulchCarryStateForField` publishes the advisory carry state | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field` (and `harvest_field` for the stone/compaction readout); `get_field_status`.
- **Schema/registration/availability:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`;
  planting accepts zone scoping through `zoneId`/`zones[]`.
- **Handler:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` ->
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.
- **Engine mutation:** soil class and pH factors enter `plantingFitness`/quality; mulch leg writes
  `field.establishmentBonusPct`; residue stays on the field for the next season.
- **Scheduler/Night caller:** the scheduler binds the planting order to machine and operator; residue and
  compaction settle per tick in `src/farmbench/engine/agronomy.ts`.
- **Persisted state/invariants:** `fieldHistory` (four-season bound), `establishmentBonusPct`, residue and
  compaction on `FieldState`; `assertStateInvariants` in `src/farmbench/engine/state/invariants.ts`.
- **Observation/alert:** `mulchCarryStateForField` alert ("straw/stubble is in place for the +2.5%
  mulch-before-cultivate leg"); soil multiplier in the field view.
- **Ledger/NAV settlement:** field value enters NAV through `src/farmbench/engine/crop-valuation.ts`.

## Discrepancies

- **BAR-09 (Low):** barley's one-year rotation interval limits FHB host memory to two seasons even though it
  shares the small-grain host group.
- The prompt's "mulch bonus reaches soil state" is satisfied as a persisted establishment bonus at planting,
  not a soil nutrient write; the bonus is real and persisted, but it is not a soil-state mutation.
