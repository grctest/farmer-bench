# Stage 04 - Weather and climate: good and bad

**Verdict: Partially functional.** GDD, the 32 C upper ceiling, crusting/replant, flowering heat, hail and frost are live, and the pollination response is the strongest in the catalog. One Medium finding: pumpkin has no `WATER_STRESS_KY` entry, so the calibrated ET-deficit path never applies (PUM-03).

## Claim under test

GDD basis 10/32 C with 1,100 C-days and no vernalization; 10 C soil gate; good seasons warm with rain at flowering and fruit fill; bad seasons deliver crusting (`CRUSTING_EMERGENCE`, `crustingEmergenceLossFraction`, deprecated `crustingStandFactor` alias, `replantTriggered`, `replantEconomics`), waterlogging, dryland ET deficit through `WATER_STRESS_KY`/`waterStressFactor`, flowering heat, hail and a hard frost before the Oct 1-20 window ends. Fahrenheit must scale x1.8; `predictedFloweringDayFor` must publish a date; smoke/humidity/leaf wetness must reach a real gate.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| GDD Celsius, 32 C ceiling | Live | `phenology.ts#gddForDay` with the catalog upper; validated > base | source-verified |
| Fahrenheit x1.8 | Proven at primitives | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` = 1.8; catalog GDD unit assertion | source-verified |
| No vernalization | Live | `pumpkin.json` `vernalization_included: false` | source-verified |
| Soil-temperature gate | Live, 12 C | `PLANTING_SLOPES.pumpkin.minSoilTempC = 12`; no calibrated window for pumpkin. The prompt/GDD base is 10 C (PUM-10) | source-verified |
| Predicted flowering | Live (advisory) | `predictedFloweringDayFor` at 12 GDD/day; `get_field_status.floweringProjection` advisory | source-verified |
| Crusting + replant | Live | `crustingEmergenceLossFraction` in agronomy and zones; `REPLANT_TRIGGERS.pumpkin` exists; `replantEconomics` priced; `get_planting_advice` surfaces it | source-verified |
| Waterlogging | Live | WFPS-based waterlogging stress and kill gates | source-verified |
| Drought / ET deficit | **Legacy fallback only** | `WATER_STRESS_KY` has no `pumpkin` key; `waterStressCropIdFor('pumpkin')` returns undefined, so `etWaterQualityCounterfactual` returns the legacy soil-water quality and the Ky diagnostic is omitted (PUM-03) | source-verified |
| Flowering heat | Live | `FLOWERING_HEAT_RULES.pumpkin` = 32 C, 3%/day, 2 hot days; agronomy thermal channel | source-verified |
| Hail | Live | `hailSwathForDay`, hail quality factor | source-verified |
| Frost | Live | Frost kill gate; harvest frost gate; `pumpkinFrostInjuryPct` at harvest | source-verified |
| Pollination weather gate | Live | `forageWeatherFactor` (rain/temp/wind) -> `pollinationFactor`, with the strongest 1.0 sensitivity | source-verified |
| Smoke / humidity / leaf wetness | Live | Work windows smoke index; `leafWetnessHours` feeds `sclerotiniaDiseasePressure` (for the crops that use it) and pest pressure; humidity reaches the greenhouse/co-storage paths | source-verified |

## Finding

**PUM-03 (Medium) - no `WATER_STRESS_KY` entry for pumpkin.** `WATER_STRESS_KY` and `waterStressCropIdFor` omit pumpkin, so the crop's water channel is `min(legacy soil-water stress, legacy)` rather than the calibrated `1 - Y/Ym = Ky (1 - ETa/ETm)` relation used for corn, soybean, sunflower, canola and others. `waterStressKyDiagnostics('pumpkin', ...)` returns `ky: 0` with `kyStageFallback: true`, and the field telemetry omits `waterStressKyStage`/`etDeficitFactor`. The catalog declares `water_sensitivity_peak: "fruit set"`, so a calibrated Ky stage has a clear intended key. Exact fix in `findings-and-fixes.md`.

## Trace

- Weather: `dailyWeather` -> `weatherForField` -> agronomy.
- GDD: `quarterlyCropGdd` -> `gddForDay` -> `stageForStandGdd`.
- Heat/frost: kill gates and thermal quality.
- Pollination: `pollinationFactor` -> `canonicalPollinationFactor` -> daily growth and `qualityHistory`.
- Observation: `get_field_status`, `get_crop_guide`, `get_observation` ET diagnostics.
