# Stage 4 — Weather and climate: good and bad

**Stage verdict:** Partially functional. GDD, ET water stress, frost/hail/drown/heat kills,
crusting and curing weather are real; but rain-on-hay never reaches the grade in the default
zoned harvest (F-03), and the crusting replant trigger has no alfalfa entry (F-09).

## Units

- `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` is `1.8`; `gddForDay` is canonical
  Celsius-days. A Fahrenheit degree-day value is scaled by 1.8/1.8, never ±32.
- `gddForDay(baseTempC, tMinC, tMaxC, upperTempC)` in `phenology.ts:512` applies the 5/30 °C
  thermal band.

## Closed loop trace

| Mechanism | Symbol | Evidence |
|---|---|---|
| Daily weather | `dailyWeather` (weather.ts) seeded per day, validated | source-verified |
| Forecast outlook | `forecastWeatherWithConfidence`, p10/p50/p90 band | source-verified |
| GDD advance | `advanceCropStandTick` (live) / `gddForDay`, `stageForStandGdd` | source-verified |
| Predicted flowering | `predictedFloweringDayFor` exposed on `get_field_status` (advisory rate) | source-verified |
| ET water stress | `WATER_STRESS_KY.alfalfa.overall = 1.1`, `etDeficitYieldFactor`; `waterStressKyDiagnostics` published in field status/view/tool | source-verified |
| Water-stress helper | `waterStressFactor` is advisory only (`yield.ts:96`), superseded by the ET path | source-verified |
| Crusting | `CRUSTING_EMERGENCE` (loam/clay_loam, 25–75 mm/48 h, 20–35% loss), `crustingEmergenceLossFraction`, `crustingStandFactor`, applied in `crop-zones.ts:2023` | source-verified |
| Replant trigger | `REPLANT_TRIGGERS` has **no alfalfa row** (`timing-curves.ts:484`), so `replantTriggered('alfalfa')` cannot be called (it throws) and `hasReplantTriggerForCrop('alfalfa')` is false → F-09 | source-verified |
| Kill gates | `evaluateCropKillGates`: frost, drowning (`DROWN_WFPS`), hail (`HAIL_KILL_THRESHOLD`), flowering heat | source-verified |
| Curing weather | `cureWindrowDay` (forage seam) adds 9% moisture and -6 quality per rain day, -1 quality above 30% moisture | source-verified |
| Hay moisture estimate | `estimateHayHarvestMoisturePct` from 4 days of weather+RH in `estimateHarvestMoisture` (`crop-completion.ts:617`) | source-verified |
| Whole-field rain damage | `rainDamagePct` = 4-day precip sum / 30, capped 1 (`crop-completion-harvest.ts:856`) | source-verified |
| Zoned rain damage | hardcoded `rainDamagePct: 0` (`crop-zone-commit.ts:532`) → F-03 | source-verified |

## Observation

`get_field_status` publishes the field `weatherOutlook`, `waterStressKyDiagnostics` (ET demand /
actual / deficit and Ky), `temperature`, and the flowering projection. `get_field_microclimate`
and `get_extreme_outlook` expose microclimate and extreme triggers.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| GDD Celsius, F scaled ×1.8 | pass | source-verified |
| GDD per cut 1,000 at 5/30 °C | pass (but schedule mismatch — F-02) | source-verified |
| Soil-temperature gate 5 °C published | pass (enforced zoned only — F-08) | source-verified |
| `predictedFloweringDayFor` published | pass | source-verified |
| ET deficit water stress reaches yield | pass | source-verified |
| Crusting emergence loss applied | pass | source-verified |
| Crusting replant trigger for alfalfa | **fail (F-09)** | source-verified |
| Frost / hail / drown / heat kill gates | pass | source-verified |
| Rain + humidity reach curing/moisture | pass (forage seam; zoned grade drops it — F-03) | source-verified |
| Whole-field rain damage reaches grade | pass | source-verified |

## Good vs bad seasons

- Good: four well-spaced moisture windows and dry curing days; `estimateHayHarvestMoisturePct`
  cures into 14–16%, rain damage 0.
- Bad: post-plant crusting (`CRUSTING_EMERGENCE` on loam/clay-loam) reduces emergence, but no
  replant recommendation is surfaced for alfalfa; waterlogging + ET deficit drag `dailyQuality`;
  heat/hail/drowning can kill the stand via `evaluateCropKillGates`; rain on curing hay raises
  moisture (forage seam) but is not graded in zoned whole-field harvest.
