# Stage 04 - Weather and climate: good and bad

**Verdict: Partially functional.** The GDD basis, upper-temperature ceiling, flowering-heat rule, pollination weather gate and header scope are live. One Low finding: the water-stress Ky stage map never applies the higher Ky to sunflower's catalog "seed fill" peak (SUF-10).

## Claim under test

GDD is 6.7/38 C with 1,200 C-days and no vernalization; Fahrenheit input scales by 1.8, never +-32; predicted flowering is published; bad seasons deliver crusting, waterlogging, drought, flowering heat, hail, frost and disease; hive density and pollinator activity change seed set; flowering weather reaches a real pollination gate; the header scope covers sunflower and bee-adjacent sprays are priced.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| GDD Celsius basis, 38 C ceiling | Live | `src/farmbench/engine/phenology.ts#gddForDay` uses `(min(tMax, upper) + max(tMin, base))/2 - base`; upper comes from the catalog stand (`crop.gdd.upper_c`); `createCropStand` validates upper > base | source-verified |
| Fahrenheit scales x1.8, never +-32 | Proven at primitives | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` = 1.8 with `celsiusDaysToFahrenheitDays`/`fahrenheitDaysToCelsiusDays`; `catalog/crops.ts#assertCanonicalGddUnits` rejects ambiguous rows before schema validation | source-verified |
| No vernalization for sunflower | Live | `sunflower.json` `vernalization_included: false`; `stageForStandGdd` only gates when `stand.vernalizationIncluded === true` | source-verified |
| Predicted flowering date | Live (advisory) | `phenology.ts#predictedFloweringDayFor` at `CALIBRATED_DAILY_GDD` (12); stamped by `createCropStand` and re-derived each advance; `get_field_status.floweringProjection` labels it advisory | source-verified |
| Flowering heat loss | Live | `timing-curves.ts#FLOWERING_HEAT_RULES.sunflower` = 36 C, 2-4%/day, 1 hot day, stage `flowering`; applied as `floweringHeatFactor` in the agronomy thermal-quality channel | source-verified |
| Crusting after heavy rain | Live | `timing-curves.ts#crustingEmergenceLossFraction` through `cropWeatherStress` in agronomy (whole field) and `crop-zones.ts` (zoned) | source-verified |
| Hail / frost / disease | Live | Hail swath per field; frost kill gate `crop-kill-gates`; Sclerotinia branch in whole-field harvest (stage 09) | source-verified |
| Hive density changes seed set | Live | `bees.ts#CROP_POLLINATION.sunflower = [0.5 hives/ac, 0.5 sensitivity]`; `pollinationFactor` -> `canonicalPollinationFactor` -> agronomy `pollinationFactor` -> daily growth increment (`phenology.ts` `biologicalYieldPerAcre` uses `record.pollinationFactor`) and the harvest value factor | source-verified |
| Flowering weather reaches the pollination gate | Live | `bees.ts#forageWeatherFactor` prices rain, temperature and wind; agronomy passes the field's local weather (`drought ? 0 : precipMm`) | source-verified |
| Bee-adjacent spray priced | Live on whole-field path | `crop-completion-harvest.ts:1096` multiplies `beeHazardYieldFactor({ sprayedAtBloom, coloniesForaging })`; the zoned path omits it (SUF-04, stage 09) | source-verified |
| Header scope covers sunflower | Live | `catalog/data/equipment.json:828` corn header `crop_scope` includes `sunflower`; `machinery.ts#headerCoversCrop` is a scope membership check | source-verified |

## Finding

**SUF-10 (Low) - Ky stage map omits the seed-fill peak.** `WATER_STRESS_KY.sunflower` publishes `overall 0.85` and `flowering 1.15`, and `yield.ts#waterStressStageFor` maps only `stage === 'flowering'` to that key. The catalog declares `water_sensitivity_peak: "seed fill"` (`sunflower.json`), and the machine stage for seed fill is `grain_fill` - which resolves to the lower `overall` Ky. The most water-sensitive stage in the crop's own catalog declaration therefore never receives a calibrated stage-specific response. Fix and scenarios in `findings-and-fixes.md`.

## Trace

- Weather truth: `src/farmbench/engine/weather.ts#dailyWeather` (Ames anchor, Markov wet/dry, Gamma amounts) -> `weatherForField` per field microclimate -> agronomy.
- GDD: `agronomy.ts#quarterlyCropGdd` -> `phenology.ts#gddForDay` -> `stageForStandGdd`.
- Heat: `agronomy.ts:1873` `verdict.floweringHeatFactor` -> thermal quality.
- Pollination: `bees.ts#pollinationFactor` -> `agronomy-field-weather.ts#canonicalPollinationFactor` -> `phenology.ts#addQualitySample` -> daily growth and `qualityHistory[].pollinationFactor`.
- Observation: `get_field_status` publishes `floweringHotDays`, `predictedFloweringDay`, `floweringProjection`, `pollination`, `hailDamagePct`, `frostDamagePct`; `get_crop_guide` publishes GDD and stage names; `get_climate`/`get_extreme_outlook` publish regimes and extreme bands.
- Persisted: weather is a pure seeded function (no saved weather state); stand fields are bounded and validated by the crop-stand invariant.

## Notes

- Forecast skill is deliberately limited (`forecastErrorScale = 0.05 + 0.12 x horizon`) and forecasts are advisory; the flowering projection is a fixed-rate estimate, not a weather-updated forecast. That is documented intent, not a defect.
- The upper 38 C ceiling means a 40 C day is capped at 38 C for GDD; the flowering-heat rule still uses the actual daily maximum, so heat damage and GDD accrual are separate, consistent channels.
