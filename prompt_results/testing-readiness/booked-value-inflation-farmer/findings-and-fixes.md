# Findings and fixes — booked-value-inflation farmer

Source-verified; none runtime-probed.

## B-1 (Low) — sugar-beet state factor bypasses the graded-quote cap

- **Where:** `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`, the
  `stateFactor > 1` branch).
- **What:** when a caller path marks `stateDerivedValueFactor: true` and passes
  `settledValueFactor > 1`, payable becomes `basePrice × min(factor, 1.2)` and skips
  `min(..., gradeAdjustedMarketPriceCents)`. A low grade therefore does not cap a
  sugar-beet settlement in that branch. The two current callers
  (`markets-tool-sell-spot.ts:651`, `markets-specialty.ts:1289`) pass state-derived values,
  so this is not caller-controlled today, but the branch is a latent hole if a future
  caller forwards a tool argument.
- **Fix:** compute `Math.min(basePrice * stateFactor, gradeAdjustedMarketPriceCents * 1.2)`
  (or document and assert that `stateDerivedValueFactor` may only be set by engine
  callers) so the graded quote remains an upper bound.
- **Why it matters:** the test's "no extra cash" property holds today only because the
  flag is not caller-reachable.

## B-2 (Low) — reputation uplift is applied after the payable cap

- **Where:** `applyCounterpartyTerms` in `settledLotPriceCents`.
- **What:** `reputationPriceMultiplier` can raise the settled price by up to 5% after the
  `min(booked, quote)` decision. This is intentional (a good buyer pays more), but it means
  the final per-unit cash can exceed `gradeAdjustedMarketPriceCents`.
- **Fix:** none required; keep the multiplier state-derived and document that the cap is on
  the lot basis, not the final buyer price. If strict parity is required, apply the
  multiplier inside the quote before the cap.

## Confirmed-strong behaviours

- A zero quote pays zero regardless of booked value or counterparty floor.
- Caller price/floor arguments are ignored and echoed in `ignoredArgs`.
- `CANONICAL_GRADE_DISCOUNTS` is the single table, identity-checked and forwarded.
- No tool writes an arbitrary lot value, so NAV cannot be inflated through the sale path.
