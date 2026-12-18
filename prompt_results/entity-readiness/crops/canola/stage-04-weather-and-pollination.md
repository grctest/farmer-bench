# Stage 4 — Weather, climate and pollination (`fs25_boosted`)

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `get_field_status` / `get_observation` (weather outlook, forecasts),
  `get_climate`, `manage_bees` / pollination contract tools, `spray_field`,
  `manage_work_windows`. All reads phase `*`; mutation tools phase-gated and
  capacity-bound.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| GDD canonical Celsius (base 5 / upper 30 / 1,100), no vernalization spring type | `phenology.ts#gddForDay` (Celsius, °F-day convention only in `core-primitives`), `#stageForGdd`/`#stageForStandGdd`; `canola.json#gdd`; `crop-completion.ts` sets `vernalizationIncluded` only for winter wheat | source-verified |
| Fahrenheit scales ×1.8, never ±32 | `lat.md/core-primitives.md#Units` °F-day convention; `gddForDay` consumes Celsius only | source-verified (doc-stated convention) |
| Flowering date published for planning | `phenology.ts#predictedFloweringDayFor`; `observability.ts#get_field_status` publishes `predictedFloweringDay` with advisory basis (line 713–718); spray windows in `pests.ts#cropSprayWindowAlert` | source-verified |
| Crusting damages tiny 5.5 lb/ac seed; replant trigger live | `timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`; `REPLANT_TRIGGERS.canola` = 270,000 floor / 393,250 target; `observe-alerts.ts#canolaCrustAlertDeadlineRunDay` and canola crust alert (lines 1517–1545) | source-verified |
| Waterlogging, drought, flowering heat, hail, frost, disease | `soil.ts#waterStress`, `tile-drainage.ts#drainedWaterloggingFactor`, `yield.ts#WATER_STRESS_KY.canola` = `{overall 0.95, flowering 1.2}` and `#etDeficitYieldFactor`, `timing-curves.ts#floweringHeatYieldFactor` + `FLOWERING_HEAT_RULES.canola` (30 °C stage flowering), `crop-kill-gates.ts#evaluateCropKillGates`, `weather.ts#hailDamageForField` | source-verified |
| `fs25_boosted` hive density & activity change seed set | `bees.ts#CROP_POLLINATION.canola = [0.5, 0.5(fs25_boosted)]`, `#pollinationFactor`; `agronomy-field-weather.ts#canonicalPollinationFactor` (rain/temp/wind); `agronomy.ts` computes `effectiveHiveCount` (on-farm + rented) and calls it at flowering; `phenology.ts` multiplies `pollinationFactor` into biological yield (line 823); `crop-completion-harvest.ts#harvestPollinationValueFactor` feeds settlement value (line 1377) | source-verified |
| Header crop scope covers canola at harvest | `catalog/data/equipment.json` combine `crop_scope` includes `canola`; `machinery.ts#headerCoversCrop` used by activation/machine-capability | source-verified |
| Bee-adjacent spray modelled where hives present | `bees.ts#bloomSprayHiveRisk`, `crop-quality.ts#beeHazardYieldFactor` (0.88), `crop-completion-harvest.ts#harvestBeeHazardFactor` applied to `diseaseFactor` at settlement | source-verified |
| Humidity reaches pollination gate? | `canonicalPollinationFactor` input has tMin/tMax/wind/precip only; RH is used only by storage aeration (`harvest-moisture.ts#resolveAerationHumidity`) | source-verified (gap → CN-03) |

## Complete trace

- **Registration/availability:** `manage_bees` order 82 (apiary domain, gated to
  apiary/livestock presence), `manage_work_windows` order 108; reads always.
- **Handler → engine mutation:** flowering tick in `agronomy.ts` writes
  `pollinationFactor` into the daily quality record; `phenology.ts#advanceCropStandTick`
  accrues GDD and multiplies pollination into `biologicalYieldPerAcre`.
- **Scheduler/Night:** `createAgronomySystem` per-field tick; `createEventSystem`
  rolls hazards; `createMarketSystem` Night storage/heating pass.
- **Persisted state/invariants:** stand quality history, `cumulativeQuality`,
  field weather, apiary contracts; invariants bound weather/soil values.
- **Observation/alert:** forecast bands (`observe-alerts.ts#publishedForecastBand`),
  canola crust/shatter/heat alerts with enabling tools, pollination deficit
  (`observability.ts` lines 805–823), bee-hazard advisory.
- **Ledger/NAV:** hired hive fee via apiary contract once-keys; pollination
  changes realised yield and lot value (settlement), hence sale cash/NAV.
- **Repeatability:** seeded streams (`weather`, `weather.ops`, apiary) give
  deterministic replay; guard paths (cold soil, bloom spray) fail safely.

## Finding

CN-03 (Low): humidity is not a live pollination input (rain/wind/temperature
are); see `findings-and-fixes.md`. CN-04 (Low) records the unmeasured hive
cost/benefit.
