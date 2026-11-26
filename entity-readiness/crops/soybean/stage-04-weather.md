# Stage 4 — Weather and climate: good and bad

Celsius GDD, stage Ky, heat/hail/frost/disease factors and the calibrated late-autumn EMC path are consumed by the live soybean path; a unit-convention guard rejects ambiguous GDD input.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| GDD 10/30 C, 1,200 C-days, no vernalization; F-days scaled ×1.8 never ±32 | source-verified | PASS | `soybean.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54-84`; `core-primitives` units doc |
| `gddForDay`/`effectiveGddForDay` live; vernalization irrelevant for soybean | source-verified | PASS | `phenology.ts:254-293,709-737`; `agronomy.ts:551-562` |
| `predictedFloweringDayFor` publishes planable date | source-verified | PASS | `phenology.ts:13-33`, set at stand creation `phenology.ts:227,363` |
| Stage Ky 0.85 / 0.5 (R1–R2) / 1.1 (R3–R5) consumed | source-verified | PASS | `yield.ts:190-197,224-278`; live `agronomy.ts:132,1254` |
| Crusting `crustingEmergenceLossFraction`/`replantTriggered` | source-verified | PASS | `timing-curves.ts:353-429`; live `crop-zones.ts:1287,1309`, `observability.ts:1323-1325` |
| `floweringHeatYieldFactor`, `hailDamageFactor`, `frostKillFactor`, `diseaseSeverityYieldFactor` | source-verified | PASS | `timing-curves.ts:476`, `yield.ts`, `crop-completion.ts:1084-1087`; live `agronomy.ts:1106-1126,1304-1308` |
| `estimateFieldHarvestMoisturePct` + soybean EMC consumed | source-verified | PASS | `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct:239-284` (`soybeanEmcMoisturePct:281`); caller `crop-completion.ts:831-837` |
| Light pollination changes *set* not just a notice | source-verified | PASS | `bees.ts#pollinationFactor:498-523` (soybean `[0.25,0.25]` at :462); `agronomy.ts:722-737`; `crop-completion.ts:1129-1131` |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (observe, `*`, read-only) exposes seven-day predicted harvest moisture per description (`observability.ts:182-190`); `get_forecast`/`forecastWeatherWithConfidence` reads weather (`engine/weather.ts`); `manage_work_windows` and `get_climate` are the risk reads. No required soybean-specific args; generated closed schemas (`registry.ts:242-256`).
- **Registration/availability predicate.** All single-registration entries in `TOOL_REGISTRY` (`registry.ts:114-193`), uniqueness assertion `registry.ts:432-441`, phase filter `registry.ts:498-517`, provider view `registry.ts:519-522`.
- **Handler.** Read tools project persisted weather/stand; no mutation.
- **Engine mutation.** `createClimateSystem` is the single regime authority; `quarterlyCropGdd`/`gddForDay` apply `growing_season_shift_days` (±1%/day); `advanceFieldCrop` writes `gddAccrued`, `stage`, `dailyQuality`, `floweringHotDays`, `hailDamagePct`, `infectionPressure`, `waterStressKyStage`, `etDeficitFactor` (`phenology.ts#CropStand`).
- **Scheduler/Night caller.** `runTick` → `createAgronomySystem` daily field pass (`tick.ts#CANONICAL_SYSTEM_ORDER`, `weather.md:29`); `advanceWorkWindowNight` caches flags; compound-disaster campaigns advance on Night.
- **Persisted state + invariants.** `FieldState.soil.temperatureC`, `stand.gddAccrued/gddTarget`, `stand.pollinationFactor` accumulator bounded `[0.85,1.15]` by `phenology.ts:541-547` and `invariants.ts:663-686`.
- **Observation/alert.** `buildObservation` publishes alerts/deadlines; heat/frost/predicted flowering are stand telemetry. Pollination factor itself is **not** in `observe.ts` (see stage 7).
- **Ledger/NAV settlement.** Weather factors reduce `cumulativeQuality` → biological yield → graded lot value; growing-crop NAV uses `growingCropValueCents` with the sanctioned haircut (`scoring.md:13-15`).
- **Exact source symbols.** `catalog/crops.ts#assertCanonicalGddUnits`, `phenology.ts#gddForDay#predictedFloweringDayFor#effectiveGddForDay`, `yield.ts#WATER_STRESS_KY#waterStressStageFor#etDeficitYieldFactor`, `timing-curves.ts#crustingEmergenceLossFraction#replantTriggered#floweringHeatYieldFactor`, `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `calibrated-weather.ts#soybeanEmcMoisturePct#soybeanShatterBushelsPerAcre`, `bees.ts#pollinationFactor`.
- **Evidence class.** Source-verified; GDD/moisture values committed-artifact; runtime not re-probed.

## Stage verdict

**Fully functional (mechanics)** — subject to the stage-7 observation gap; no weather-stage defect proven by source.
