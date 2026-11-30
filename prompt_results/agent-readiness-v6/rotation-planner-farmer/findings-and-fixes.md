# Findings and fixes — rotation-planner-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### R-01

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/field-history.ts:107#rotationAcceptance` has callers at `crop-zones.ts:1118` (`rotationPenaltyForZone`) and `field-history.ts:420` (`rotationPenaltyForZoneHistory`) / `:578` (`plantingRotationQuality`) — all pure zone/read handling. No planting work-order path consumes it as a refusal. `plantingRotationQuality`/`withPlantingHistoryQuality` (`:567,589`) have no external callers. `lat.md/land-water.md` states it never refuses a planting and returns a 0.7-floor `penaltyFactor` (**committed-artifact**).
- **Why it matters:** A rotation architect cannot enforce "every field acceptable every year" through the public tool surface; acceptance is a number on a read, not a gate.
- **Fix (exact symbol):** add an opt-in `rotationPolicy` on `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` that returns `ROTATION_REJECTED` with computed reasons and a `get_field_status` hint; keep advisory mode for comparability.
- **Positive regression:** strict-policy planting of back-to-back potatoes returns `ROTATION_REJECTED` with interval years and enabling tool. **Negative regression:** the same planting under advisory mode books and applies the priced 0.7-floor penalty only.

### R-02

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/yield.ts:75-86#harvestedYield` accepts an optional fourth `rotation: HarvestRotationContext` and applies `continuousCornFactorForHistory` (`:62`) only when supplied. The live caller passes three arguments (`engine/crop-completion-harvest.ts:539-543`), so the ceiling is never applied at harvest. Daily quality still receives the rotation penalty (`agronomy.ts:1507`).
- **Why it matters:** A tight continuous-corn sequence does not pay the documented harvest yield ceiling; source and doc disagree.
- **Fix (exact symbol):** pass `{ fieldHistory, cropId }` as the fourth argument from `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (call at `:539`) and update `lat.md/crops.md` on the same pass.
- **Positive regression:** a fourth consecutive corn harvest yields `base × continuousCornFactorForHistory(...)` and the graded lot reflects it. **Negative regression:** a three-argument legacy call keeps the unadjusted base (documented legacy behavior).

### R-03

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/field-history.ts:161#rotationDiversityIndex` has one external caller, `runner/lifecycle-drivers-environmental.ts:1659-1666` (`proxyLens` for `v6-rotation-diversity-farmer`, 160 vs 60 via growing-crop yield). `engine/crop-quality.ts#refinedRotationQualityFactor` does not consume it, and `CHANGELOG.md:16` marks the lane advisory/proxy (**committed-artifact**).
- **Why it matters:** Maximising diversity moves a published advisory index and a counterfactual transform, not crop quality or yield on its own.
- **Fix (exact symbol):** wire `rotationDiversityIndex` into `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` with a bounded published bonus, or rename the readout to `advisory` in `get_field_status` and keep the proxy label.
- **Positive regression:** a four-field distinct rotation publishes diversity 1 and a positive priced delta through the documented lens transform. **Negative regression:** a monoculture publishes diversity 0 with no hidden credit.

### R-04

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry/field-work.ts:1405-1419` builds `recordCropPlan(...)` from fieldId/cropId/plannedAcres/target yield/cost/price fields only; `recordCropPlan` supports `amend`/`supersedes` (`engine/crop-plan.ts`). The whole-farm `record_farm_plan amend:true` path forwards it (`tools/registry/farm-plan.ts:46`).
- **Why it matters:** A rotation agent cannot revise a filed field plan through the public crop-plan tool, though whole-farm amendment is available elsewhere.
- **Fix (exact symbol):** forward `amend`, `supersedes` and a bounded `revision` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, validate prior-plan existence, and expose `planId`/`revision` in the result.
- **Positive regression:** an amended field plan supersedes the prior id and `get_field_budget` reads the new numbers. **Negative regression:** an `amend:true` call with no prior plan returns `NO_PRIOR_PLAN` without mutation.

### R-05

- **Severity:** Low · **Status:** Partially closed, **source-verified**; runtime not re-probed.
- **Evidence:** `zonedRotationPenaltyFactor` (`engine/field-history.ts:474`) is consumed by `agronomy.ts:1507`; `rotationPenaltyForZoneHistory`/`Rounded` helpers exist (`:411,433`). Still no external caller: `rotationPenaltyForZone` (`crop-zones.ts:1109`), `plantingRotationQuality`/`withPlantingHistoryQuality` (`field-history.ts:567,589`).
- **Why it matters:** Most zone helpers now reach live quality exactly once; the remaining dormant ones must not be mistaken for a second live path that would double-count a penalty.
- **Fix (exact symbol):** delete or mark advisory-only `rotationPenaltyForZone`, `plantingRotationQuality` and `withPlantingHistoryQuality` in `src/farmbench/engine/crop-zones.ts` and `src/farmbench/engine/field-history.ts`; keep `zonedRotationPenaltyFactor` as the single live zone path.
- **Positive regression:** a zoned tight rotation changes quality exactly once via `zonedRotationPenaltyFactor`. **Negative regression:** a second call through a dead helper is impossible because no caller reaches it.

Severity tally (open): High 2, Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — the rotation-planner farmer (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime probe. Statuses are **source-verified** against current `src/farmbench`. Severity: Critical · High (dead capability/materially misleading/exploitable/major compliance gap) · Medium (partial mechanic/hidden state/agent friction) · Low (localized drift). No fix was applied.

## R-01 — `rotationAcceptance` is advisory and never refuses a planting

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/field-history.ts:107#rotationAcceptance` has callers at `crop-zones.ts:1118` (`rotationPenaltyForZone`) and `field-history.ts:420` (`rotationPenaltyForZoneHistory`) / `:578` (`plantingRotationQuality`) — all pure zone/read handling. No planting work-order path consumes it as a refusal. `plantingRotationQuality`/`withPlantingHistoryQuality` (`:567,589`) have no external callers. `lat.md/land-water.md` states it never refuses a planting and returns a 0.7-floor `penaltyFactor` (**committed-artifact**).
- **Why it matters:** A rotation architect cannot enforce "every field acceptable every year" through the public tool surface; acceptance is a number on a read, not a gate.
- **Fix (exact symbol):** add an opt-in `rotationPolicy` on `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` that returns `ROTATION_REJECTED` with computed reasons and a `get_field_status` hint; keep advisory mode for comparability.
- **Positive regression:** strict-policy planting of back-to-back potatoes returns `ROTATION_REJECTED` with interval years and enabling tool. **Negative regression:** the same planting under advisory mode books and applies the priced 0.7-floor penalty only.

## R-02 — The live harvest path drops the continuous-corn ceiling context

- **Severity:** High · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/yield.ts:75-86#harvestedYield` accepts an optional fourth `rotation: HarvestRotationContext` and applies `continuousCornFactorForHistory` (`:62`) only when supplied. The live caller passes three arguments (`engine/crop-completion-harvest.ts:539-543`), so the ceiling is never applied at harvest. Daily quality still receives the rotation penalty (`agronomy.ts:1507`).
- **Why it matters:** A tight continuous-corn sequence does not pay the documented harvest yield ceiling; source and doc disagree.
- **Fix (exact symbol):** pass `{ fieldHistory, cropId }` as the fourth argument from `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (call at `:539`) and update `lat.md/crops.md` on the same pass.
- **Positive regression:** a fourth consecutive corn harvest yields `base × continuousCornFactorForHistory(...)` and the graded lot reflects it. **Negative regression:** a three-argument legacy call keeps the unadjusted base (documented legacy behavior).

## R-03 — Diversity is a readout with a scripted proxy consumer, not a settlement path

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `engine/field-history.ts:161#rotationDiversityIndex` has one external caller, `runner/lifecycle-drivers-environmental.ts:1659-1666` (`proxyLens` for `v6-rotation-diversity-farmer`, 160 vs 60 via growing-crop yield). `engine/crop-quality.ts#refinedRotationQualityFactor` does not consume it, and `CHANGELOG.md:16` marks the lane advisory/proxy (**committed-artifact**).
- **Why it matters:** Maximising diversity moves a published advisory index and a counterfactual transform, not crop quality or yield on its own.
- **Fix (exact symbol):** wire `rotationDiversityIndex` into `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` with a bounded published bonus, or rename the readout to `advisory` in `get_field_status` and keep the proxy label.
- **Positive regression:** a four-field distinct rotation publishes diversity 1 and a positive priced delta through the documented lens transform. **Negative regression:** a monoculture publishes diversity 0 with no hidden credit.

## R-04 — `record_crop_plan` does not forward `amend` or revision fields

- **Severity:** Medium · **Status:** Open, **source-verified**; runtime not re-probed.
- **Evidence:** `tools/registry/field-work.ts:1405-1419` builds `recordCropPlan(...)` from fieldId/cropId/plannedAcres/target yield/cost/price fields only; `recordCropPlan` supports `amend`/`supersedes` (`engine/crop-plan.ts`). The whole-farm `record_farm_plan amend:true` path forwards it (`tools/registry/farm-plan.ts:46`).
- **Why it matters:** A rotation agent cannot revise a filed field plan through the public crop-plan tool, though whole-farm amendment is available elsewhere.
- **Fix (exact symbol):** forward `amend`, `supersedes` and a bounded `revision` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, validate prior-plan existence, and expose `planId`/`revision` in the result.
- **Positive regression:** an amended field plan supersedes the prior id and `get_field_budget` reads the new numbers. **Negative regression:** an `amend:true` call with no prior plan returns `NO_PRIOR_PLAN` without mutation.

## R-05 — Some zone-history helpers remain pure with no live caller (further partially closed)

- **Severity:** Low · **Status:** Partially closed, **source-verified**; runtime not re-probed.
- **Evidence:** `zonedRotationPenaltyFactor` (`engine/field-history.ts:474`) is consumed by `agronomy.ts:1507`; `rotationPenaltyForZoneHistory`/`Rounded` helpers exist (`:411,433`). Still no external caller: `rotationPenaltyForZone` (`crop-zones.ts:1109`), `plantingRotationQuality`/`withPlantingHistoryQuality` (`field-history.ts:567,589`).
- **Why it matters:** Most zone helpers now reach live quality exactly once; the remaining dormant ones must not be mistaken for a second live path that would double-count a penalty.
- **Fix (exact symbol):** delete or mark advisory-only `rotationPenaltyForZone`, `plantingRotationQuality` and `withPlantingHistoryQuality` in `src/farmbench/engine/crop-zones.ts` and `src/farmbench/engine/field-history.ts`; keep `zonedRotationPenaltyFactor` as the single live zone path.
- **Positive regression:** a zoned tight rotation changes quality exactly once via `zonedRotationPenaltyFactor`. **Negative regression:** a second call through a dead helper is impossible because no caller reaches it.

## Status changes versus the prior v6 audit

| Prior finding | Status now | Evidence |
|---|---|---|
| R-01 acceptance advisory | still open | source-verified |
| R-02 harvest drops corn ceiling | still open | source-verified (`crop-completion-harvest.ts:539`) |
| R-03 diversity proxy | still open | source-verified / committed-artifact |
| R-04 crop-plan amendment | still open | source-verified (`field-work.ts:1405`) |
| R-05 dormant zone helpers | still partially closed; further helpers now live | source-verified (`agronomy.ts:1507`) |
