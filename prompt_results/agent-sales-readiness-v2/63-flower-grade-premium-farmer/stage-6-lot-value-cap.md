# Stage 6 — Lot value cap

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with an inflated booked lot value and a zero market quote; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source shows the payable price is `min(settledValue, gradeAdjustedQuote)` (`:270-281`) and a non-positive quote returns zero cash (`:221-229`).
- Source symbols inspected: `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`), `#qualityAdjustedPriceCents` (`:158-166`), `#isPositive` (`:194-196`).

Booked value is a cost basis only; it can reduce but never exceed the graded engine quote, and a zero quote cannot be lifted.
