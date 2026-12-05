# Stage 5 — Alternatives

Tools: `release_beneficials` (field-work.ts:1601, phase M/A/E) → engine/beneficials.ts#releaseBeneficials:119; mechanical `start_work_order operation=weed` (scheduler.ts:337) → activation weed gates (registry-work-order-activation.ts:863-951) → completion applyFieldOperationCompletion weed branch (crop-operations.ts:1581-1681).

| Element | Beneficials | Mechanical weed |
|---|---|---|
| Schema/registration | beneficialId enum validated isBeneficialId (:1615-1617); lotId optional | start_work_order M/A/E; tool arg handling in registry-work-orders.ts:1001-1011 (owned-fleet match only — shared with prompt 41 H-41-2) |
| Reachable | Crop-target gate beneficialTargetsCrop before charge (:133-136); cash gate (:161-163); cap 6 active/field (:141-143); duplicate same-day refused at tool (:1619-1638) | Activation: hoe non-rowcrop HOE_NON_ROW_CROP, row-spacing, CANOPY_CLOSED, seedbank < MIN_WEED_SEEDBANK_FOR_PASS → WEED_PRESSURE_BELOW_THRESHOLD enabling scout_field, large stage → WEED_TOO_LARGE_FOR_MECHANICAL (:863-951) |
| Executed/mutation | Posts ledger crop_protection/cash (:174-186), consumes matching beneficial:<id> lot by 1 if present (:187,209-218), stamps release untilDay=min(365, day+persistence 25-35d) (:167-173); fields[field]=active+release (expired dropped) | Completion: weedToolDecision efficacy (application-constraints.ts:911-966), weedPassTimingOutcome, mechanicalSeedbankAfter(seedbank, efficacy*timing*resistanceShare, failed?) — failed pass spreads seed + sprayDamage (:1645-1681); resistance stamp + notice |
| Night caller | fieldPestQuality via fieldPestSuppression/beneficialFieldFactor (beneficials.ts:268-288; MIN_SUPPRESSION=0.4 :66); scout_field publishes activeBeneficialReleaseView (:899) | Night advanceWeedSeedbank controlled=weededRecently (21d window) — see prompt 41 unit finding; mechanical relief in fieldMoaResistance −0.1/pass |
| Persisted | field.beneficials[]; winter-killed (isActiveBeneficialRelease same-year only :78-87) | field.weedSeedbank, sprayDamage, weedResistance stamp |
| Observation | activeBeneficialReleaseView exposes targets/days/suppression (:235-264) | WEED_RESISTANCE_STAMPED notice with enablingTool manage_sprayer clean |
| Ledger/NAV | cost = acres × per-acre (1800-2600c) | weedCompletionCharges at Night (see 41) |
| file:symbol | beneficials.ts#releaseBeneficials, #beneficialSuppression/#beneficialFieldFactor, #MIN_SUPPRESSION | application-constraints.ts#weedToolDecision, #weedToolForOrder; crop-operations.ts weed branch |
| Evidence | source-verified | source-verified |
| **Gate verdict** | **Partial** — targets are only soybean_aphid/corn_rootworm/gray_leaf_spot (profiles :24-57); any spray completion kills all same-year releases regardless of product selectivity (crop-operations.ts:1040-1044); suppression only counts when settled profile id matches target (agronomy.ts:1605-1612) | Partial (see 41) |

Spray disruption is real but indiscriminate: comment claims broad-spectrum, code filters only by year/untilDay, so fungicide/herbicide also clear insect beneficials.
