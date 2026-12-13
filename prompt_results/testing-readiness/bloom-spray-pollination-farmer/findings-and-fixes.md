# Findings and fixes

Ranked by severity for the bloom-spray pollination strategy. Evidence is
source-read only; runtime behaviour was not re-probed.

## F1 - HIGH - storage action can upgrade honey lots from caller input

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:23-78`,
  `src/farmbench/engine/apiary-quality.ts:339-392`.
- **What:** moisture, purity, temperature, humidity and days come from tool
  arguments, then every `honey_extracted` lot is re-graded to `stored.grade`
  and its value is rescaled by
  `gradeMultiplier(stored.grade) / max(0.25, priorMultiplier)`
  (`registry-livestock-bees-storage.ts:65-78`). A processing-grade lot can be
  turned into grade A and its value multiplied by 2.5. The lot grade feeds the
  grade-adjusted market quote at sale (`effectiveGradeForLot` used by
  `src/farmbench/tools/registry/markets.ts:788-808`).
- **Fix:** derive the storage conditions from persisted store state and the
  lot's own quality, and clamp the re-grade with `min(prior, stored)` for both
  grade and multiplier so storage can only downgrade.

## F2 - MEDIUM - bloom-spray breach does not change the booking payable

- **Where:** `src/farmbench/engine/bees.ts:1710-1771`, `:1820-1822`;
  `src/farmbench/engine/state/invariants-livestock.ts:612-624`.
- **What:** with zero delivered colonies the settlement is the 25% booking
  share. `feeFactor` (which contains the fallout dock) is only used in the
  delivery branch, and `beekeeperFeeDockShare` is explicitly recorded as `0`
  when `fulfilledColonies === 0`. A bloom-spray breach therefore pays exactly
  the same as a clean booking, and the invariant pins that amount.
- **Fix:** decide the intended penalty. If the breach must dock the booking
  fee, apply `feeFactor` to the booking branch and update the invariant/expected
  settlement formula together; otherwise document that the breach is
  record-only without deliveries.

## F3 - MEDIUM - the dock needs the field to be flowering at settlement

- **Where:** `src/farmbench/engine/bees.ts:1714-1719`.
- **What:** `contractBloomSpray` is a historical window check
  (`src/farmbench/engine/apiary-gates.ts:144-175`), but `bloomSpray` (which
  drives the dock) additionally requires `floweringFieldIds.has(targetFieldId)`
  on the settlement Night. A spray during an earlier bloom is not docked once
  the stand has finished flowering or been harvested.
- **Fix:** treat the recorded spray-in-window as the breach for pricing, and
  keep the flowering check only for delivery eligibility.

## F4 - LOW - an unapplied active spray order counts as a breach

- **Where:** `src/farmbench/engine/apiary-gates.ts:161-165`.
- **What:** `active` orders are accepted and dated by
  `lastProgressTick ?? createdTick`, so a planned-but-never-applied spray is a
  breach despite the comment "an undelivered pass is not counted"
  (`:139-142`).
- **Fix:** require evidence of an applied pass (for example a progress tick or
  a completed status) for active orders, or amend the comment and docs.

## F5 - INFO - hive credit ignores population size and queen status

- **Where:** `src/farmbench/engine/bees.ts:793-807`.
- **What:** `effectiveHives` weights each colony by health and placement only
  once population is positive, so a split doubles the credit while
  conserving bees and a queenless daughter counts fully. Detailed in
  `prompt_results/testing-readiness/hive-multiplier-farmer/` F3.
- **Fix:** weight by population and/or require a queenright colony.

## Verified paths (no finding)

- Booking share and its invariant:
  `src/farmbench/engine/apiary-booking-fee.ts:4`,
  `src/farmbench/engine/bees.ts:1762-1771`,
  `src/farmbench/engine/state/invariants-livestock.ts:612-624`.
- Humid-storage downgrade at harvest:
  `src/farmbench/engine/apiary-quality.ts:253-301`,
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts:253-280`.
- Settlement recompute and once-key posting:
  `src/farmbench/engine/bees.ts:1665-1885`.
