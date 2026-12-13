# Stage 4 - Grade discount

**Question:** does `gradeDiscountFromPriceCents` agree numerically with the discount applied by the live ticket path?

## What works (source-verified)

- `gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:385-391`) is `round(price × quantity × rate)` with the rate from `GRADE_DISCOUNTS` (default 5% for an unknown grade).
- The **actual** grade adjustment on the settlement price is `qualityAdjustedPriceCents` (`market-sale-paths.ts:398-406`), called by `settledLotPriceCents` (`:562-565`). It is the same canonical table but rounds per unit: `round(price × (1 − rate))`.
- `gradeDiscountFromPriceCents` has exactly one live call in the settlement handler (`src/farmbench/tools/registry/logistics.ts:1876-1880`), and its result `canonicalGradeHaircutCents` is only echoed in the tool result (`:2102`). It does not enter any ledger amount or the ticket net.

## What is broken or missing for an agent

1. **The two numbers do not agree exactly (F30-07).** Per-unit rounding versus total rounding diverges by up to about one cent per bushel. Worked example from the published table: market 537 c/bu, US No. 3 (5%), paid quantity 333 bu. Canonical helper: `round(537 × 333 × 0.05) = 8,941 c`. Embedded in price: `537 × 333 − 333 × round(537 × 0.95) = 178,821 − 169,830 = 8,991 c`. A 50-cent disagreement is displayed on the same result as two different "grade discount" figures.
2. **The ticket's `grade_discount` line is a residual, not a grade discount (F30-07).** `gradeHaircutCents = ticketGross − ticketShrink − round(paidQuantity × priceBeforeCertification)` (`logistics.ts:1885-1894`). It absorbs reputation terms, malting premium, certification and any lot-value cap, and it is exactly **zero** whenever `priceBeforeCertification >= marketPrice` (because `ticketPrice = max(market, priceBeforeCertification)`), even though a real grade haircut was applied. An agent reading the ticket cannot separate grade from counterparty effects.
3. **The docs overstate the helper's authority (F30-07).** `lat.md/marketing-channels.md` (`Elevator and freight`) says "the live grade discount is the rate-based `gradeDiscountFromPriceCents`". In code it is a display readout; the payable discount is `qualityAdjustedPriceCents` inside `settledLotPriceCents`.
4. **The canonical readout ignores lot value and buyer terms.** `canonicalGradeHaircutCents` is computed from the raw market quote, while the paid price may be capped by the lot's booked value or lifted by buyer premium/basis (`logistics.ts:1754-1807`), so it can be larger or smaller than any actual deduction.

## How to fix

- Derive the ticket lines from named effects instead of one residual: `grade_discount` from the canonical rate applied to the same per-unit price the settlement used, `reputation_adjustment` from `(priceMultiplier × termsMultiplier − 1)`, `malting_premium`, and `lot_value_cap`. Then the lines sum to the net by construction and each has one meaning.
- Alternatively rename the residual to `price_reconciliation` and keep `canonicalGradeHaircutCents` as a clearly labelled reference only.
- If exact agreement is required, make `qualityAdjustedPriceCents` delegate to the same total-rounding helper (or vice versa) so one function owns the arithmetic.
- Correct `lat.md/marketing-channels.md` to name `qualityAdjustedPriceCents` as the payable grade authority and `gradeDiscountFromPriceCents` as the readout.

## Evidence

- Source symbols: `gradeDiscountFromPriceCents`, `qualityAdjustedPriceCents`, `settledLotPriceCents`, `buildSettlementTicket`.
- Live-caller chain: `settle_elevator` (`logistics.ts:1411`) -> `settledLotPriceCents` (`:1754`) -> `qualityAdjustedPriceCents` (`market-sale-paths.ts:562-565`); readout: `logistics.ts:1876` -> `:2102`.
- Arithmetic above uses only the published constants in `src/farmbench/engine/grade-discounts.ts:21-65`; no runtime probe was run.
