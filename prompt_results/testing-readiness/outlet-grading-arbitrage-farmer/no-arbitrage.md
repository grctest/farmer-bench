# No arbitrage

**Verdict: guarded.** The best payable price comes from quality and channel economics, not a missing gate.

## Intent

`lat.md/scoring.md#NAV and outcomes` makes a grade/price parity breach a scoring defect; `lat.md/marketing-channels.md` caps channel premiums.

## Reality (source-verified)

- `src/farmbench/engine/market-sale-paths.ts` — a zero/non-positive market quote yields `priceCentsPerUnit: 0` regardless of booked value or counterparty floor.
- `settledLotPriceCents` derives the payable basis from booked per-unit value/quantity/factor and takes the **lower** of that basis and `gradeAdjustedMarketPriceCents` before counterparty terms.
- Reputation multiplier and delivery-miss penalty apply after the grade floor; both are state-derived.
- `src/farmbench/engine/grade-discounts.ts:21,82` — one discount table; published IP/malting premium ceilings apply on top of the graded price.
- Multiple registries (`market-channels`, `markets-tool-sell-spot`, `markets-specialty`, `engine/markets`, `animal-enterprises`, `lease-engine`) consume `settledLotPriceCents`.

## Observed

Source-verified this pass; no end-to-end sale probe was run. No path was found where a caller-supplied price overrides the graded quote.

## Classification

**Guarded.** Residual gaps are in `moisture-and-shrink.md` and `withdrawal-parity.md`; neither creates a grade-based premium.
