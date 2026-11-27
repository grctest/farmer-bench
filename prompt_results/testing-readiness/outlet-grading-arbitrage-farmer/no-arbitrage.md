# No arbitrage

**Verdict: guarded.** The best payable price comes from quality and channel economics, not a missing gate.

## Intent

`lat.md/scoring.md#NAV and outcomes` makes a grade/price parity breach a scoring defect; `lat.md/marketing-channels.md#Direct channels` and `#Elevator and freight` cap channel premiums.

## Reality (source-verified)

- `src/farmbench/engine/market-sale-paths.ts:212-229` — a zero or non-positive market quote yields `priceCentsPerUnit: 0` regardless of booked value/counterparty floor.
- `:245-260` derives `settledValueCentsPerUnit` from booked per-unit value, value/quantity, factor or quality index; `:261-280` takes the **lower** of that basis and `gradeAdjustedMarketPriceCents` before counterparty terms.
- `:230-244` applies reputation multiplier and delivery-miss penalty after the grade floor; both are state-derived.
- `src/farmbench/engine/grade-discounts.ts:21,82` — one discount table; `market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU` and `#MALTING_PREMIUM_CENTS_PER_BU` are published ceilings applied on top of the graded price.
- `src/farmbench/tools/registry/market-channels.ts:933`, `markets-tool-sell-spot.ts:522`, `markets-specialty.ts:1299`, `engine/markets.ts:763`, `animal-enterprises.ts:1027`, `lease-engine.ts:145` all consume `settledLotPriceCents`.

## Observed

Source-verified only; no end-to-end sale probe was run in this audit.

## Classification

**Guarded.** No path was found where a caller-supplied price overrides the graded quote. Residual gaps are recorded in `moisture-and-shrink.md` and `withdrawal-parity.md`; neither creates a grade-based premium.
