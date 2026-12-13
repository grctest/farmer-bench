# Stage 2 - Site and soil: best and worst ground

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Potatoes want deep, loose, stone-free, well-drained, trafficable soil; worst ground is shallow, compacted,
stony, waterlogged or crusted, with pH outside the sufficiency band and a frost-pocket/hail-swath
microclimate. Soil multipliers, pH, trafficability, compaction and stone hazard must be read before the
agent commits. Rotation interval 3 must be enforced, late-blight/PVY/blackleg risk must rise after a
solanaceous predecessor, and a plow order must be required next season.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Soil-class multiplier | `src/farmbench/engine/crop-completion.ts#soilClassYieldMultiplier`; `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | source-verified |
| pH quality | `src/farmbench/engine/soil.ts#phQualityFactor` consumed in `src/farmbench/engine/agronomy.ts`; lime staleness `src/farmbench/engine/soil-grading.ts#limeStaleStatus` | source-verified |
| Trafficability | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Compaction and stone | `crop-completion-harvest.ts` (`field.compaction`, `stoneBruiseDockagePct`, `stoneDockageSensitivityForCrop`); `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` stone via `potatoFieldCureForecast` |
| Frost pocket / hail | `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile`, `#hailDamageForField`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | source-verified |
| Rotation interval 3 | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.potato = 3`; `#refinedRotationQualityFactor`, `#rotationPathogenPressure` consumed in `agronomy.ts` and `grid-tick.ts` | source-verified |
| Solanaceous group | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.potato = 'solanaceae'` | source-verified |
| Plow required next season | `src/farmbench/engine/crop-completion-harvest.ts:231` (`plowRequiredNext: true`), `src/farmbench/engine/crop-operations.ts` (till clears), `src/farmbench/engine/scheduler/carry-over.ts#plowObligationResumeDecision`, `src/farmbench/engine/observe-alerts.ts` alert, `src/farmbench/tools/registry-work-order-planting.ts` plant refusal while pending |
| Rotation acceptance is priced at planting | `src/farmbench/engine/field-history.ts#rotationAcceptance`; `src/farmbench/tools/registry-work-order-planting.ts` verdict | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `create_work_order` (till), `get_field_status`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; till through the scheduler.
- **Handler:** `createPlantingWorkOrder` -> `applyPlantCompletion` (soil multipliers, rotation penalty,
  plow hold); `applyFieldOperationCompletion` clears the plow marker on a till pass.
- **Engine mutation:** stand `plantingFitness`/soil class, `field.plowRequiredNext`, soil residue/compaction.
- **Scheduler/Night caller:** agronomy residue/compaction settlement; scheduler dispatch.
- **Persisted state/invariants:** `FieldState.plowRequiredNext`, `fieldHistory`, soil; invariants in
  `state/invariants-foundation.ts`.
- **Observation/alert:** `plowRequiredAlert` with `enablingTool: start_work_order`; soil multiplier in views.
- **Ledger/NAV settlement:** till cost posts; field value in NAV.

## Discrepancies

None at this stage. The plow obligation is a real gate (0.85 yield penalty and a paused follower plant),
not a label.
