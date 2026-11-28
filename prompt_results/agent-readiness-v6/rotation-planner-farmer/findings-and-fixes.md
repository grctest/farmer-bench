# Findings and fixes — the rotation-planner farmer

Severity: **Critical** · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact current source location, the fix, and a positive and negative regression scenario. Statuses are **source-verified** against current `src/farmbench`; no runtime probe was executed.

## R-01 — `rotationAcceptance` is advisory and never refuses a planting

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `rotationAcceptance` (`engine/field-history.ts:107`) has callers in `crop-zones.ts:1113` and `field-history.ts:420` — both pure zone/read handling; no planting work-order path consumes it as a refusal. `lat.md/land-water.md` states it never refuses a planting and returns a `penaltyFactor` with a 0.7 floor. `plantingRotationQuality`/`withPlantingHistoryQuality` (`field-history.ts:549,579`) have no external callers.
- **Why it matters:** A rotation architect cannot enforce "every field acceptable every year" through the public tool surface; acceptance is a number on a read, not a gate.
- **Fix:** Add an opt-in `rotationPolicy` on `plant_field`/`createPlantingWorkOrder` that returns `ROTATION_REJECTED` with the computed reasons and `get_field_status` hint; keep advisory mode for comparability.
- **Positive regression:** A strict-policy planting of back-to-back potatoes returns `ROTATION_REJECTED` with interval years and enabling tool.
- **Negative regression:** The same planting under advisory mode books and applies the priced 0.7-floor penalty only.

## R-02 — The live harvest path drops the continuous-corn ceiling context

- **Severity:** High
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `harvestedYield` accepts an optional fourth `rotation: HarvestRotationContext` and applies `continuousCornFactorForHistory` only when supplied (`engine/yield.ts:75-86`). The only live caller passes three arguments (`engine/crop-completion.ts:1662-1666`), so the ceiling factor is never applied at harvest.
- **Why it matters:** A tight continuous-corn sequence does not pay the documented harvest yield ceiling; the penalty reaches daily quality but the separate ceiling is unpriced, so source and doc disagree.
- **Fix:** Pass `{ fieldHistory, cropId }` as the fourth argument from `applyHarvestCompletion` (`crop-completion.ts:1662`) and update `lat.md/crops.md` on the same pass.
- **Positive regression:** A fourth consecutive corn harvest yields `base × continuousCornFactorForHistory(...)` and the graded lot reflects it.
- **Negative regression:** A three-argument legacy call keeps the unadjusted base (documented legacy behavior).

## R-03 — Diversity is a readout with a scripted proxy consumer, not a settlement path

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** `rotationDiversityIndex` (`engine/field-history.ts:161`) has one external caller, `runner/lifecycle-drivers-environmental.ts:1659` (the persona-lens harness, labelled "rotationDiversityIndex proxy"). `lat.md/v6-remediation.md` marks rotation diversity `proxy: true` and prices it through crop yield rather than a dedicated NAV credit.
- **Why it matters:** Maximising diversity moves a published advisory index and a counterfactual transform, not crop quality or yield on its own, so the persona edge is not an implemented mechanic.
- **Fix:** Wire `rotationDiversityIndex` into `refinedRotationQualityFactor` with a bounded published bonus, or rename the readout to `advisory` in `get_field_status` and keep the proxy label.
- **Positive regression:** A four-field distinct rotation publishes diversity 1 and a positive priced delta through the documented lens transform.
- **Negative regression:** A monoculture publishes diversity 0 with no hidden credit.

## R-04 — `record_crop_plan` does not forward `amend` or revision fields

- **Severity:** Medium
- **Status:** Open — **source-verified** in current source; runtime not re-probed.
- **Evidence:** The handler builds `recordCropPlan(...)` from fieldId, cropId, plannedAcres, target yield, cost and price fields only (`tools/registry/field-work.ts:1357-1373`); `recordCropPlan` supports `amend`/`supersedes` (`engine/crop-plan.ts`). The whole-farm `record_farm_plan amend:true` path is separate (`tools/registry/farm-plan.ts:46`).
- **Why it matters:** A rotation agent cannot revise a filed plan through the public crop-plan tool, though whole-farm amendment is available elsewhere.
- **Fix:** Forward `amend`, `supersedes` and a bounded `revision` from `record_crop_plan` into `recordCropPlan`, validate prior-plan existence, and expose `planId`/`revision` in the result.
- **Positive regression:** An amended field plan supersedes the prior id and `get_field_budget` reads the new numbers.
- **Negative regression:** An `amend:true` call with no prior plan returns `NO_PRIOR_PLAN` without mutation.

## R-05 — Some zone-history helpers remain pure with no live caller (partially resolved)

- **Severity:** Low
- **Status:** Partially closed — **source-verified**; runtime not re-probed.
- **Evidence:** `historyForFieldZone`, `mergeFieldZoneHistoriesToField` and `rotationPenaltyForFieldZone` now have live callers inside `field-history.ts` through `zonedRotationPenaltyFactor` (`:474-485`), which `agronomy.ts:1525` consumes. `rotationPenaltyForZone` (`crop-zones.ts:1104`), `plantingRotationQuality` and `withPlantingHistoryQuality` (`field-history.ts:549,579`) still have no caller outside their defining files.
- **Why it matters:** Formerly all these helpers were documented as dead; most now reach live quality settlement, but a reader could still double-count a penalty by assuming the remaining ones are live.
- **Fix:** Delete or mark as advisory-only `rotationPenaltyForZone`, `plantingRotationQuality` and `withPlantingHistoryQuality`; keep `zonedRotationPenaltyFactor` as the single live zone path.
- **Positive regression:** A zoned tight rotation changes quality exactly once via `zonedRotationPenaltyFactor`.
- **Negative regression:** A second call through a dead helper is impossible because no caller reaches it.
