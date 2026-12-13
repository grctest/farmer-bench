# Stage 4 - Weather and climate: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Barley's GDD basis is 4/28 C with 1,100 C-days and no vernalization (spring type); the 4 C soil-temperature
gate lets it plant earlier than corn. Good seasons are cool-to-moderate with rain at tillering and a dry July
harvest. Bad seasons bring post-plant crusting, waterlogging, dryland ET deficit, flowering heat that raises
protein, hail, and wet humid heading weather that drives Fusarium head blight/DON. GDD must be Celsius and a
Fahrenheit input scaled x1.8, never ±32. `predictedFloweringDayFor` must publish a date to plan a fungicide
around, and humidity/leaf wetness must reach a real Fusarium/spray gate rather than only a notice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| GDD basis 4/28, 1,100, no vernalization | `catalog/data/crops/barley.json` (`gdd`), threaded into `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `phenology.ts#createCropStand` | source-verified |
| Celsius canonical, x1.8 for F | `src/farmbench/core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays` (scale, no offset) | source-verified |
| 4 C soil gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.barley.minSoilTempC` = 4; `#CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC` = 4; `#calibratedPlantingSoilTempGate` | source-verified |
| Crusting after heavy rain | `src/farmbench/engine/timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor`; stand telemetry in `src/farmbench/engine/agronomy.ts` | source-verified |
| Replant trigger/economics | `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS.barley` (threshold 1,040,000, target 1,224,000, deadline day 125), `#replantTriggered`, `#replantFeasibleForDay`; advice tool `get_replant_advice` | source-verified |
| Waterlogging | `src/farmbench/engine/soil.ts#waterStress`, `#isTrafficable`; `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| ET-deficit water stress uses a small-grain Ky | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (`small_grain: {overall: 1.0, boot_anthesis: 1.3}`), `#waterStressCropIdFor` maps barley -> `small_grain`, `#etDeficitYieldFactor`; consumed in `agronomy.ts` | source-verified |
| Flowering heat | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.small_grain` (32 C, 4%/day, anthesis), `#floweringHeatYieldFactor`; `src/farmbench/engine/crop-kill-gates.ts` | source-verified |
| Hail | `src/farmbench/engine/weather.ts#hailDamageForField`; `src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` | source-verified |
| Fusarium humidity/leaf-wetness gate | `src/farmbench/engine/pests.ts#PEST_PROFILES.fusarium_head_blight` (`cropIds: ['winter_wheat','barley']`, leaf-wetness threshold 15 h, action 0.16), `#leafWetnessHours` (humidity + dew gap), `#CROP_SPRAY_WINDOWS.barley`, `#cropSprayWindowAlert`; harvest reads `stand.leafWetnessHours` in `crop-completion-harvest.ts` | source-verified |
| Flowering forecast | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` at `#CALIBRATED_DAILY_GDD`, marked advisory in the field status | source-verified |
| Photoperiod | `src/farmbench/engine/agronomy.ts#photoperiodResponseClassForStand` returns `day_neutral` for barley (no vernalization); `phenology.ts#photoperiodFactor` is only gated for long-day stands | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `spray_field`, `harvest_field`; reads through `get_field_status`,
  `get_crop_guide`, `manage_work_windows`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; spray/harvest refuse a closed work window
  with `WORK_WINDOW_CLOSED` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`.
- **Handler:** planting -> `applyPlantCompletion`; agronomy daily pass in `src/farmbench/engine/agronomy.ts`;
  harvest -> `applyHarvestCompletion`.
- **Engine mutation:** `gddAccrued`, stage, `cumulativeQuality`, `leafWetnessHours`, `infectionPressure`,
  crust loss, hail/frost/flowering-heat quality channels.
- **Scheduler/Night caller:** `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` caches smoke and
  lightning; the agronomy system advances the stand per phase.
- **Persisted state/invariants:** `CropStand` fields plus `qualityHistory`; invariants in
  `src/farmbench/engine/state/invariants.ts`.
- **Observation/alert:** field `weatherOutlook` with p10/p50/p90 bands; spray-window alert inside the
  heading window at action pressure; work-window codes.
- **Ledger/NAV settlement:** weather losses fold into harvested yield and quality, then into lot value.

## Discrepancies

None at this stage. Humidity and leaf-wetness hours do reach the Fusarium harvest gate and the spray-window
alert, not just a notice.
