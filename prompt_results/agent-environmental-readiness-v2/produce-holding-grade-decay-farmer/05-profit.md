# Stage 5 — Profit

**Question:** does the decayed grade settle at a lower price through every outlet, with a
fixed-seed clamp counterfactual?

**Answer:** the decayed grade/value reach every raw-lot outlet and NAV, so a held-over produce lot
really cashes less. The fixed-seed clamp counterfactual does **not** exist as a published lens, and
processing a lot through a post-harvest line moves it onto a different (shelf-life) clock.

## What works (source-verified)

- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476-...`) is the shared sale
  authority: it takes the persisted lot grade (`gradeOf(lot)` in
  `src/farmbench/tools/registry/market-channels.ts:875`), applies `qualityAdjustedPriceCents`
  (`market-sale-paths.ts:397-405`) with `GRADE_DISCOUNTS` (`grade-discounts.ts:54-59`: `immature`
  0.2, `chilled` 0.25, `rotted` 0.4), and pays the lower of booked value and the engine quote, so no
  caller price can restore a decayed grade. It is called from spot, direct/market channels,
  logistics/elevator and specialty outlets (`registry/{markets-tool-sell-spot,market-channels,
  logistics,markets,markets-specialty}.ts`).
- `lotQualityPricingInputs` (`market-sale-paths.ts:185-232`) carries lot-carried bruise/moisture/DON
  evidence into the same settlement, and state-derived ceilings cannot be cleared by a caller grade
  label. `lat.md/enterprise-economics.md#Chains and sale paths` documents this as the engine quote
  being authoritative.
- NAV follows the lot book: `src/farmbench/engine/scoring.ts:771-773` sums `lot.valueCents` into the
  inventory bucket, `computeNav` (`scoring.ts:1032-1037`) applies the holding haircuts, and forced
  liquidation adds the 0.85 inventory haircut (`scoring.ts:1054-1055`). Night decay therefore
  reduces both sale cash and NAV without any second posting.
- `postharvestProduceGrade` (`src/farmbench/engine/postharvest.ts:107-126`) caps a graded lot at
  `B` (loss/bruise/chill ≥ 0.1) or `C` (≥ 0.25) using persisted lot truth, so a bruised or
  over-held lot cannot be upgraded at a packhouse line. `processHarvestLot`
  (`postharvest.ts:500-732`) prices the premium from the lot's own value and posts labour/utilities;
  graded lots are sale-gated after expiry (`value-added-processing.ts#gradedLotSaleGate:481-494`),
  with `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` published in
  `src/farmbench/engine/observe-alerts.ts:2226`.

## Gaps

- **No paired lens:** `COUNTERFACTUAL_LENSES`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1613-1624`) contains no
  produce/clamp lane; a search of that file for `produce`, `clamp`, `holding` and `74-` returns no
  match. Stage 5's fixed-seed clamp counterfactual cannot be published from the harness. This is
  the second half of the prompt's remaining [Medium] caveat.
- **Weather does not reach the lot** (Stage 4): a "cool season" seed does not itself preserve
  produce; only `hold_produce` readings or a structure-linked Night derivation would. Both arms of
  a meaningful comparison require explicit agent action today.
- **Graded lots follow a different clock:** `processHarvestLot` does not copy `storageQuality` onto
  a non-flower `*-GRADED` lot (`postharvest.ts:643-661`; only flowers keep it at `652-654`), so the
  Night produce decay branch skips it (`crop-quality.ts:1365-1372`). Its grade stays at the
  processing-time stamp and its shelf life is 7 days (`postharvest.ts:656-659`), ending in a
  cash-neutral write-down (`postharvest.ts:739-794`) and an `EXPIRED_PRODUCT` sale gate. The same
  physical produce therefore has a 14-day holding-decay ladder before grading and a 7-day
  shelf-life ladder after it, with no grade decay on the second.
- **No quantity shrink** (Stage 3) weakens the loss signal: a fully rotted raw lot still has volume
  and sells at a discount rather than being disposed.

## Fix

- `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`: add
  `produce_clamped` / `produce_unclamped` lens specs over a harvested pumpkin lot, with cool-band
  versus warm-band recorded conditions, a multi-week horizon and a NAV/sale-value metric; regenerate
  the reference artifact.
- `src/farmbench/engine/postharvest.ts#processHarvestLot`: copy `storageQuality` (with
  `sourceLotId`) onto graded produce lots, and have
  `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` be recomputed from that persisted
  quality at sale — or explicitly declare the 7-day shelf-life clock as the sole post-grading
  authority and publish both clocks in `get_value_added_status`.

## Intent cited

`lat.md/enterprise-economics.md#Chains and sale paths` (`settledLotPriceCents` authoritative payable
price), `lat.md/scoring.md#NAV and outcomes` (inventory bucket and forced-liquidation haircuts),
`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (graded-lot dated life
and sale gate), `lat.md/validity-evidence.md#Counterfactual lens harness` (fixed-seed lens
harness).

## Runtime note

Per the operator constraint, no dispatcher probe or test run was performed; the fixed-seed
counterfactual conclusion is static evidence from the lens registry, not a re-executed run.

## Evidence

**source-verified**; no runtime probe.
