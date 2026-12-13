# Findings and fixes - pivot / water right / field seam

Ranked Critical / High / Medium / Low. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days. All findings source-verified; none
runtime-probed.

## SEAM-01 - Feasibility gate commits normalized water state

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `assertIrrigationOrderGates`
  `src/farmbench/tools/registry/field-work-irrigation-gates.ts:133-135`;
  `checkIrrigationFeasibility` `src/farmbench/engine/water-rights.ts:674-680`;
  `ensureFieldWater` `water-rights.ts:180-216`.
- **Why it matters:** a check commits `feasibility.water`, which includes the
  yearly `usedMl` reset and a lazily created default right/well. If the order is
  later cancelled, the state change stays. It is bounded and idempotent, but a
  gate with a side effect is easy to mis-reason about.
- **Exact fix:** either keep `checkIrrigationFeasibility` pure (return a
  candidate and let the settlement path normalize) or document and name the
  commit explicitly in the tool result.
- **Positive regression:** first irrigation of a new year resets `usedMl` once.
- **Negative regression:** cancelled order leaves `water` byte-identical.

## SEAM-02 - Settlement does not re-check the right's acreage

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `applyIrrigateCompletion`
  `src/farmbench/engine/water-rights.ts:1743-1759`; order-time gate
  `:722-733`.
- **Why it matters:** a right replaced with a smaller-acres right between
  booking and completion would still settle the full order acres as long as
  volume and well capacity remain.
- **Exact fix:** re-check `order.acres > right.acres` in `applyIrrigateCompletion`
  and fail the order with `WATER_RIGHT_ACREAGE_EXCEEDED` (or clamp to
  `right.acres`).
- **Positive regression:** same right at booking and completion -> unchanged.
- **Negative regression:** replace the right with a 1-acre right -> explicit
  rejection, no soil water.

## SEAM-03 - The pivot has no NAV of its own

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `waterRightCapitalCents` `src/farmbench/engine/scoring.ts:413-428`;
  no pivot/tile entry in `computeDetailedNav` `:818-874`; `servicePivot`
  `src/farmbench/engine/water-operations.ts:633-696`; `hasIrrigationSystem`
  `src/farmbench/engine/water-rights.ts:1144-1158`.
- **Why it matters:** `servicePivot` can mark a parcel-feature pivot as tracked
  (`pivotUniformityPct`) and thus expose the field to winterisation/burst
  liability, while the pivot capital is only counted when a machinery record
  exists. The water right is counted once; the pivot itself can be zero.
- **Exact fix:** price a field's pivot at the equipment catalog value when
  `irrigation_pivot` is a parcel feature and no machinery record exists, or
  require a machinery record in `servicePivot`.
- **Positive regression:** pivot machine registered -> machinery NAV counts it
  once.
- **Negative regression:** no machine and no feature -> no pivot liability.

## Summary
- Critical: 0
- High: 0
- Medium: 0
- Low: 3 (SEAM-01, SEAM-02, SEAM-03)
