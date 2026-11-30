# Stage 05 — Economic threshold and treatment — Potato PVY and blackleg (provisional)

**Stage verdict:** partially functional. **Entity:** `potato_pvy / potato_blackleg` on potato. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | `spray_field` (field_work, action `spray`, phase `M/A/E`; required `field_id`/`fieldId` + `product_id`/`productId` + `rate_l_ac`/`rateLPerAc` per `registry.ts:281-285`; optional setup/ticket args; **no efficacy or cost argument**). |
| Registration / availability | `field-work.ts:210-274`; requires product inventory, machine/operator (else `QUEUED` -> `activate_work_order`), certifications `sprayer_applicator`+`wps_handler` and `spray_hand` specialty. |
| Handler | Gates in order: `closedWindowBlock:222`, `sprayThresholdBlock:226`, `labelRateExceeded:234`, `duplicateSprayForField:251`, then `createSprayWorkOrder:270`. |
| Engine mutation | Posts inventory/chemical and labour; stamps growth stage/rate/tank mix used later by `fieldMoaResistance:377-397`. |
| Scheduler/Night caller | Work order completion on scheduler ticks; `agronomy.ts#weedCompletionCharges:411-438` for weed passes. |
| Persisted state / invariants | `workOrders`, ledger postings with order-id memo dedupe; `invariants.ts:602-604` checks factor in 0..1. |
| Observation / alert | `pestObservationAlerts` enables `spray_field`; `scout_field` returns `treat`, `economicThreshold`, `advice`. |
| Ledger / NAV settlement | Cash from product/rate and weed ladder; **not** from `PEST_PROFILES.*.treatmentCostCentsPerAcre`. |
| Exact source symbols | `pests.ts#economicThresholdPressure:642`, `#pestTreatmentDecision:583`, `field-work-resistance.ts#sprayThresholdBlock:102`, `application-constraints.ts#WEED_TOOL_ECONOMICS:1428`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| Economic threshold is live | PASS | source-verified | pests.ts:616; field-work.ts:626; wildlife.ts:318 |
| Spray gates are state-derived | PASS | source-verified | field-work.ts:222-269; field-work-resistance.ts:102-221 |
| Published 3800¢/acre is the posted charge | FAIL | source-verified | PEST_PROFILES consumers are advisory only; spray/weed charges from product/rate ladder |
| Caller-supplied efficacy/cost admitted | PASS (not admitted) | source-verified | spray_field schema registry.ts:281-285 |

## Findings raised by this stage

- **F02 (High)** — Published per-acre treatment cost is advisory, not the posted charge (full entry in `findings-and-fixes.md`).
- **F04 (Medium)** — Fixed 100,000¢/acre proxy prices alerts and booked economics (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Two distinct provisional profiles: advisory visibility is honest; no live settlement is claimed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **economic threshold and treatment**, the current source is partially functional: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The open item on this stage is V-03/F03 (Degree-day band is advisory-only in the live settlement path). No runtime provider or full test suite was run.
