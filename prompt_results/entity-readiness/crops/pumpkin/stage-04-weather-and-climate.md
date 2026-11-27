# Stage 4 — Weather and climate: good and bad (pumpkin)

Verdict: **Partially functional**. GDD Celsius basis, soil-temp gate, crusting, water stress, hail and hard-frost harvest gate are live; flowering-heat rule and smoke/leaf-wetness-to-spray gate for pumpkin are partial. Finding IDs: PF-04, PF-08, PF-09.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| GDD basis 10/32 °C, 1100 °C-days, no vernalization | Pass | `data/crops/pumpkin.json:4-10`; `phenology.ts#gddForDay`, `#stageForGdd:280`; `crop-zones.ts:123` (gddTarget 1100) | source-verified |
| GDD is Celsius; °F input scaled ×1.8, never ±32 | Pass | `catalog/crops.ts#assertCanonicalGddUnits` 54-84 rejects ambiguous keys; `core-primitives` units convention (lat.md) | source-verified |
| Soil-temperature gate 10 °C (spec) vs 12 °C (source) | Partial | `timing-curves.ts#PLANTING_SLOPES.pumpkin:107-114` `minSoilTempC:12`; `#soilTemperatureGate` 179-191 (PF-09) | source-verified |
| Post-plant crusting (`CRUSTING_EMERGENCE`, `crustingStandFactor`, `replantTriggered`) | Partial | `timing-curves.ts#CRUSTING_EMERGENCE:353-360`, `#crustingEmergenceLossFraction:363-390`; `crop-zones.ts:1287-1310`; `replantTriggered` excludes pumpkin (PF-06) | source-verified |
| Waterlogging / dryland ET deficit via `WATER_STRESS_KY`/`waterStressFactor` | Pass | `engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#etDeficitYieldFactor`; `tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| Flowering heat (`FLOWERING_HEAT_RULES`, `floweringHeatYieldFactor`) for pumpkin | Fail | `timing-curves.ts#FLOWERING_HEAT_RULES:451-473` has corn/soybean/small_grain only; `crop-zones.ts#floweringHeatGroup:1192-1211` excludes pumpkin (PF-08) | source-verified |
| Hail / wind / humidity in yield and observation | Pass | `weather.ts#hailSwathForDay`/`hailDamageForField`, `#relativeHumidityForDay`; `yield.ts#hailDamageFactor`; `get_field_status` publishes `hailDamagePct`, `leafWetnessHours`, `floweringHotDays` (`observability.ts:298-302`) | source-verified |
| Hard frost before Oct 1–20 window ends | Pass | `weather.ts#FROST_TENDER_CROPS:45-52` includes pumpkin; `#frostHarvestGate:1203-1239`; wired `tools/registry-work-order-harvest.ts:235-303` with `frostQualityRisk` → `crop-completion.ts:1118-1122,1146` | source-verified |
| `predictedFloweringDayFor` published | Pass | `phenology.ts#predictedFloweringDayFor:13-33`; `crop-completion.ts:227`; `observability.ts:303` | source-verified |
| Smoke / leaf-wetness reaches a real disease or spray gate | Partial | `work-windows.ts#assessWorkWindow`, `engine/work-windows.ts#workWindowAlerts`; `sprayThresholdBlock`/label checks in `work-order-label-checks.ts` are advisory/priced-only except PHI/REI/PLANT_BACK/BUFFER (`tool-domains.md:29`); no pumpkin-specific disease gate | source-verified |

## Full trace

- **Public tool/action + exact schema.** `get_forecast`/`get_climate`/`manage_work_windows` (`tools/registry/work-windows.ts#workWindowToolEntries`, `advanced-systems.ts#advancedSystemsToolEntries`), `harvest_field` with `frostOverride`/`forecastMinC` (input args read at `registry-work-order-harvest.ts:235-253`).
- **Registration/availability predicate.** `workWindowToolEntries` at `tools/registry.ts:117`; `harvest_field` in `field_work` domain (`:134`); `dry_run` accepted for field_work (`DRY_RUN_DOMAINS:198-209`).
- **Handler.** `createHarvestWorkOrder` (`registry-work-order-harvest.ts#createHarvestWorkOrder`) resolves forecast min from `dailyWeather(seed, day)` (`:246`) and calls `frostHarvestGate` (`:248-254`); returns `FROST_RISK` with `requiresOverride` (`:255-268`).
- **Engine mutation.** `agronomy.ts#createAgronomySystem` per-tick `quarterlyCropGdd` (`:711-721`), pollination (`:722-733`), `applyCropNutrientUptake` (`:752-763`); `crop-completion.ts` applies `frostFactor = 1 - frostQualityRisk` (`:1122`) into `settledValueFactor` (`:1138-1147`).
- **Scheduler/Night caller.** `engine/weather.ts#createWeatherSystem`/`createClimateSystem` tick system; `runNightAutomations` (`automation.ts`), work-window night caching (`work-windows.ts#advanceWorkWindowNight`).
- **Persisted state + invariants.** `stand.gddAccrued`, `cumulativeQuality`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, `leafWetnessHours`; `assertStateInvariants` checks GDD/quality bounds (`invariants.ts:585-594`) and pollination factor band (`:683-686`).
- **Observation/alert.** `get_field_status` publishes all above; `workWindowAlerts` feed `buildObservation` (lat.md/weather.md:40).
- **Ledger/NAV settlement.** Frost/heat/water factors multiply `settledValueFactor` → lot `valueCentsPerUnit` and NAV through `scoring.ts` lot values.
- **Source symbols.** `engine/timing-curves.ts#PLANTING_SLOPES:34`, `#CRUSTING_EMERGENCE:353`, `#FLOWERING_HEAT_RULES:451`; `engine/weather.ts#frostHarvestGate:1203`; `tools/registry-work-order-harvest.ts:248`; `engine/crop-zones.ts#floweringHeatGroup:1192`.
- **Evidence class.** source-verified.
