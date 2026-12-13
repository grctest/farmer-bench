# Stage 4 - Weather and climate: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

GDD basis 5/30 C with 1,000 C-days per cut; 5 C soil gate. Good seasons give four well-spaced cuts with dry cure windows; bad seasons give crusting, waterlogging/stand loss, ET deficit, flowering heat, hail and rain on curing hay pushing moisture above 15-18%. GDD is Celsius with Fahrenheit scaled x1.8. `predictedFloweringDayFor` should publish a date to plan a cutting around, and rain/humidity should reach a real curing/moisture gate rather than a notice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| GDD basis per cut | `catalog/data/crops/alfalfa.json`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `phenology.ts#createCropStand` | source-verified |
| Celsius / x1.8 | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` | source-verified |
| 5 C gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.alfalfa.minSoilTempC = 5` | source-verified |
| Crusting / replant | `timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor`; `#REPLANT_TRIGGERS` (no alfalfa row) | source-verified |
| Waterlogging | `src/farmbench/engine/soil.ts#waterStress`, `#isTrafficable` | source-verified |
| ET deficit | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.alfalfa` (1.1), `#waterStressCropIdFor`, `#etDeficitYieldFactor` | source-verified |
| Hail | `src/farmbench/engine/weather.ts#hailDamageForField` | source-verified |
| Rain on curing hay is priced | `src/farmbench/engine/crop-completion-harvest.ts` (`rainDamagePct` from the last four days' precipitation / 30) -> `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` (0.25 penalty); forage path `forage.ts#advanceForageNight` rain hits and `#baleForage` pricing |
| Humidity reaches a moisture gate | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` for hay uses weather RH via `src/farmbench/engine/harvest-moisture.ts#estimateHayHarvestMoisturePct`; baler gate at 22% |
| Flowering forecast | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` (advisory) | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `harvest_field`, `create_work_order` (`mow_forage`, `bale_forage`); reads `get_field_status`, `get_weather_forecast`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`.
- **Handler:** `applyPlantCompletion`; agronomy; harvest/forage completion.
- **Engine mutation:** GDD/stage/quality, rain-damage, windrow moisture.
- **Scheduler/Night caller:** agronomy; forage Night curing.
- **Persisted state/invariants:** stand, forage windrow/lot.
- **Observation/alert:** weather bands; stand status.
- **Ledger/NAV settlement:** losses into lot value.

## Discrepancies

- **ALF-01 (High):** the 1,000 C-day per-cut target does not fit the season's GDD budget.
- **ALF-04 (Medium):** the projected cure moisture is not published in field status for alfalfa.
