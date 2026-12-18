# Stage 4 — Weather and climate: good and bad

**Result: fully functional** (shared weather/phenology/alert systems are live and
cover_mix is wired into them). No cover-mix-specific finding in this stage.

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| GDD is canonical Celsius; °F-days scaled ×1.8, never ±32 | `src/farmbench/core/units.ts#fahrenheitDaysToCelsiusDays`, `#GDD_FAHRENHEIT_PER_CELSIUS_DAY`; `src/farmbench/catalog/crops.ts#assertCanonicalGddUnits` | source-verified |
| `gddForDay` uses 0 °C base / 25 °C upper for cover_mix | `src/farmbench/engine/phenology.ts#gddForDay`; `cover_mix.json#gdd` | source-verified |
| `effectiveGddForDay`, `photoperiodFactor`, `solarGddModifier`, `stageForStandGdd`, `advanceCropStandTick` | `src/farmbench/engine/phenology.ts` (lines 650, 700, 1095, 1147, 1186) | source-verified |
| Water-stress Ky readings live in observation/views/tools | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` called by `src/farmbench/engine/observe-alerts.ts`, `observe-views.ts`, `src/farmbench/tools/registry/observability.ts` | source-verified |
| `WATER_STRESS_KY` / ET deficit path; `waterStressFactor` advisory | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `#waterStressFactor` | source-verified |
| Crusting / replant / hard frost / hail / waterlogging | `src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor`, `#replantTriggered`, `#replantEconomics`; `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| Crop coefficients live | `src/farmbench/engine/weather.ts#cropCoefficient`, `#CROP_COEFFICIENT_STAGE_BANDS`, `#dailyWeather`, `#weatherYearFor` (exported; consumed in `agronomy.ts` line 1937) | source-verified |
| Daily weather / forecast bands / field weather | `src/farmbench/engine/weather.ts#dailyWeather`, `#forecastWeatherWithConfidence`; `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` | source-verified |
| Hardiness for cover_mix | `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (cover_mix: −8 °C at line 72) | source-verified |

## Complete trace

- **Exposed/Reachable:** weather, climate, work-window and field-status tools are
  registered and phase-open; the agent can read forecast bands before seeding and
  before spring termination.
- **Executed:** per-day `gddForDay` accrues only while the seedbed is trafficable
  and the thermal gate is open; `advanceCropStandTick`/`stageForStandGdd` advance
  the stand; kill gates (frost/drown/hail/heat/drought) share one verdict table,
  so a hard frost ends the growing window and winterkill reduces biomass.
- **Effective:** ET-deficit water stress is the live yield/quality channel; the
  legacy `waterStressFactor` and `lodgingLossFactor` are explicitly advisory and
  labelled as such (`ADVISORY_LOSS_FACTOR_LABELS`). Cover_mix hardiness −8 °C is a
  provisional value.
- **Observable/recoverable:** `waterStressKyDiagnostics` (resolved since prior
  audit) reaches the `get_field_status` Ky readout, observe alerts and views;
  crust/replant alerts use the same remaining-season GDD path.
- **Settled/durable:** weather is seeded per day/stream and replayable; no
  settlement is posted by weather itself.
- **Repeatable:** deterministic by seed and day.

## Note on the "0 °C establishment gate"

GDD base 0 °C is real (`gddForDay` with `baseTempC = 0`), but the **planting
soil-temperature gate** for cover_mix is 4 °C
(`src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix.minSoilTempC`,
line 149), and `calibratedPlantingSoilTempGate` does not accept cover_mix
(`CalibratedPlantingCropId` lacks it). This is a parameter/documentation drift,
tracked as **CM-06 (Low)** in stage 6, not a weather-system defect.

No separate finding in this stage.
