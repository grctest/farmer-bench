# Stage 4 - Forced treatment: does it condemn lots and dock standing?

Verdict: **WORKS**.

## Evidence

- `forcedTreatmentCondemnsLot(supersOn)` returns `supersOn`
  (`operational-rule-helpers.ts` 93-96); `forcedTreatmentCondemnedKg` returns
  the stored honey when the lot is condemned (42-50), and
  `forcedTreatmentStandingHit()` is the published 5 points (34-37, 52-56).
- `manage_bees treat` with `force: true` and honey on the hive zeroes the
  colony honey, sets `chemicalResidueViolation`, posts a balanced
  losses/inventory condemnation entry at catalog honey value, and docks buyer
  standing by 5 (registry-livestock-bees-actions.ts 693-798).
- The residue flag blocks all honey sale through `apiarySaleBlocked`
  (`food-safety.ts` 1008-1024) until `clear_honey_residue` after disposal or a
  verified re-sample (`food-safety.ts` 1031-1052; tool
  `food-safety-residue-lab.ts` 308-352).

## Notes

- Without `force`, a treatment with supers on is refused with
  `LABEL_VIOLATION` (596-609), so a forced treatment is a deliberate choice.
- The honey value booked as loss uses the catalog base price, not the lot's
  actual grade (`registry-livestock-bees-actions.ts` 704-712), so the
  condemnation may under- or over-state the real inventory value.

## Fix

- Value the condemned honey from the persisted colony grade
  (`honeyGradeFromHiveState`) rather than the catalog base price.
