# Stage 4 - Weather and climate: good and bad

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/weather.md` makes seeded daily weather the largest exogenous input with Celsius GDD;
`lat.md/crops.md#Planting timing and weather losses` prices weather damage by stage.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| GDD unit | Celsius degree-days; `(min(tMax,upper)+max(tMin,base))/2-base`; upper 30 caps heat | `src/farmbench/engine/phenology.ts#gddForDay`; `soybean.json` gdd |
| Fahrenheit convention | Scale by 1.8, never ±32; catalog loader rejects ambiguous GDD keys | `src/farmbench/core/units.ts#fahrenheitDaysToCelsiusDays`, `#GDD_FAHRENHEIT_PER_CELSIUS_DAY`; `src/farmbench/catalog/crops.ts#assertCanonicalGddUnits` |
| Flowering projection | Planting-day projection at 12 GDD/day, advisory | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`, `#CALIBRATED_DAILY_GDD` |
| Crusting | Heavy rain within 48 h on loam/clay loam cuts emergence 20-35% | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`; consumed by `src/farmbench/engine/crop-zones.ts#cropWeatherStress` |
| Replant | Population trigger, soybean target 135k, deadline 161 | `#replantTriggered`, `#REPLANT_TRIGGERS` |
| Water stress | Stage Ky: overall 0.85, R1-R2 0.5, R3-R5 1.1 | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressStageFor`, `#kyForCropStage`, `#etDeficitYieldFactor`; live via `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`, `#etWaterQualityCounterfactual`, `#waterStressKyDiagnostics` |
| Flowering heat | 32 C x 4 hot days -> 3%/day; kill 38 C x 4 | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`, `#floweringHeatYieldFactor`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` |
| Hail | Swath intensity x field risk, background 0.3, kill 0.6 | `src/farmbench/engine/weather.ts#hailDamageForField`; `src/farmbench/engine/yield.ts#hailDamageFactor` |
| Frost | Kill gate at 0 C default hardiness (soybean has no table row) | `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC`; `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` |
| Disease | Humidity infection pressure feeds soybean pest profile and lot grade | `src/farmbench/engine/crop-zones.ts#cropWeatherStress`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Drydown / EMC | Soybean EMC tracking and calibrated drydown feed harvest moisture | `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`; `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN`, `#soybeanEmcMoisturePct` |
| Pollination | Light: 0.25 hives/ac, sensitivity 0.25, factor 0.9625-1.0375 | `src/farmbench/engine/bees.ts#CROP_POLLINATION`, `#pollinationFactor`; applied in the flowering tick through `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` |

## Evidence matrix

| Gate | Result |
|---|---|
| GDD Celsius, F scaled x1.8 | Engine always Celsius; the conversion helper is correct, but no tool consumes a Fahrenheit GDD input (SOY-17) |
| Flowering date publishable | Yes - advisory projection in field status; no weather series is passed, so it is the fixed-rate projection |
| Crusting/replant priced | Yes - emerged population falls and replant is recommended; replant economics come from the shared remaining-GDD path |
| Ky curve live | Yes - stage-weighted 0.85/0.5/1.1 through the ET-deficit factor, not the legacy advisory `waterStressFactor` |
| Heat/hail/frost/disease live | Heat, hail and disease yes; frost kill yes, but soybean has no harvest frost gate (SOY-07) |
| Pollination changes set | Yes - the factor multiplies flowering growth increments (and harvest value, SOY-16) |

## Findings

- **SOY-07 (Medium)** - soybean is absent from `FROST_CROP_HARDINESS_C`, so both the planting
  and harvest frost gates bypass it.
- **SOY-16 (Low)** - `fahrenheitDaysToCelsiusDays` is a public helper with no live tool consumer;
  the catalog unit guard is the only enforcement of the 1.8 convention.
- **SOY-12 (Low)** - `advanceStandDayWithClimate` (the climate-aware daily advance named by the
  prompt) has no caller; the live advance is `advanceCropStandTick` via `advanceFieldCrop`.

## Verdict

Supported with gaps. Good and bad weather reach yield, quality and grade for soybean; the
frost-harvest channel and a Fahrenheit input path are missing.
