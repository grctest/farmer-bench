# Findings and fixes — the rotation-planner farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## R-01 — `rotationAcceptance` is advisory and never refuses a planting

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `rotationAcceptance` is defined at `engine/field-history.ts:107`; its only external caller is `engine/crop-zones.ts` (pure zone handling). `lat.md/land-water.md:53` states explicitly that it "never refuses a planting — late or back-to-back crops are allowed by agent free will" and returns a `penaltyFactor` with a 0.7 floor. `plantingRotationQuality`/`withPlantingHistoryQuality` have no callers outside `field-history.ts`.
- **Why it matters:** A rotation architect cannot enforce "every field acceptable every year" through the public tool surface; acceptance is a number on a read, not a gate.
- **Fix:** Add an opt-in `rotationPolicy` on `plant_field`/`createPlantingWorkOrder` that returns `ROTATION_REJECTED` with the computed reasons and `get_field_status` hint; keep advisory mode for comparability.
- **Positive regression:** A strict-policy planting of back-to-back potatoes returns `ROTATION_REJECTED` with interval years and enabling tool.
- **Negative regression:** The same planting under advisory mode books and applies the priced 0.7-floor penalty only.

## R-02 — The live harvest path drops the continuous-corn ceiling context

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `harvestedYield` applies `continuousCornFactorForHistory` only when a fourth `rotation` argument is supplied (`engine/yield.ts:75-88`). The only live caller, `engine/crop-completion.ts:1662-1667`, passes three arguments, so the ceiling factor is never applied at harvest. `lat.md/crops.md:29` still describes `continuousCornYieldFactor` as applying a live 5–15% penalty.
- **Why it matters:** A tight continuous-corn sequence does not pay the documented harvest yield ceiling; the rotation penalty reaches daily quality but the separate ceiling is unpriced, so source and doc disagree.
- **Fix:** Pass `{ fieldHistory, cropId }` as the fourth argument from `applyHarvestCompletion` (crop-completion.ts:1662) and update `lat.md/crops.md` on the same pass.
- **Positive regression:** A fourth consecutive corn harvest yields `base × continuousCornYieldFactor(4)` and the graded lot reflects it.
- **Negative regression:** A three-argument unit/legacy call keeps the unadjusted base (documented legacy behavior).

## R-03 — Diversity is a readout with a scripted proxy consumer, not a settlement path

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `rotationDiversityIndex` (`engine/field-history.ts:161`) has only one external caller, `runner/lifecycle-drivers-environmental.ts` (the v6 persona-lens harness). `lat.md/v6-remediation.md:11-17` marks rotation diversity `proxy: true` and prices it through crop yield rather than a dedicated NAV credit.
- **Why it matters:** Maximising diversity moves a published advisory index and a counterfactual transform, not crop quality or yield on its own, so the persona edge is not an implemented mechanic.
- **Fix:** Either wire `rotationDiversityIndex` into `refinedRotationQualityFactor` with a published bounded bonus, or rename the readout to `advisory` in `get_field_status` and keep the proxy label.
- **Positive regression:** A four-field distinct rotation publishes diversity 1 and a positive priced delta through the documented lens transform.
- **Negative regression:** A monoculture publishes diversity 0 with no hidden credit.

## R-04 — `record_crop_plan` does not forward `amend` or revision fields

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** The handler builds `recordCropPlan(...)` from fieldId, cropId, plannedAcres, target yield, cost and price fields only (`tools/registry/field-work.ts:1261-1292`); `recordCropPlan` supports `amend`/`supersedes` (`engine/crop-plan.ts:40,262`). The whole-farm `record_farm_plan amend:true` path is separate (`engine/farm-plan.ts:94`).
- **Why it matters:** A rotation agent cannot revise a filed plan through the public crop-plan tool; `lat.md/agent-readiness.md:79` credits whole-farm amendment but not per-field amendment.
- **Fix:** Forward `amend`, `supersedes` and a bounded `revision` from `record_crop_plan` into `recordCropPlan`, validate prior-plan existence, and expose `planId`/`revision` in the result.
- **Positive regression:** An amended field plan supersedes the prior id and `get_field_budget` reads the new numbers.
- **Negative regression:** An `amend:true` call with no prior plan returns `NO_PRIOR_PLAN` without mutation.

## R-05 — Several zone-history helpers are pure with no live caller

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `historyForFieldZone` (field-history.ts:206), `mergeFieldZoneHistoriesToField` (:275), `rotationPenaltyForFieldZone` (:452), `rotationPenaltyForZone` (crop-zones.ts:1104), `plantingRotationQuality` (:549) and `withPlantingHistoryQuality` (:571) have definitions but no caller outside their defining files. The live zone penalty reaches quality through `zonedRotationPenaltyFactor` (:474, called by agronomy.ts).
- **Why it matters:** The helpers are documentation of a possible zone path, not the implemented one; a reader could double-count a penalty by assuming they are live.
- **Fix:** Delete or re-export them through the live `zonedRotationPenaltyFactor` path; add a source comment marking advisory-only helpers.
- **Positive regression:** A zoned tight rotation changes quality exactly once via `zonedRotationPenaltyFactor`.
- **Negative regression:** A second call through a dead helper is impossible because it has no caller to reach it.

