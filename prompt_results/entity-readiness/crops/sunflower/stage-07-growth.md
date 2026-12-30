# Stage 7 — Growth and monitoring

## Verdict: Partially functional (source-verified)

The stand is created and advanced by the live `advanceCropStandTick` at the
1,200-GDD basis and the 38 °C ceiling, the stages are correct, and
`get_field_status` publishes stage, GDD, population, predicted flowering,
pollination, water stress and nutrient uptake. The prompting caveat that
`advanceStandDayWithClimate` is test-only is real (F-10); `vernalizationProgress`
is not present for sunflower because `vernalization_included: false`.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Stand creation | `plant_field` completion | `createCropStand` with 6.7/38/1200, `yieldUnit: 'lb'` | `applyPlantCompletion` | `field.cropStand` | field status | valuation terms | `engine/phenology.ts#createCropStand` | source-verified |
| Daily advance | agronomy tick | `advanceCropStandTick` (GDD, quality product, stages) | `createAgronomySystem` | `gddAccrued`, `stage`, `qualityHistory` | `get_field_status` | daily quality → harvest | `engine/phenology.ts#advanceCropStandTick` | source-verified |
| Stage labels | `get_field_status` | `stageForGdd` / `stageForStandGdd` | tick | `stage`: planted/emergence/vegetative/flowering/grain_fill/mature | stage alias map (`pod fill` → `grain_fill`) | harvest `ZONE_NOT_MATURE` / maturity gate | `engine/phenology.ts#stageForGdd` | source-verified |
| GDD ceiling | weather | `gddForDay` caps tMax at 38 | tick | `gddAccrued` | stage projection | maturity | `engine/phenology.ts#gddForDay` | source-verified |
| Vernalization | field status | `vernalizationProgress` only when `vernalization_included` | tick | `stand.vernalizationHours` (absent) | not emitted for sunflower | — | `engine/phenology.ts#vernalizationProgress` | source-verified |
| Photoperiod | agronomy | `photoperiodFactor`; sunflower day-neutral (not long-day) | tick | `solarGddModifier` | readout | GDD | `engine/phenology.ts#photoperiodFactor` | source-verified |
| Pollination status | `get_field_status` | `canonicalPollinationFactor`; `pollination` block | flowering tick + harvest | `qualityHistory[].pollinationFactor` | factor, shortfall, hivesRequired, enablingTool | harvest value | `tools/registry/observability.ts` (`pollination`) | source-verified |
| Water stress | `get_field_status` | `waterStressKyDiagnostics` + `etDeficitFactor` | tick | `stand.etDeficitFactor` | `waterStressKy`, `kyStageFallback`, ET deficit | `waterQuality` | `engine/agronomy.ts#waterStressKyDiagnostics` | source-verified |
| Nitrogen stress | `get_field_status` | `nitrogenStressFactor` inside uptake; nutrient status | tick | `soilNutrientUptakeKgHa` | `nutrientUptakeKgHa`, sufficiency | `nutrientQuality` | `engine/yield.ts#nitrogenStressFactor` | source-verified |
| Lagging stand surfacing | `get_field_status` | frost escape, predicted flowering, `growthStage` | observation | stand fields | `floweringProjection`, `frostEscape` | — | `engine/observe-views.ts` | source-verified |
| Stage-gated quality | tick | `dailyQualityProduct` | `advanceCropStandTick` | etc | — | `cumulativeQuality` | `engine/phenology.ts#dailyQualityProduct` | source-verified |
| Test-only helper | — | `advanceStandDayWithClimate` declaration only in src | — | — | — | — | `engine/phenology.ts#advanceStandDayWithClimate` | source-verified |

## End-to-end trace

- **Exposed.** `get_field_status` (`observe`, `*`) returns the stand:
  `cropId`, `stage`, `gddAccrued`, `gddTarget`, `plantingDay`,
  `predictedFloweringDay`/`floweringProjection`, `emergedPlantsPerAcre` /
  `targetPlantsPerAcre`, `pollination`, `waterStressKy`, `etDeficitFactor`,
  `nutrientUptakeKgHa`, `qualityHistory` and `explain`.
- **Executed.** `createAgronomySystem` runs the whole-field per-tick pass and
  calls `advanceCropStandTick`. The stand carries `baseTempC = 6.7`,
  `upperTempC = 38`, `gddTarget = 1200`, `yieldUnit = 'lb'`.
  `stageForGdd` / `stageForStandGdd` map fractions onto planted → emergence
  → vegetative → flowering → grain_fill → mature. `dailyQualityProduct`
  multiplies water, nutrient, thermal, pest, physical and management channels
  into `cumulativeQuality`; that value bounds the biological yield rather than
  an additive accumulator.
- **Monitoring.** The observation publishes the same valuations harvest
  completion reads (via `harvestExplainView`) so the JSON never displays a
  parallel estimate. `predictedFloweringDayFor` is explicitly advisory (fixed
  `CALIBRATED_DAILY_GDD`), and `frostEscapeProjectionFor` publishes
  `predictedMaturityDay` and `frostEscapeMarginDays`.
- **Not applicable.** Sunflower is day-neutral and `vernalization_included:
  false`, so `vernalizationProgress` is not emitted and does not gate GDD.
  The `gdd` ceiling is the 38 °C upper bound, not a cap on accumulated GDD.
- **Caveat.** The prompt names `advanceStandDayWithClimate`; current code has
  it as a test-only wrapper (only `tests/unit/engine/phenology.test.ts`
  references it). The live per-day authority is `advanceCropStandTick`, called
  from `agronomy`, `crop-zones` and `crop-completion`.

## Findings (this stage)

- F-10 (Low): `advanceStandDayWithClimate` has no production caller.
- F-12 (Medium): `waterStressKyDiagnostics` reports `kyStageFallback` for
  `grain_fill` despite catalog `water_sensitivity_peak: 'seed fill'`.

## Stage conclusion

Growth and monitoring are implemented; an agent can see stage, thermal
progress, predicted flowering, water/nitrogen stress and pollination status.
The remaining issues are naming/reference drift and the water-peak mapping.

