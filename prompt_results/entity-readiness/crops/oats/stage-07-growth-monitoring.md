# Stage 07 — Growth and monitoring

## Scope checked

Stages planted → emergence → vegetative → flowering/boot → grain fill → mature;
`createCropStand`, `gddForDay`, `stageForGdd`/`stageForStandGdd`,
`advanceCropStandTick`, `photoperiodFactor`, `vernalizationProgress` irrelevance;
`dailyQualityProduct` stage-gating; `get_field_status` population, stage, predicted
flowering, water/N stress and next enabling tool.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Stand creation | `plant_field` completion | planting | `createCropStand` sets stage `planted`, GDD, `predictedFloweringDay`, empty history | `cropStand` | field status | `engine/phenology.ts#createCropStand` | source-verified | Pass |
| Daily advance | agronomy tick | every stand | `advanceCropStandTick` updates `gddAccrued`, stage, quality, history | `cropStand.qualityHistory` | field status | `engine/phenology.ts#advanceCropStandTick` | source-verified | Pass |
| Stage ladder | stand read | — | `stageForGdd` / `stageForStandGdd` from GDD fraction; boot–anthesis maps `flowering` → `boot_anthesis` Ky | `cropStand.stage` | get_field_status | `engine/phenology.ts#stageForGdd`, `yield.ts#waterStressStageFor` | source-verified | Pass |
| Vernalization | stand | — | oats `vernalization_included: false`; `vernalizationProgress` does not gate oats | — | — | `catalog/data/crops/oats.json`, `phenology.ts#vernalizationProgress` | source-verified | Pass (not applicable) |
| Photoperiod | stand | — | `photoperiodFactor` day-neutral for oats (winter wheat only light-sensitive) | `solarGddModifier` | — | `engine/phenology.ts#photoperiodFactor` | source-verified | Pass |
| Daily quality | tick | — | `dailyQualityProduct` geometrically folds stress; stage-gated sensitivities | `cropStand.dailyQuality`, `cumulativeQuality` | field explain block | `engine/phenology.ts#dailyQualityProduct` | source-verified | Pass |
| Observation | `get_field_status` | read-only | builds observation with population, stage, predicted flowering, water/N stress, next enabling tool | — | observation payload | `engine/observe.ts#buildObservation`, `observe-views.ts` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — `get_field_status` and `get_crop_guide` are read-only and available in
   every phase.
2. **Reachable** — every field with a stand exposes its GDD, stage and stress; a failed
   stand exposes `replantRecommended`.
3. **Executed** — per-tick agronomy calls `advanceCropStandTick`, which resolves the
   stage and folds daily stress; `get_field_status` reads the same persisted stand.
4. **Effective** — the 1,100 GDD target and 4.4 °C base drive real stage transitions;
   drought at boot–anthesis and N deficiency reduce the realized quality product; no
   vernalization gate suppresses oats.
5. **Observable** — population, stage, predicted flowering date, water/N stress and
   limiters are published; `harvestExplainView` uses the same settlement helpers.
6. **Settled/durable** — stand and history persist across phases and the year boundary.
7. **Repeatable** — each new stand rebuilds the history from planting.

## Assessment

Source-verified pass. One prompt-symbol drift: `advanceStandDayWithClimate` is test-only
(F-08); the live per-day authority is `advanceCropStandTick`.
