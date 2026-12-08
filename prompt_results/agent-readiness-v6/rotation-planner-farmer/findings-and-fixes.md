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

Re-verified: strict-only refusal at `field-history.ts:190-198`; `strictPolicyFromInput`
still defaults to `advisory` (`registry-work-orders.ts:127-143`); the strict gate and
`ROTATION_REJECTED` payload are `registry-work-order-planting.ts:1415-1441`.
(source-verified) The prompt's "Still open (High) R-01" is a stale lead: at current
source the default is advisory (Medium), and strict mode does refuse. Fix assessed
**valid as written**.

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

Re-verified: the handler still omits `amend` (`field-work.ts:1785-1801`) while the
engine's `plan.amend === true && prior === undefined` precondition is
`crop-plan.ts:332-334`; revision/supersedes at `:352-357`. (source-verified) Fix
assessed **valid as written**.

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

Re-verified: grep over `src/farmbench` finds `rotationDiversityIndex` called only at
`field-history.ts:227` inside `rotationDiversityAdvisory`, and no caller of the
advisory (only a label-string mention at
`runner/lifecycle-drivers-environmental.ts:1746`). (source-verified)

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

Re-verified: `withPlantingHistoryQuality` (`field-history.ts:669`) and
`rotationPenaltyForZone` (`crop-zones.ts:1239`) have definitions only; the live agronomy
call is `zonedRotationPenaltyFactor` at `agronomy.ts:2035`. (source-verified)

---

## R-09 (Low) — Stale line reference for `zonedRotationPenaltyFactor`

- **Evidence class:** source-verified (current) vs historical (lead).
- **File/symbol:** `src/farmbench/engine/agronomy.ts:2035`.
- **Why:** the dated lead cites `agronomy.ts:1507`; the live call is at 2035.
- **Exact fix:** update the documentation/lead; no code change.
- **Positive regression:** grep for `zonedRotationPenaltyFactor(` finds the agronomy call.
- **Negative regression:** n/a (documentation).

Re-verified: the only live call is `agronomy.ts:2035`; the prompt's own
"Current implementation notes" still say `agronomy.ts:1507`, so the stale reference
now lives in the prompt text as well as the dated lead. (source-verified)

---

## Not reproduced

- **R-02** ("live harvest call drops the continuous-corn ceiling context"):
  `crop-completion-harvest.ts:603-608` passes
  `{ fieldHistory, cropId }` to `harvestedYield`, and history is written later
  (line 1526), so the ceiling is applied once without double counting.

Re-verified: `crop-completion-harvest.ts:603-608` passes `{ fieldHistory: field.fieldHistory,
cropId: crop.id }` to `harvestedYield`; `applyHarvestFieldChanges` (history write) is
called at `:1526`. (source-verified) Still not reproducible.

## Counts

Critical 0 · High 0 · Medium 2 · Low 3.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| R-01 | Confirmed (source-verified; prompt's High lead superseded, actual Medium) |
| R-06 | Confirmed (source-verified; fix valid as written) |
| R-07 | Confirmed (source-verified) |
| R-08 | Confirmed (source-verified) |
| R-09 | Confirmed (source-verified; stale ref also present in prompt notes) |
| R-02 | Re-confirmed not reproducible |

Counts: confirmed 5 / corrected 0 / invalidated 0 / new 0.
