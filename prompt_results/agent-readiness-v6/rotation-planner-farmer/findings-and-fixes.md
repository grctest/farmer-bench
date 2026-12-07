# Findings and fixes

Ranked Critical / High / Medium / Low.

---

## R-01 (Medium) — Rotation acceptance is advisory by default

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/field-history.ts#rotationAcceptance`,
  `src/farmbench/tools/registry-work-orders.ts#strictPolicyFromInput`,
  `src/farmbench/tools/registry-work-order-planting.ts:1415-1441`.
- **Why:** `rotationAcceptance` only returns `accepted: false` when
  `policy === 'strict'` and there are reasons (field-history.ts:190-198). The
  default policy from `strictPolicyFromInput` is `advisory`, so a tight rotation
  plants without any refusal. The dated lead "never refuses" is too strong:
  strict mode does refuse and returns `ROTATION_REJECTED`.
- **Exact fix:** default `rotationPolicy` to `strict` for crops with a non-zero
  `ROTATION_INTERVAL_YEARS`, or surface the advisory verdict's reasons as a
  warning in the successful planting result so the agent sees the penalty.
- **Positive regression:** planting corn on corn with `rotationPolicy: 'strict'`
  returns `ROTATION_REJECTED` with `consecutiveYears >= 1`.
- **Negative regression:** default (no policy) planting still succeeds and the
  response includes the advisory `reasons`.

---

## R-06 (Medium) — `record_crop_plan` never forwards `amend`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/field-work.ts:1785-1801`,
  `src/farmbench/engine/crop-plan.ts#recordCropPlan` (amend at :332).
- **Why:** the engine supports an amend precondition, but the handler builds the
  plan input without `amend`, so the tool can never exercise it. A caller asking
  to amend gets a plain replacement instead (revision still bumps because the
  field/year matches).
- **Exact fix:** add `amend: input['amend'] === true` to the object passed to
  `recordCropPlan`, mirroring `record_farm_plan` (farm-plan.ts registry:46).
- **Positive regression:** `record_crop_plan {amend: true}` with no prior plan
  returns `PRECONDITION_FAILED`.
- **Negative regression:** `record_crop_plan {amend: true}` with a prior plan
  returns `OK` with `revision` incremented and `supersedes` set.

---

## R-07 (Low) — `rotationDiversityIndex` has no live consumer

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/field-history.ts#rotationDiversityIndex`,
  `#rotationDiversityAdvisory`.
- **Why:** the only caller of the index is `rotationDiversityAdvisory`, which is
  itself uncalled. Diversity therefore affects nothing in settlement.
- **Exact fix:** either surface the advisory in `get_field_status` so the agent
  can plan on it, or delete the unused helper to avoid implying an effect.
- **Positive regression:** `get_field_status` for a monoculture field reports
  `diversityIndex === 0`.
- **Negative regression:** a diverse field reports `diversityIndex > 0` and a
  multi-crop history count.

---

## R-08 (Low) — Planting-quality and zone-penalty helpers are advisory-only

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/field-history.ts#plantingRotationQuality`,
  `#withPlantingHistoryQuality`, `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone`.
- **Why:** `withPlantingHistoryQuality` has no caller, and `rotationPenaltyForZone`
  has no caller. The live quality path is `refinedRotationQualityFactor` +
  `zonedRotationPenaltyFactor` in agronomy.
- **Exact fix:** wire `withPlantingHistoryQuality` into the planting work-order
  path, or remove the helpers so `initialQuality` cannot be mistaken for a live
  multiplier.
- **Positive regression:** a planting seeds `initialQuality` from history and the
  first agronomy tick uses it.
- **Negative regression:** a field with no history seeds `initialQuality === 1`.

---

## R-09 (Low) — Stale line reference for `zonedRotationPenaltyFactor`

- **Evidence class:** source-verified (current) vs historical (lead).
- **File/symbol:** `src/farmbench/engine/agronomy.ts:2035`.
- **Why:** the dated lead cites `agronomy.ts:1507`; the live call is at 2035.
- **Exact fix:** update the documentation/lead; no code change.
- **Positive regression:** grep for `zonedRotationPenaltyFactor(` finds the agronomy call.
- **Negative regression:** n/a (documentation).

---

## Not reproduced

- **R-02** ("live harvest call drops the continuous-corn ceiling context"):
  `crop-completion-harvest.ts:603-608` passes
  `{ fieldHistory, cropId }` to `harvestedYield`, and history is written later
  (line 1526), so the ceiling is applied once without double counting.

## Counts

Critical 0 · High 0 · Medium 2 · Low 3.
