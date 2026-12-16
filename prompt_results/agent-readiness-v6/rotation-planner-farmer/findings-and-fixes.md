# Findings and fixes

## RP-1 (High) — Rotation acceptance is advisory by default (prior R-01)

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (rotationPolicy branch at 1449-1477); `src/farmbench/engine/field-history.ts#rotationAcceptance` (149-209).
- **Why:** the verdict only rejects when `strictPolicyFromInput(input, 'rotationPolicy') === 'strict'`; otherwise `accepted: true` is returned with reasons and a penalty factor.
- **Effect:** the persona's core discipline is optional; a tight rotation plants unless the caller opts in, and the `penaltyFactor` is not consumed by the planting path.
- **Fix:** enforce the interval on the default path (or make strict the default) and consume `penaltyFactor` in planting quality when it is advisory.
- **Positive regression:** planting potato after potato is refused with `ROTATION_REJECTED` and the required interval.
- **Negative regression:** a compliant sequence still plants.

## RP-2 (Medium) — Diversity index has no live caller

- **Where:** `src/farmbench/engine/field-history.ts#rotationDiversityIndex` (214), `#rotationDiversityAdvisory` (235).
- **Why:** only the public barrel re-exports it; no tool or engine path calls it.
- **Effect:** maximising diversity changes nothing in quality, yield, price or acceptance - it is a readout.
- **Fix:** either feed the index into a bounded quality or advisory factor, or label it readout-only in the docs and prompt.
- **Positive regression:** a diverse history produces a measurable quality/advisory delta.
- **Negative regression:** monoculture keeps the base factor.

## RP-3 (Medium) — Zoned fields pay the rotation penalty twice

- **Where:** `src/farmbench/engine/crop-zone-commit.ts` (zone history merged into field at 230); `src/farmbench/engine/agronomy.ts#createAgronomySystem` (2038-2045); `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` (538).
- **Why:** `managementQuality` multiplies the field-level `refinedRotationQualityFactor(fieldHistory)` where `fieldHistory` is the merged zone series, and the acre-weighted zone factor computed from the same zone histories.
- **Effect:** a zoned field with a tight zone sequence is penalised more than an equivalent unzoned field; the same failure is counted twice.
- **Fix:** apply either the field factor (from a non-merged history) or the zone factor, not both; or divide the zone factor by the field factor.
- **Positive regression:** a zoned field and an unzoned field with identical sequences get the same management quality.
- **Negative regression:** a genuinely worse zone still lowers the zoned field's quality.

## RP-4 (Medium) — `record_crop_plan` drops `amend`

- **Where:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (1809-1829); `src/farmbench/engine/crop-plan.ts#recordCropPlan` (327-330).
- **Why:** the handler never passes `amend`, so the engine's amend branch (including the no-prior refusal) is unreachable.
- **Effect:** the agent cannot tell amendment from a fresh same-year record; `amend:true` without a prior plan silently succeeds instead of `PRECONDITION_FAILED`.
- **Fix:** forward `amend: input['amend'] === true` (and the snake_case alias).
- **Positive regression:** amend without a prior plan refuses; amend with one increments the revision.
- **Negative regression:** a plain same-year record still supersedes.

## RP-5 (Low) — Advisory-only rotation helpers

- **Where:** `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` (1482), `src/farmbench/engine/field-history.ts#plantingRotationQuality`.
- **Why:** no settlement caller; only readouts.
- **Fix:** document as advisory or wire into settlement.
- **Positive regression:** a documented advisory stays out of NAV.
- **Negative regression:** the live `zonedRotationPenaltyFactor` path is unchanged.

## RP-6 (Low) — Zone merge keeps one record per year

- **Where:** `src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField` (347-367).
- **Why:** records are keyed by `yearIndex`, so different zone crops in one year collapse to one.
- **Fix:** merge per zone-season or keep the worst repeat.
- **Positive regression:** a zone repeating a crop is not hidden by another zone.
- **Negative regression:** a single-zone field is unchanged.
