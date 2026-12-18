# Stage 3 — Tending (scout, spray, fertilise, irrigate)

**Header:** seed `--seed 1` (recorded, no probe run) · ruleset `standard` · opening scenario default 365-day farm · horizon 365 days / 1,460 ticks · **runtime not re-probed**. Evidence class: **source-verified** unless marked committed-artifact.

## End-to-end trace

| Link | Current source evidence | Evidence class |
|---|---|---|
| Public tool / exact schema | `scout_field` — `field-work.ts:699-737` (phase `*`, `fieldId`/`field_id`, `zoneId`/`zones`). `spray_field` — `field-work.ts:370-465` (M/A/E, `productId`, `rateLPerAc`/`rate_l_ac`, `growthStage`, `strict`, `strictLabelMode`, `zoneId`, `uncleanOverride`). `fertilise_field` — `field-work.ts:589-592` (M/A/E). `irrigate_field` — `field-work.ts:470-477` (M/A/E). | source-verified |
| Registration / availability | One entry each, provider-visible; no root prerequisite. Work-window gate `closedWindowBlock` (`field-work.ts:187-219`) returns `WORK_WINDOW_CLOSED` with `enablingTool: manage_work_windows` and `restartDelayHours`; applied to spray (`:385-388`) and harvest (`:683-691`). | source-verified |
| Handler | Scout returns seeded per-species noisy pressure with ~15% provisional threshold and `NO_CROP`/`ZONE_NOT_FOUND`. Spray blocks on drift (`:392-415`), scouting threshold/resistance (`:418-421`), label max-rate (`:423-439`), duplicate spray (`:441-460`), then `createSprayWorkOrder`. Fertilise → `createFertilizerWorkOrder` (`registry-work-orders.ts:1358+`) requires supported product (`:1400-1414`) and positive rate/prescription (`:1416-1457`), echoes caller price keys. Irrigate → water-right/well gates (`registry-work-orders.ts:2350`, `field-work-irrigation-gates.ts#assertIrrigationOrderGates:26`). | source-verified |
| Label / REI / buffer gates | `registry-work-orders.ts#createSprayWorkOrder` builds state-authoritative context via `work-order-planning.ts#sprayLegalContextWithBuffer:444-539` (strict `:459-460`; REI from `field.rei.untilTick` `:493-500`; plant-back `:501-507`; buffer `:508-513`), then `checkZoneSprayBlocks`/`checkStandardSprayBlocks:2208-2252` → `LABEL_VIOLATION`. `application-constraints.ts#checkApplicationLabel:519-647` covers wind/drift/inversion/rainfast/temp/rate/RUP/stage/plant-back/pollinator/buffer/PHI/REI. `reiEntryOutcome` is in `crop-interventions.ts:457-489` (block default; supervisor override → logged illness). `carryoverPlantBackDays/Met` `application-constraints.ts:427-443`. | source-verified |
| Blight / nutrient effects | Blight pressure is nightly/weather-driven (`agronomy.ts:1541-1570`); an in-window fungicide earns grade protection via `crop-completion.ts#potatoBlightProtectantWindow:1330-1372` and feed `potatoCureOutcome` at harvest. Fertiliser completion applies `soil.ts#applyNutrientFlux` (`field-work.ts:1307`); root potatoes are stone/compaction sensitive (`soil-grading.ts:264-268`). | source-verified |
| Scheduler / Night | Spray/fertilise/irrigate are work orders bound and settled by the scheduler (`scheduler/index.ts#runScheduler`), with single-shot effect keys in `crop-operations.ts#applyFieldOperationCompletion`. | source-verified |
| Persisted state & invariants | `field.cropQuality.blightPressure`, `field.soil`, spray records/rei/pland-back, work orders. `assertFieldChemicalState` bounds seedbank/carryover/resistance 0..1 (`invariants.ts:127-240`). | source-verified |
| Observation / alert | `get_field_status` weed/resistance/carryover alerts with `scout_field`/`get_crop_guide` enabling tools; `cropSprayWindowAlert` (`pests.ts`) raises a `spray_field` alert inside potato fungicide windows; work-window recovery codes. | source-verified |
| Ledger / NAV | Spray/fertiliser work-order costs post via `crop-operations.ts` handlers and `agronomy-charges.ts#settleAgronomyCharges`; no cash at booking. | source-verified |

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | PASS | Four single, provider-visible tools with correct phases. |
| Reachable | PASS | Scouting prerequisite, labels, carryover and work windows gate admission with actionable codes. |
| Executed | PASS | Work orders bind resources and settle once per order id. |
| Effective | PASS | Blight pressure, soil N/P/K, REI/carryover and spray efficacy all change persisted state. |
| Observable | PASS | Field status and alerts disclose gates/enabling tools. |
| Settled | PASS | Single-shot ledger postings at completion. |

## Related findings

F24-09 (PHI authority duplication across spray-time label check, `harvestAllowed`, and harvest completion).
