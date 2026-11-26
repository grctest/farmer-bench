# Stage 7 — Growth and monitoring (pumpkin)

Verdict: **Partially functional**. Stand creation, GDD advance, stage gating and flowering prediction are live; pumpkin-specific stage names, pollination observation and flowering-heat rule are missing. Finding IDs: PF-05, PF-08.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| `createCropStand` opens stand with gddTarget 1100 | Pass | `phenology.ts#createCropStand:202-240` (stage 'planted' at `:226`, `predictedFloweringDay` at `:227`); gddTarget from `crop-zones.ts:123` | source-verified |
| `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay` advance stand | Pass | `phenology.ts#gddForDay`, `#stageForGdd:280`, `advanceStandDayWithClimate` (`:360-412`), `#effectiveGddForDay`; `agronomy.ts:711-721` calls `quarterlyCropGdd` | source-verified |
| `photoperiodFactor` / vernalization gating | Pass | `phenology.ts#photoperiodFactor:665`, `#vernalizationProgress`; pumpkin vernalization_included false (`pumpkin.json:9`) | source-verified |
| `dailyQualityProduct` stage-gated and stress-folded | Pass | `phenology.ts#dailyQualityProduct:414`, called at `:375`; `yield.ts#harvestedYield:30-32` | source-verified |
| Pumpkin stages vine / fruit set | Fail | `phenology.ts#CropStage:36-43` has `vegetative`/`grain_fill`, no `vine`/`fruit set`; `get_crop_guide` publishes generic list (`observability.ts:825-832`) (PF-08) | source-verified |
| `get_field_status` publishes population, stage, predicted flowering, water/N stress, next tool | Partial | `observability.ts:295-314` stage/predictedFloweringDay/soil N; `next enabling tool` from `buildObservation` opportunities (`engine/profit-opportunities.ts#visibleProfitOpportunities`); no pollination factor (PF-05) | source-verified |
| Bloom / pollination deficit observable | Fail | `pollinationFactor` computed (`agronomy.ts:722-733`) but not published by `get_field_status`; no `pollination_deficit` alert (PF-05) | source-verified |
| Fruit-set N×pollination interaction live | Pass | `crop-nutrients.ts#nitrogenFruitSetFactor:79-98` in `applyCropNutrientUptake:279`; pollination factor in `settledValueFactor` (`crop-completion.ts:1146`) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`observe`, `phase '*'`), `get_crop_guide`, `get_observation({mode:'delta'})` (routed via `runner/dispatcher.ts`, lat.md/remediation-state.md:21), `scout_field`/`manage_scouting` (`tools/registry/field-work-advisory.ts`).
- **Registration/availability predicate.** `observabilityToolEntries` (registry.ts:116); `get_observation` dispatcher route; no domain prerequisites.
- **Handler.** `getFieldStatus.invoke` maps stand stage/gdd/quality (`observability.ts:312-317`); `buildObservation` (`engine/observe.ts#buildObservation`) renders opportunities/deadlines.
- **Engine mutation.** `createCropStand` (plant settlement), `advanceStandDayWithClimate` per tick folds `dailyQualityProduct`, `pollinationFactor`, `etDeficitFactor`, `floweringHeatFactor` into `cumulativeQuality` (`agronomy.ts:1308-1330`).
- **Scheduler/Night caller.** `createAgronomySystem` tick system (`engine/systems.ts`); `runNightDomainPasses` for owner-only farms.
- **Persisted state + invariants.** `stand.gddAccrued`, `stage`, `cumulativeQuality`, `qualityAccumulator`, `qualityHistory`, `predictedFloweringDay`, `pollinationFactor`-derived accumulator; `assertStateInvariants` bounds accumulator (`:663-666`) and `record.pollinationFactor` 0.85–1.15 (`:683-686`).
- **Observation/alert.** `predictedFloweringDay` published; `workWindowAlerts`/`namedDeadlines` in `observe-alerts.ts`; no pollination deficit (PF-05).
- **Ledger/NAV settlement.** `growingCropValueCents` uses `stand.cumulativeQuality` and yield potential (`crop-valuation.ts:42`); harvest settles biological yield from `potential × cumulativeQuality` (`crop-completion.ts:817-820`).
- **Source symbols.** `engine/phenology.ts#createCropStand:202`, `#stageForGdd:280`, `#dailyQualityProduct:414`, `#photoperiodFactor:665`, `#CropStage:36`; `engine/agronomy.ts:711-733,1308-1330`; `tools/registry/observability.ts:295-314`.
- **Evidence class.** source-verified.
