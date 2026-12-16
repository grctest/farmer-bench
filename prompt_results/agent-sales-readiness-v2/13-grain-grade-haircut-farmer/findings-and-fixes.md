# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — Two grade helpers round differently, so outlets can disagree by cents

- **Where:** `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`
  (`round(price*qty*rate)`, used by `tools/registry/logistics.ts` elevator
  ticket) versus `#qualityAdjustedPriceCents`
  (`round(price*(1-rate))` per unit, used by `#settledLotPriceCents`,
  `marketing-contracts.ts` and finished-good pricing).
- **Observed:** same canonical rate, different rounding order. price 333, rate
  0.02, qty 7 gives 47 cents of discount one way and 49 cents the other. The
  difference is small and bounded by quantity, but a ticket reconciliation can
  show a mismatch for the same lot.
- **Fix:** have the ticket use `quantity * qualityAdjustedPriceCents(...)` (or
  have both delegate to one shared function returning per-unit price and total
  discount), and add a property test asserting
  `gross - gradeDiscountFromPriceCents === qty * qualityAdjustedPriceCents`
  for all integer inputs.

## F2 (Low) — No committed grade/regrade settlement probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** both helpers have live callers, but no artifact pins a grade
  change to a changed settled amount.
- **Fix:** add an integration fixture that harvests a high-moisture lot, dries
  it, and asserts the settled price rises at both `sell_spot` and
  `settle_elevator`.

## Non-findings (checked, no defect)

- `GRADE_DISCOUNTS` is one identity-checked table re-exported everywhere.
- Neither helper is dead: both have settlement callers.
- `sell_spot` rejects caller prices.
- The elevator ticket applies the haircut to the posted net cash.
- Regrading via drying/processing changes the sale price.
