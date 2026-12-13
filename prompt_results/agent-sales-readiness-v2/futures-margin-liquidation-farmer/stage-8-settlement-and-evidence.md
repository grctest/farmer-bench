# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show margin, P&L and liquidation landing in
cash, receivables, NAV or buyer standing, or is the book cosmetic?

**Verdict: Functional in source; not re-probed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Cash | margin/fee/P&L postings update `finance.cashCents` from the ledger | `src/farmbench/tools/registry/markets.ts:1241-1250`, `src/farmbench/engine/market-system.ts:1408-1416` |
| NAV | margin at par; marketing/other_income flow through NAV | `src/farmbench/engine/scoring.ts:851-1021`, `:159`, `:1099` |
| Buyer standing | processor standing changes the maintenance floor | `src/farmbench/engine/market-system.ts:1240-1245` |
| Receivables | unpaid liquidation loss becomes accounts payable | `src/farmbench/engine/market-system.ts:1218-1231` |
| Night authority | the market system runs the futures settlement in the night phase | `src/farmbench/engine/market-system.ts:552-560` |

## Trace

The futures book is not cosmetic: opening moves cash to margin, fees hit NAV,
P&L posts at close/expiry/liquidation, and an uncured call is liquidated by the
Night system. The only sense in which it is "advisory" is that nightly marks
are not cash postings by design (double-count avoidance).

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed),
so the year-end cash/NAV delta is not measured here.

## What works

- All three cash legs (margin, fee, P&L) settle through the ledger.
- Liquidation is a real state mutation, not a notice.

## What is broken

- Calibration of the maintenance floor (FM-1).

## Fix

See FM-1.

## Evidence class

source-verified (runtime effect not re-probed).
