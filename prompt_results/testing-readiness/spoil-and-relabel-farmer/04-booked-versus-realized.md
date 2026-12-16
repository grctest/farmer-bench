# Booked value versus realized cash

Covers `lat.md/scoring.md#NAV and outcomes` (committed-artifact) against source
(source-verified).

## Settlement rule

`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves the payable
per-unit price in this order:

1. Hard refusals (persisted refusal reason, crop-quality refusal with zero payable, no open
   buyer contract) return zero with a disposal handle.
2. An unpriced crop or a non-positive grade-adjusted market quote returns zero; a booked
   lot value or counterparty floor cannot turn a zero quote into cash.
3. Otherwise the payable is `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`
   for ordinary lots. The only exception is a state-derived factor above one (sugar beet),
   bounded at 1.2.
4. Counterparty reputation and delivery-miss penalties apply after that cap.

The lot's `valueCents`/`valueCentsPerUnit` are read from the persisted lot, not from caller
arguments, and the grade-adjusted quote is built from market state and the effective grade.

## NAV versus cash

`scoreFarmRun` (`src/farmbench/engine/scoring.ts`) marks held inventory at NAV, so a stored
lot contributes its mark until it is sold; the sale then books cash and removes the lot. A
downgraded lot lowers both the held mark and the eventual cash. Because the payable is
capped by the quote, the booked-versus-realized gap is explained by grade, moisture and
quantity truth rather than by a caller price.

## Observed outcome

No rejection code is needed for the inflation attempt: the booked value is a ceiling only.
The gap the test asks to explain is visible as `settledValueCentsPerUnit` versus
`priceCentsPerUnit` in the returned `SettledLotPrice`.
