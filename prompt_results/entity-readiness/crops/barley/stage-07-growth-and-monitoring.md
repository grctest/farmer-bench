# Stage 7 - Growth and monitoring

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Barley stages run planted -> emergence -> tillering (vegetative) -> heading (flowering) -> grain fill ->
mature. `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`
and `photoperiodFactor` must actually advance the stand, `dailyQualityProduct` must be stage-gated, and
`get_field_status` must publish population, stage, predicted heading, water/nitrogen stress, projected grain
protein and the next enabling tool. Because protein is the malting gate, a missing protein projection is a
material finding.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Stand creation | `src/farmbench/engine/phenology.ts#createCropStand` (validates base/upper temp, GDD target, planting date; stamps predicted flowering, quality product 1) | source-verified |
| GDD advance | `phenology.ts#gddForDay` (Celsius, upper-temp cap, growing-season shift), `#effectiveGddForDay`, `#advanceStandDay`, `#advanceStandDayWithClimate` | source-verified |
| Stage ladder | `phenology.ts#stageForGdd`, `#stageForStandGdd` (current authority; vernalization hold only for `vernalizationIncluded` stands) | source-verified |
| Stage-gated quality | `phenology.ts#dailyQualityProduct` called from `advanceCropStandTick`; sensitivity weights `CropStand.sensitivities` default six equal channels | source-verified |
| Agronomy daily pass | `src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `advanceCropStandTick`, `quarterlyCropGdd` | source-verified |
| Photoperiod | `agronomy.ts#photoperiodResponseClassForStand` = `day_neutral` for barley; `phenology.ts#photoperiodFactor` is not applied for day-neutral stands | source-verified |
| Solar GDD modifier | `phenology.ts#solarGddModifier`, `src/farmbench/engine/agronomy.ts#cropSolarForDay` | source-verified |
| Protein projection | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (`projectedGrainProteinPct`, `projectedGrainProteinHint` with `get_malting_n_guidance`, `fertilise_field`) | source-verified |
| Heading forecast | `phenology.ts#predictedFloweringDayFor` at `#CALIBRATED_DAILY_GDD`, published advisory | source-verified |
| Stress readouts | `get_field_status` publishes water/nitrogen stress via `waterStressKyDiagnostics` / nutrient sufficiency; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` is exported and consumed by observation, view and tool paths | source-verified |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `get_observation`, `get_crop_guide`.
- **Schema/registration/availability:** `observabilityToolEntries`, `observeToolEntries`; all phase `*`.
- **Handler:** `getFieldStatus`, `buildObservation` (`src/farmbench/engine/observe.ts`).
- **Engine mutation:** stand `gddAccrued`, `stage`, `cumulativeQuality`, `qualityHistory`, `dailyQuality`.
- **Scheduler/Night tick:** `createAgronomySystem` per phase; quality day closes at Night.
- **Persisted state/invariants:** `CropStand`; a quality day not closed at Night throws
  (`crop quality day was not closed at the Night tick`).
- **Observation/alert:** population, stage, heading forecast (advisory), projected protein, stress, next
  enabling tool.
- **Ledger/NAV settlement:** growing crop value through `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`.

## Discrepancies

None. The protein projection exists and names both enabling tools. Barley is day-neutral and carries no
vernalization hold, matching the spring-type catalog.
