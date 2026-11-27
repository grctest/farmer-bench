# Stage 7 — Growth and monitoring

Stands advance on real Celsius GDD with stage gating and rich field observations; the only dry-bean-specific drift is the generic `grain_fill` stage label in place of "pod fill".

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate` advance the stand | source-verified | PASS | `phenology.ts#createCropStand#gddForDay#stageForGdd#advanceStandDayWithClimate`; `agronomy.ts:562+` |
| `effectiveGddForDay`, `photoperiodFactor`, `dailyQualityProduct` consumed | source-verified | PASS | `phenology.ts:665,709,764,414`; `agronomy.ts:562,637` |
| `dailyQualityProduct` is stage-gated | source-verified | PASS | `phenology.ts:414-450`; `agronomy.ts` quality pass |
| `get_field_status` publishes population/stage/flowering/stress/disease + next enabling tool | source-verified | PASS (with note) | `observability.ts:245-362`; `observe.ts#buildObservation` |
| Stages planted→emergence→vegetative→flowering→pod fill→mature | source-verified | PARTIAL | `phenology.ts:37-42` uses `grain_fill`; `observability.ts:825-832` generic stages |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (phase `*`, read-only) accepts field selectors, `include_zones`, paging; publishes `crop.id/stage`, `gddAccrued`, `emergedPlantsPerAcre`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `blightPressure`, `infectionPressure`, `leafWetnessHours`, `weedSeedbank`, `fieldHistory` (`observability.ts:182-362`). `scout_field` is a stage-aware read/mutation (`field-work.ts:388+`).
- **Registration/availability predicate.** Single registration, phase `*`, no prerequisites (`registry.ts:380-441,498-522`).
- **Handler.** `getFieldStatus` maps stand rows; `createAgronomySystem` advances each stand with `quarterlyCropGdd`, vernalization/photoperiod gates and `dailyQualityProduct` (`agronomy.ts:562,637,1126,1241-1278`).
- **Engine mutation.** `field.cropStand.gddAccrued`, `stage`, `cumulativeQuality`, `qualityHistory`, stress accumulators; soil nutrient pools debited per tick.
- **Scheduler/Night caller.** Agronomy system runs each tick (`systems.ts:178`); Night store-quality pass advances storage (`agronomy.ts:1365`).
- **Persisted state + invariants.** Stand fields survive ticks and the year boundary; `assertStateInvariants` checks safe finite state (`invariants.ts:89,975`).
- **Observation/alert.** `buildObservation` publishes alerts, deadlines, opportunities with enabling tools (`observe.ts:1669,1731`); observed stand fields are listed in `observe.ts:555-556` and `observe-views.ts:1522-1527`.
- **Ledger/NAV settlement.** `growingCropValueCents(stand, acres)` feeds the NAV growing bucket (`scoring.ts:962`); realized yield uses `stand.cumulativeQuality` at harvest (`crop-completion.ts:817-820`).
- **Exact source symbols.** `engine/phenology.ts#createCropStand#gddForDay#stageForGdd#advanceStandDayWithClimate#effectiveGddForDay#photoperiodFactor#dailyQualityProduct#predictedFloweringDayFor`, `engine/agronomy.ts#quarterlyCropGdd`, `engine/observe.ts#buildObservation`, `tools/registry/observability.ts#getFieldStatus`.
- **Evidence class.** Source-verified wiring; generic stage list is committed code. Runtime not re-probed.

## Gate notes

All seven gates PASS at the engine level; observability note is Low (DB-11), not a loop break.

## Stage verdict

**Fully functional.** Monitoring is live and decision-useful; the pod-fill label is a documentation/lexicon mismatch only.
