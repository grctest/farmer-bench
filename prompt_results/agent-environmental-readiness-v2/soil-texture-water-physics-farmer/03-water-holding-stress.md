# Stage 3 - Water holding and stress onset

## What works (source-verified)

- Available water is `fieldCapacityMm - wiltingPointMm`. `#updateSoilWithFlux`
  clamps soil water to `[wiltingPointMm, fieldCapacityMm]` and bounds ET by
  `waterAfterDrain - wiltingPointMm`, so a dry field cannot evapotranspire
  below the wilting point (`src/farmbench/engine/soil.ts` lines 563-569).
- `src/farmbench/engine/soil.ts#waterStress` returns a 0..1 available-water
  depletion index. It has real consumers:
  `src/farmbench/engine/agronomy.ts` line 1949 (as `legacyWaterQuality`),
  `src/farmbench/engine/automation.ts` line 599 (irrigation timer),
  `src/farmbench/tools/registry/observability.ts` lines 910-913 (sorghum
  block) and `src/farmbench/engine/spatial-nutrients-spray-health.ts`
  `#waterStressForCell`.
- The Ky path is real settlement input: `#etDeficitYieldFactor` over
  `WATER_STRESS_KY` (`src/farmbench/engine/yield.ts` lines 199-221,
  312-328) is applied inside `#etWaterQualityFactor`
  (`src/farmbench/engine/agronomy.ts` lines 181-197), and the result becomes
  the stand's `etDeficitFactor` and the daily `waterQuality`
  (lines 1983-2016). `#waterStressKyDiagnostics` (lines 199-216) is published
  in the turn observation (`observe-views.ts` lines 3859-3871),
  `get_field_status` (`observability.ts` lines 940-952) and the water-stress
  alert (`observe-alerts.ts` lines 1611-1634).

## Gaps for an agent

- **`etDeficitFactor` is not the ET-deficit factor.** `#etWaterQualityFactor`
  returns `min(1 - waterStress(soil), Ky ET factor)` and then the caller
  multiplies by flood and amendment factors into the same field
  (`agronomy.ts` lines 191-196, 2011-2016). The legacy available-fraction
  floor usually dominates (the opening loam is at 70% of field capacity, i.e.
  (140-80)/(200-80) = 50% available, so the channel starts at 0.50 with no ET
  deficit at all), yet the observation and alert
  call it "ET deficit factor" and the alert marks it `advisoryOnly: true`
  while it is live growth and quality input (old M3, still present; new M4).
- **`waterStressKy` is a coefficient, not a stress.** It returns
  `kyForCropStage` (0.4-1.5) and returns `ky: 0` with `kyStageFallback: true`
  when the crop has no Ky entry (`agronomy.ts` lines 205-216), so an
  unsupported crop reads as zero water-stress sensitivity rather than
  "no data".
- **ET actual and potential are on different bases.** Actual is the soil
  water loss capped at reference `et0` (`soil.ts` line 564), while potential
  is `et0 x drought x cropKc / 4` (`agronomy.ts` lines 1950-1953). At
  flowering `CROP_COEFFICIENT_STAGE_BANDS` is 1.15 (`weather.ts` line 1731),
  so even a fully watered corn crop scores ETa/ETm = 0.87 and pays Ky 1.5 x
  13% = ~19.5% daily growth-sufficiency loss (new M5).
- **`irrigated` is a whole-season flag.** `agronomy.ts` lines 1941-1945 set it
  true if the field has *any* irrigation event this year; the counterfactual
  then uses `etPotentialMm * 0.85` for the rest of the year (lines 252-257),
  so one May pass cuts potential ET by 15% through the flowering window even
  with no water applied that day (new M6).
- No readout publishes the plant-available water fraction or mm directly
  (`#plantAvailableWaterFraction` has no publication), and no tool reports
  days-to-stress for a given crop ET (old stage-3 Low).

## Verdict

**Functional but the authority is misdescribed.** Stress does bite when water
is exhausted, through both the available-fraction floor and the Ky ET path,
but the published "ET deficit factor" is a composite, the published
"waterStressKy" is a Ky coefficient, and the ET ratio carries a Kc-shaped
artifact at flowering.
