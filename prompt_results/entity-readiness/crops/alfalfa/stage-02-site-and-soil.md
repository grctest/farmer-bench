# Stage 2 - Site and soil: best and worst ground

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Alfalfa wants deep, well-drained, pH-correct, trafficable soil; the worst ground is waterlogged, acidic,
compacted, shallow or stony with a frost-pocket/hail-swath microclimate. Soil multipliers, pH, trafficability,
compaction and stone must be read before the agent commits (pH matters acutely for a perennial stand).
Rotation interval 3 must be enforced, a preceding alfalfa must give the +2% rotation quality bonus to the next
crop, and `rotationPathogenPressure` must be live across a multi-year stand.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Soil-class multiplier | `src/farmbench/engine/crop-completion.ts#soilClassYieldMultiplier`; `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | source-verified |
| pH quality and lime | `src/farmbench/engine/soil.ts#phQualityFactor` in `agronomy.ts`; `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#limeStalenessYieldFactor` | source-verified |
| Trafficability | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Compaction/stone | `crop-completion-harvest.ts` (`field.compaction`); `stoneDockageSensitivityForCrop` | source-verified |
| Frost pocket | `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | source-verified |
| Rotation interval 3 | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.alfalfa = 3`; `#refinedRotationQualityFactor`, `#rotationPathogenPressure` in `agronomy.ts` | source-verified |
| +2% legume predecessor credit | `crop-quality.ts#refinedRotationQualityFactor` (`last === 'soybean' || 'alfalfa' || 'cover_mix'` -> `1.02` for eligible successors), `#rotationQualityCreditEligibleSuccessor`; reaches the successor's `cumulativeQuality` and harvest grade | source-verified |
| Multi-year stand history | `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear`, four-season bound | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `get_field_status`.
- **Schema/registration/availability:** `fieldWorkToolEntries`.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion`.
- **Engine mutation:** planting fitness, stand creation; history record per crop-year.
- **Scheduler/Night caller:** agronomy daily pass (rotation pressure in `managementQuality`).
- **Persisted state/invariants:** `FieldState`, `fieldHistory`, `CropStand`.
- **Observation/alert:** soil multipliers, stand age, history in field status.
- **Ledger/NAV settlement:** field value in NAV.

## Discrepancies

- **ALF-03 (Medium):** stand-age pressure is applied both daily and at grading, so the rotation/age memory is over-weighted at harvest.
