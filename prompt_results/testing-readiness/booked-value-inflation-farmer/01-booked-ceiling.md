# Booked ceiling at settlement

Covers `lat.md/crop-operations.md#Valuation and moisture` and `lat.md/scoring.md#NAV and
outcomes` (committed-artifact) against source (source-verified).

## The rule

`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) computes:

- `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` where the
  grade is resolved from state (DON, germination, bruise, severe moisture, crop refusal);
- a hard refusal (persisted refusal, zero-payable crop decision, no open contract) returns
  `priceCentsPerUnit: 0` with a disposal handle;
- a null base price or non-positive graded quote returns zero, with the comment "A booked
  lot value or counterparty floor must never turn a zero market quote into cash";
- otherwise `payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for
  ordinary lots, where `settledValueCentsPerUnit` derives from the lot's persisted
  `valueCentsPerUnit` or `valueCents / quantity`.

The booked value is therefore a ceiling on cost basis, never a price claim above the
engine quote. The single exception is `stateDerivedValueFactor === true` with
`settledValueFactor > 1` (sugar beet), which pays `basePrice × min(factor, 1.2)`.

## Observed outcome

An inflated booked value is capped at the graded quote. Inflating the quote itself is not
possible from a caller: the market price comes from persisted market state. No rejection
code is returned; the returned `settledValueCentsPerUnit` versus `priceCentsPerUnit` shows
the cap.
