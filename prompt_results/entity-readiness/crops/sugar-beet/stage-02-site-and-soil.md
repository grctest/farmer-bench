# Stage 2 - Site and soil: best and worst ground

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Sugar beets want deep, loose, stone-free, well-drained, trafficable soil; worst ground is shallow,
compacted, stony, waterlogged or crusted, with pH outside the sufficiency band and a frost-pocket
microclimate. The crop decision path must read soil multipliers, pH, trafficability, compaction and stone
before commitment (stones damage roots and raise tare). Rotation interval 3 must be enforced,
`rotationPathogenPressure` must be live, and a plow must be required next season.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Soil-class multiplier | `src/farmbench/engine/crop-completion.ts#soilClassYieldMultiplier`; `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | source-verified |
| pH quality | `src/farmbench/engine/soil.ts#phQualityFactor` in `agronomy.ts`; lime staleness `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#limeStalenessYieldFactor` | source-verified |
| Trafficability | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Compaction / stone / tare | `crop-completion-harvest.ts` (`field.compaction`), `stoneDockageSensitivityForCrop`; `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` (water fraction raises tare) | source-verified |
| Frost pocket | `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | source-verified |
| Rotation interval 3 | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.sugar_beet = 3`; `#refinedRotationQualityFactor`, `#rotationPathogenPressure` in `agronomy.ts`/`grid-tick.ts` | source-verified |
| Plow next season | `src/farmbench/engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS` (`sugar_beet`), set at harvest, held at plant (`src/farmbench/engine/scheduler/carry-over.ts#plowObligationResumeDecision`), cleared by till | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `create_work_order` (till), `get_field_status`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; scheduler.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion`; `applyFieldOperationCompletion`.
- **Engine mutation:** planting fitness, `plowRequiredNext`, residue/compaction.
- **Scheduler/Night caller:** agronomy settlement; scheduler dispatch.
- **Persisted state/invariants:** `FieldState.plowRequiredNext`, history, soil.
- **Observation/alert:** plow alert with `start_work_order`; soil multipliers in views.
- **Ledger/NAV settlement:** till cost; field value.

## Discrepancies

None. The three-year interval and the plow obligation are real gates.
