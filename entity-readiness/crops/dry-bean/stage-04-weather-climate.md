# Stage 4 — Weather and climate: good and bad

GDD is canonical Celsius with no ±32 offset, and heat/frost/hail/crusting/replant paths are live; dry beans fall outside the calibrated Ky ET path and their humidity-driven disease pressure is stored and alerted but not settled.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| GDD 10/30 °C, 1100 C-days, °F scaled ×1.8 never ±32 | source-verified | PASS | `dry_bean.json:4-10`; `crops.ts#assertCanonicalGddUnits:40-84`; `phenology.ts#gddForDay:254-277` |
| Soil-temperature gate 10 °C | source-verified | PASS | `timing-curves.ts:99-106,179-191`; `crop-zones.ts:328-330` |
| Crusting `CRUSTING_EMERGENCE`, `crustingStandFactor`, `replantTriggered`, `replantEconomics` | source-verified | PASS | `timing-curves.ts:194-208,363+,425+,652-711`; `crop-zones.ts:1287,1309`; `observability.ts:1323-1325` |
| Flowering heat rules publish a planable date | source-verified | PASS (generic) | `timing-curves.ts:451-494`; `agronomy.ts:1126`; `phenology.ts#predictedFloweringDayFor:13-29` |
| Hail/frost/waterlogging/drydown all live | source-verified | PASS | `weather.ts#fieldWeather#hailDamageForField#frostHarvestGate`; `harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `tile-drainage.ts` |
| `WATER_STRESS_KY`/`waterStressFactor` stage-specific pod-set ET deficit for dry bean | source-verified | **FAIL (DB-10)** | `yield.ts:190-221` has no dry_bean Ky group; `agronomy.ts:122-129` falls back to legacy soil water stress |
| Smoke/humidity/leaf-wetness reaches a real Sclerotinia/spray gate | source-verified | **FAIL (DB-04)** | `crop-completion.ts:1070-1089` restricts disease settlement to corn/soybean; `observe-alerts.ts:898-903` alert only |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` publishes `gddAccrued`, `soilTempC`, `rainMmLast24h/48h`, `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `leafWetnessHours`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `tileInstalled`, `tileBlowout` (`observability.ts:245-306`). `get_forecast`/`get_climate` and `manage_work_windows` expose forecasts and smoke flags (design docs `weather.md`; `work-windows.ts#assessWorkWindow`).
- **Registration/availability predicate.** All phase `*` reads or M/A/E tools with single registrations and uniqueness asserted (`registry.ts:380-441,498-522`).
- **Handler.** `createAgronomySystem` computes `quarterlyCropGdd` (`agronomy.ts:562+`), `effectiveGddForDay`/`photoperiodFactor` (`phenology.ts:709,665,764`) and `dailyQualityProduct` (`phenology.ts:414`); `floweringHeatYieldFactor`, `frostKillFactor` and `shatterLossFactor` price stage weather. `waterQualityFactor` merges Ky only when `waterStressCropIdFor(cropId)` is defined (`agronomy.ts:112-139`).
- **Engine mutation.** `field.cropStand.gddAccrued/stage/cumulativeQuality/crustLossPct/leafWetnessHours/infectionPressure/floweringHotDays`; soil water flux and tile drainage. Infection pressure is persisted (`agronomy.ts:1277-1278`) but `crop-completion.ts:1070-1089` only consumes it for corn/soybean.
- **Scheduler/Night caller.** `createAgronomySystem` runs per tick (`systems.ts:178`); `runNightDomainPasses` advances night domains (`labor-system.ts`); `advanceWorkWindowNight` caches smoke/lightning (`work-windows.ts`).
- **Persisted state + invariants.** Stand/soil fields survive ticks; `assertStateInvariants` checks safe finite values (`invariants.ts:89,975`).
- **Observation/alert.** Rich `get_field_status` and `buildObservation`; high infection pressure fires an alert advising `get_spray_stop_status` (`observe-alerts.ts:898-903`) but the dry-bean spray has no settlement effect (DB-04).
- **Ledger/NAV settlement.** Weather yield/quality factors change `cumulativeQuality` → biological yield → graded lot value (`crop-completion.ts:817-872,1140-1185`); growing crop NAV at `scoring.ts:962`. No revenue for corn/soybean-only disease branch on dry bean.
- **Exact source symbols.** `engine/phenology.ts#gddForDay#stageForGdd#effectiveGddForDay#photoperiodFactor#predictedFloweringDayFor#dailyQualityProduct`, `engine/timing-curves.ts#PLANTING_SLOPES#crustingStandFactor#crustingEmergenceLossFraction#replantTriggered#replantEconomics#FLOWERING_HEAT_RULES#floweringHeatYieldFactor#shatterLossFactor`, `engine/yield.ts#WATER_STRESS_KY#waterStressCropIdFor#etDeficitYieldFactor`, `engine/agronomy.ts#waterQualityFactor`, `engine/pests.ts#leafWetnessHours`.
- **Evidence class.** GDD/Celsius handling: source-verified. Catalog GDD: committed-artifact. Ky/disease gaps: source-verified negative findings. Runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Repeatable PASS; Effective **PARTIAL** (DB-04, DB-10); Observable PASS for weather reads but not dry-bean disease settlement.

## Stage verdict

**Partially functional.** Weather physics and forecasts are live and observable; dry-bean-specific ET sensitivity and Sclerotinia/spray settlement are not.
