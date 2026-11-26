# Stage 4 — Weather and climate: good and bad (`sorghum`)

Gate result: **Partially functional**. The 38 °C ceiling is genuinely applied to GDD and to a generic heat-stress channel, and the drought fallback is flatter than corn's; however, there is no sorghum flowering-heat rule, and the flatter curve is unobservable.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| GDD canonical Celsius; °F-days scale ×1.8, never ±32 | `src/farmbench/catalog/crops.ts:51-88` (`assertCanonicalGddUnits`), `src/farmbench/core/units.ts:171-179` | source-verified | Effective |
| `gddForDay` caps tMax at `upperTempC` (38 for sorghum, 30 for corn) | `src/farmbench/engine/phenology.ts:254-277`; stand creation passes `upperTempC: crop.gdd.upper_c` `crop-completion.ts:642-643` | source-verified | Effective |
| `predictedFloweringDayFor` publishes a deterministic date from GDD target | `phenology.ts:13-33`, default `CALIBRATED_DAILY_GDD = 12` (`:10`) | source-verified | Observable |
| `etWaterQualityFactor` fallback for unmapped crops returns legacy `1 - waterStress(soil)`; corn additionally takes `min(..., etDeficitYieldFactor(corn,Ky))` | `src/farmbench/engine/agronomy.ts:114-139`, call `:1238-1249`; `yield.ts:190-221,262-278` | source-verified | Effective |
| Source-derived: under an ET deficit, corn's Ky overlay (up to 1.5 at VT/R1) cuts quality below the shared legacy channel, so sorghum's no-overlay curve is flatter — the drought hedge is real but implicit | `yield.ts:191,251-278`; `agronomy.ts:130-138` | source-verified | Effective |
| `heatStressFactor(tMax, upperTempC=38)` penalizes days above 38 °C → crop not heat-invincible | `agronomy.ts:939-945,1304-1308`; `yield.ts:107-116` | source-verified | Effective |
| `FLOWERING_HEAT_RULES` has corn/soybean/small_grain only; `floweringHeatGroup('sorghum')` → undefined; heat-dome kill requires `heatGroup !== undefined` | `src/farmbench/engine/timing-curves.ts:451-494`; `src/farmbench/engine/crop-zones.ts:1192-1215`; `agronomy.ts:1116-1132,1211-1221` | source-verified | Effective |
| Crusting, waterlogging, hail, frost and disease curves live and stage-gated | `timing-curves.ts#crustingEmergenceLossFraction:363`, `#frostKillFactor:209`; `yield.ts#waterloggingStressFactor:138`, `#hailDamageFactor:385`, `#diseaseSeverityYieldFactor:407`; `agronomy.ts:1098-1221` | source-verified | Effective |
| Dryness/Ky telemetry absent for sorghum | `agronomy.ts:1250-1254,1280-1282` | source-verified | Observable |

## Full trace

1. **Public tool/action + schema.** Reads: `get_forecast`, `get_climate`, `get_field_status` (`observability.ts`, `advanced-systems.ts#advancedSystemsToolEntries`) expose daily weather, regime, soil temp/water and predicted flowering. No weather parameter is caller-controlled at settlement.
2. **Registration/availability.** Read tools phase `'*'`, single registration; weather is generated from the published run seed (`facade.ts#createRun` → `run-config.ts#publishWeatherSeed`).
3. **Handler.** `createAgronomySystem`'s nightly field pass (`agronomy.ts` field map `:900-1333`) computes `localWeather` via `weatherForRunDay`/`fieldWeather`, `cropGdd` via `gddForDay(stand.baseTempC, tMin, tMax, stand.upperTempC)`, `waterChannel` via `etWaterQualityFactor`, `thermalQuality` via `heatStressFactor`/`frostStressFactor`, and `floweringHeatFactor` via `floweringHeatYieldFactor` only when `floweringHeatGroup` is defined.
4. **Engine mutation.** `advanceFieldCrop` (phenology) folds water/nutrient/thermal/pest/physical/management quality into `dailyQuality` and `cumulativeQuality`; failed stands are stamped `stage:'failed'`, `dailyQuality:0`, `deathCause` (`agronomy.ts:1223-1236`).
5. **Scheduler/Night caller.** Agronomy system runs each tick in `systems.ts:178` `createAgronomySystem`; climate regime is single-sourced from `weather.ts#createClimateSystem`.
6. **Persisted state + invariants.** `FieldState.cropStand.gddAccrued`, `.stage`, `.cumulativeQuality`, `.floweringHotDays`, `.deathCause`, `.qualityHistory`; `assertStateInvariants` (`invariants.ts:89`).
7. **Observation/alert.** `predictedFloweringDay`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, `infectionPressure`, `waterStressKyStage`, `etDeficitFactor` published through `get_field_status`/`buildObservation` (Ky fields null for sorghum).
8. **Ledger/NAV settlement.** Growing-crop value uses `growingCropValueCents` (`crop-valuation.ts`), so quality loss reduces NAV before harvest; no direct cash.
9. **Exact symbols.** `phenology.ts#gddForDay`, `#predictedFloweringDayFor`, `yield.ts#heatStressFactor`, `#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `agronomy.ts#etWaterQualityFactor`, `timing-curves.ts#floweringHeatYieldFactor`, `crop-zones.ts#floweringHeatGroup`, `weather.ts#createClimateSystem` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed:** pass.
- **Effective:** partial — drought hedge and 38 °C GDD/heat channels are live; flowering heat blast/dome is not applicable to sorghum.
- **Observable/recoverable:** partial — raw forecasts and flowering day visible; the drought channel's value is not.
- **Settled/durable:** pass — quality persists in the stand and into harvest.
- **Repeatable/economical:** pass technically; the "sorghum out-yields corn on hot dry ground" thesis is source-supported only via the curve difference, not verified by a run.

Stage verdict: **Partially functional** — defining traits are mostly real but implicit/partially unobservable. Findings F-01, F-05, F-14 (folded into F-08).
