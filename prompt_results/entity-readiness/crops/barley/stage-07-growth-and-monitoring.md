# Stage 7 — Growth and monitoring

## Scope

Stages, stand creation, GDD and stage advance, `dailyQualityProduct` gating,
`get_field_status` population, stage, predicted heading, water/N stress,
projected grain protein and next enabling tool.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `get_field_status` (crop stand block + `explain`), `get_crop_guide`, `get_zone_detail`, `scout_field`. |
| Reachable | pass | Stand exists after `plant_field`; observation always available. |
| Executed | pass | `createCropStand` called from `crop-completion.ts`; per-tick `agronomy.ts` advances stand via `advanceCropStandTick`; `gddForDay`, `stageForGdd`, `stageForStandGdd`, `effectiveGddForDay`, `photoperiodFactor` live. `dailyQualityProduct` is called on the agronomy tick (stage-gated sensitivities from `CROP_STRESS_WEIGHTS.barley`). |
| Effective | pass | GDD accrual gated by trafficability, thermal gate, vernalization (not for spring barley) and photoperiod (day-neutral small grain); cumulative quality feeds biological yield and malting `cumulativeQuality ≥ 0.75`. |
| Observable | pass | `get_field_status` publishes `stage`, `gddAccrued`, `population`, `predictedFloweringDay`, stress, `projectedGrainProteinPct` with malting band and `projectedGrainProteinHint.enablingTools` (`get_malting_n_guidance`, `fertilise_field`). |
| Settled / durable | pass | Stand persists across ticks/phases; quality history is bounded and persisted; harvest reads the same stand. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `get_field_status`, `get_crop_guide`, `scout_field` |
| Schema | fieldId; output stand/explain |
| Registration | `tools/registry/observability.ts` (`get_field_status` order 7), `field-work.ts` (`scout_field`) |
| Availability | `*` phase for reads; scouting requires a pest profile for resistance checks |
| Handler | pure read + `soil.ts`/`phenology.ts` |
| Engine mutation | `createAgronomySystem` → `advanceCropStandTick`, `applyCropNutrientUptake`, `advanceStoredCropQuality` Night |
| Scheduler / Night | `tick.ts#runTick` each quarter-day; `runNightAutomations` |
| Persisted state | `field.cropStand` (stage, GDD, quality, population, infection pressure, leaf wetness, predicted flowering) |
| Observation / alerts | `buildObservation`; `explain.yieldLimiters`, `qualitySplit`, `drydown`, `donRiskPct` |
| Ledger / NAV | stand value marked on NAV via valuation terms |
| Evidence | `source-verified` |

## Checks and outcomes

- Stage names in the canonical ladder are `planted → emergence → vegetative →
  flowering → grain_fill → mature` (`phenology.ts#CropStage`,
  `STAGE_GDD_FRACTIONS`), not the prompt's `tillering` / `heading` (F-08 doc
  drift). Barley's heading maps to the `flowering` stage and its anthesis GDD
  fraction (`FLOWERING_GDD_FRACTION`) drives `predictedFloweringDayFor`.
- `dailyQualityProduct` uses per-crop weights (`barley: [0.17, 0.15, 0.2, 0.21,
  0.14, 0.13]`), stage-gated quality accumulation (product, not average).
- Protein projection is published on the primary field read: persisted
  `field.proteinInputs.proteinPct` wins, else a fallback computed from soil N
  via the response surface. This is a material gate, and it is present.
- `advanceStandDayWithClimate` is test-only; the live daily authority is
  `advanceCropStandTick` (confirmed by occurrence count 1 vs 10).

## Findings

- F-07 (Low): field status omits barley's final planting day.
- F-08 (Low): stage label drift (tillering/heading vs vegetative/flowering).
- F-04 (High) makes the published protein projection and the harvest protein
  disagree when N is applied pre-plant.
