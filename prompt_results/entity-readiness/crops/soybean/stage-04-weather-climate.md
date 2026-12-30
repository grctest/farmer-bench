# Stage 4 — Weather and climate: good and bad

**Outcome:** functional (source-verified), with Low findings SB-04 (no
field-sprout model for soybean) and SB-07 (ET counterfactual not published
through observation).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| GDD base 10 °C, upper 30 °C, 1,200 °C-days; no vernalization | source-verified | `crops/soybean.json`; `engine/phenology.ts#gddForDay` | pass |
| GDD is Celsius; °F-days convert ×1.8, no offset | source-verified | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` | pass |
| `predictedFloweringDayFor` publishes an advisory flowering date | source-verified | `engine/phenology.ts#predictedFloweringDayFor`; `get_field_status.floweringProjection` | pass |
| Crusting emergence loss and replant trigger | source-verified | `engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`; `crop-zones.ts#cropWeatherStress`; `agronomy.ts` | pass |
| Stage Ky: overall 0.85, R1–R2 0.5, R3–R5 1.1; live ET-deficit path | source-verified | `engine/yield.ts#WATER_STRESS_KY.soybean`, `#waterStressStageFor`; `engine/agronomy.ts#etWaterQualityFactor`, `#waterStressKyDiagnostics` | pass |
| Flowering heat 32 °C / 4 hot days / 3%/day; 38 °C kill | source-verified | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.soybean`, `#floweringHeatYieldFactor`; `engine/crop-kill-gates.ts#evaluateCropKillGates` | pass |
| Hail, frost and disease yield factors wired | source-verified | `engine/yield.ts#hailDamageFactor`, `#diseaseSeverityYieldFactor`; `engine/crop-kill-gates.ts#frostKillFactor` | pass |
| Calibrated drydown and soybean EMC consumed | source-verified | `engine/calibrated-weather.ts#CALIBRATED_DRYDOWN.soybean`, `#soybeanEmcMoisturePct`; `engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`; `engine/crop-completion.ts#estimateHarvestMoisture` | pass |
| Light pollination changes set, not just a notice | source-verified | `engine/bees.ts#pollinationFactor`, `#canonicalPollinationFactor`; `engine/agronomy.ts` flowering-only `pollination`; `engine/phenology.ts` daily quality accumulation | pass |
| Wet-autumn soybean sprout damage | source-verified | `engine/crop-completion-harvest.ts` (winter-wheat-only); `crop-zone-commit.ts` | SB-04 (gap) |

## End-to-end trace

- **Tools**: `get_weather_forecast`, `get_field_status`, `get_crop_guide`,
  `get_observation`.
- **Observer/availability**: weather and forecast tools are phase-permitted;
  no prerequisite.
- **Handler**: agronomy calls `quarterlyCropGdd` (with solar GDD), ET water
  quality, `evaluateCropKillGates`, and pest/disease profiles each tick.
- **Engine mutation**: GDD/stage/quality persist on `field.cropStand`; ET
  deficit persists as `waterQuality` and `etDeficitFactor`; flowering heat and
  kill state persist on the stand.
- **Observation**: `get_field_status` publishes `waterStressKy`,
  `etDeficitFactor`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`,
  `predictedFloweringDay`, `predictedHarvestMoisture`, and the field weather
  outlook; `waterStressKyDiagnostics` is called from observation/view/tool
  paths.
- **Settlement**: cumulative daily quality multiplies harvest yield
  (`biologicalYield`); this is the live channel for weather stress.

## Notes

- `waterStressFactor` is an advisory legacy calculator (documented in
  `yield.ts`); the live path is `etDeficitYieldFactor` and
  `waterStressKyDiagnostics`, matching the resolved-item note.
- `etWaterQualityCounterfactual` is only called internally by
  `etWaterQualityFactor`; it is not surfaced through `observe-alerts.ts` or
  `tools/registry/observability.ts` as the implementation note claims (SB-07).

