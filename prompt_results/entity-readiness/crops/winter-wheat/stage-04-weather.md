# Stage 4 — Weather and climate: good and bad

## What the source does

- **Thermal time**: `phenology.ts#gddForDay` is canonical Celsius (base 0, upper
  25, target 1,650); `agronomy.ts` divides into 4 quarter-day steps for the
  4-phases/day clock. Fahrenheit inputs scale ×1.8 (never ±32) —
  `catalog/crops.ts#assertCanonicalGddUnits` rejects ambiguous unit keys.
- **Vernalization gate**: `WINTER_WHEAT_CHILLING_HOURS =
  VERNALIZATION_REQUIRED_CHILLING_HOURS` (600). Each Night adds
  `nightChillHoursForSoilTemp(soilTempC)` (24 h below 7 °C, 15% on warm
  nights) to `stand.vernalizationHours` (`agronomy.ts`, irreversible).
  `effectiveGddForDay` scales GDD by `vernalizationProgress`; `stageForStandGdd`
  holds a stand at `vegetative` if `flowering`/`grain_fill`/`mature` is reached
  without satisfied chilling, and `stageHoldForStand` publishes the diagnosis.
- **Photoperiod**: `photoperiodFactor` with 12 h critical day length and 0.5
  sensitivity (`chill-photoperiod.ts`) — winter wheat is the only long-day crop.
- **Water stress**: `WATER_STRESS_KY.small_grain = { overall: 1.0,
  boot_anthesis: 1.3 }`; `waterStressStageFor` maps the `flowering` stage to
  `boot_anthesis`; `etDeficitYieldFactor` applies `1 - Ky(1-ETa/ETm)`.
- **Bad seasons**: `timing-curves.ts#crustingEmergenceLossFraction` and
  `replantTriggered`; `weather.ts#hailDamageFactor`/`crop-kill-gates.ts` for
  flood/drown, frost, hail; `floweringHeatYieldFactor` for heat at flowering;
  `agronomy.ts` pest/disease pressure.
- **Fusarium head blight**: `crop-quality.ts#fusariumTimingAdjustment` is called
  in harvest completion (`crop-completion-harvest.ts` ~1219) and changes the
  DON/disease outcome; a fungicide timed around Feekes 10.5.1 is the only spray
  that earns the protection factor (`diseaseWindowSprayValue` + the wheat
  `wheatNote` in `get_crop_guide`). DON risk reaches the lot as `donRiskPct` and
  forces `sample` at or above the risk threshold in `settledLotPriceCents`.
- **Observation**: `get_field_status` publishes `vernalizationProgress`,
  `vernalizationSatisfied`, `vernalizationDiagnosis`, and the `explain` block
  with `yieldLimiters` (incl. water, heat, disease, frost).

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| 0/25 °C GDD, Celsius, ×1.8 conversion guard | `catalog/crops.ts#assertCanonicalGddUnits`, `phenology.ts#gddForDay` | source-verified |
| Vernalization gate blocks flowering/maturity | `phenology.ts#stageForStandGdd`, `#effectiveGddForDay`, `#vernalizationSatisfied` | source-verified |
| Night chill accrues from soil temperature | `agronomy.ts` (`nightChillHoursForSoilTemp`), `chill-photoperiod.ts` | source-verified |
| Ky 1.0 / 1.3 consumed at boot–anthesis | `yield.ts#WATER_STRESS_KY`, `#waterStressStageFor`, `#etDeficitYieldFactor` | source-verified |
| Fusarium timing changes infection/DON | `crop-quality.ts#fusariumTimingAdjustment`, `crop-completion-harvest.ts` | source-verified |
| Crusting / replant / heat / hail / disease | `timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`, `#floweringHeatYieldFactor`, `crop-kill-gates.ts` | source-verified |
| Vernalization progress published | `tools/registry/observability.ts` (`vernalizationProgress`) | source-verified |

## Findings

- **WW-04 (Medium)**: `waterStressFactor` is advisory-only; live path is
  `etDeficitYieldFactor`/`WATER_STRESS_KY`.

## Regression scenarios

- Positive: a stand that accrues 1,650 °C-days without 600 chilling hours stays
  `vegetative`, `vernalizationProgress < 1`, and does not flower.
- Negative: a wet/humid flowering window with no Feekes 10.5.1 fungicide raises
  `donRiskPct` to sample grade at sale.

