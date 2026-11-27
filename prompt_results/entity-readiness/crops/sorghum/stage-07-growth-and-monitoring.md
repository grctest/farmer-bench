# Stage 7 — Growth and monitoring (`sorghum`)

Gate result: **Partially functional**. Stand creation, GDD advance, stage gating and observation are live with the 1,300/38 °C basis; vernalization is correctly irrelevant, but the published stage ladder omits `boot` and the flowering-date forecast is a flat 12 GDD/day estimate.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| `createCropStand` opens stand, predicts flowering, seeds quality accumulators | `src/farmbench/engine/phenology.ts:202-249`; caller `crop-completion.ts:642-660` | source-verified | Executed |
| `gddForDay` caps at 38 °C; `stageForGdd` thresholds 0/.15/.5/.7/.95 | `phenology.ts:254-294` | source-verified | Effective |
| `advanceStandDayWithClimate` integrates `effectiveGddForDay`, `photoperiodFactor`, `vernalizationProgress` | `phenology.ts:709-788` | source-verified | Effective |
| Vernalization irrelevant for sorghum (`vernalization_included:false`; no chilling inputs supplied) | `sorghum.json:9`; `agronomy.ts:1290-1332` | source-verified | Effective |
| `dailyQualityProduct` stage-gated / folded into cumulative quality | `phenology.ts#dailyQualityProduct:414`; `agronomy.ts:1088-1332` | source-verified | Effective |
| `get_field_status` publishes population, stage, predicted flowering, GDD, stress telemetry | `src/farmbench/tools/registry/observability.ts:295-305,311-314` | source-verified | Observable |
| `get_crop_guide` stage list is planted/emergence/vegetative/flowering/grain_fill/mature — **no `boot`** | `observability.ts:824-832`; catalog `water_sensitivity_peak: "boot"` `sorghum.json:70` | source-verified | Observable |
| Flowering forecast uses constant 12 GDD/day, not weather or 38 °C ceiling | `phenology.ts:10,28-32` | source-verified | Observable |

## Full trace

1. **Public tool/action + schema.** `get_field_status` (`field_ids[]`, `include_zones`, `cursor`, `limit`) and `get_crop_guide` (`crop`) are the monitoring reads; `observe` / `get_observation` carry alerts and opportunities.
2. **Registration/availability.** Both phase `'*'`, once registered, no placeholder gating.
3. **Handler.** `getFieldStatus` maps `field.cropStand` into `crop: {id,stage}`, `gddAccrued`, `predictedFloweringDay`, `emergedPlantsPerAcre`, `crustLossPct`, `replantRecommended`, `floweringHotDays`, `waterStressKyStage`, `etDeficitFactor` (`observability.ts:295-305`).
4. **Engine mutation.** Per tick `createAgronomySystem` computes `cropGdd = gddForDay(baseTempC, tMin, tMax, upperTempC=38)` and calls `advanceFieldCrop`, which invokes `dailyQualityProduct` with water/nutrient/thermal/pest/physical/management channels (`agronomy.ts:1290-1332`).
5. **Scheduler/Night caller.** Agronomy system registered in `systems.ts:178`; stage advancement happens on the nightly pass.
6. **Persisted state + invariants.** `cropStand.stage`, `.gddAccrued`, `.cumulativeQuality`, `.qualityHistory`, `.predictedFloweringDay`, `.sensitivities`; `assertStateInvariants` (`invariants.ts:89`).
7. **Observation/alert.** Heat/drought/frost/hail/disease telemetry on `FieldObservation`; lagging stands disclosed via `gddAccrued` vs `gddTarget`, but no computed "days behind" or next enabling tool.
8. **Ledger/NAV settlement.** `cropStand.cumulativeQuality` feeds `growingCropValueCents` and final biological yield; no direct cash per tick.
9. **Exact symbols.** `phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#effectiveGddForDay`, `#photoperiodFactor`, `#vernalizationProgress`, `#dailyQualityProduct`, `#predictedFloweringDayFor`, `agronomy.ts#advanceFieldCrop`, `observability.ts#getFieldStatus` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed/Effective:** pass for stand advancement with 1,300/38 °C.
- **Observable/recoverable:** partial — stage and most telemetry visible; `boot` missing from the published ladder, no computed stress factors or next enabling tool, flowering date is a flat estimate.
- **Settled/durable:** pass — stand state persists across ticks/year roll.
- **Repeatable/economical:** pass technically; no run-based confirmation.

Stage verdict: **Partially functional** — growth is live; monitoring detail for sorghum is incomplete. Findings F-01, F-08.
