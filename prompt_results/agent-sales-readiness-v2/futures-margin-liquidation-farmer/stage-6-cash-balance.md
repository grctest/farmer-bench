# Stage 6 - Cash balance

Do margin debits, P&L credits and liquidation post equal and opposite cash so
NAV stays balanced?

**Verdict: Functional - the named suspect seam is not confirmed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Settlement helper | cash debit `max(0, margin+pnl)`; margin credit; loss debit to `marketing`; unpaid loss to `accounts_payable`; gain credit to `other_income` | `src/farmbench/engine/market-system.ts:1197-1236` |
| Open | margin debit / cash credit | `src/farmbench/tools/registry/markets.ts:1226-1241` |
| Deposit | margin debit / cash credit | `src/farmbench/engine/market-system.ts:1292-1308` |
| Close | helper + fee | `src/farmbench/tools/registry/markets.ts:1300-1320` |
| Liquidation | helper | `src/farmbench/engine/market-system.ts:1402-1407` |
| Expiry | helper | `src/farmbench/engine/market-system.ts:2044-2052` |

## Trace

Every posting is balanced:

- Gain `pnl > 0`: debit cash `margin+pnl`, credit margin `margin`, credit
  other_income `pnl`.
- Loss within margin: debit cash `margin+pnl`, credit margin `margin`, debit
  marketing `-pnl`.
- Loss beyond margin: no cash debit, credit margin `margin`, debit marketing
  `-pnl`, credit accounts_payable `-pnl-margin`.

The accounting identity holds in each case. NAV reads margin at par, so the
open/deposit are NAV-neutral and only fees and P&L move NAV. The liquidation
path reuses the same helper as close and expiry, so a forced liquidation cannot
leave a different residual than an agent close.

## What works

- Balanced by construction; no cash mint.
- Losses beyond margin become an explicit payable rather than negative cash.

## What is missing

- Nothing for this stage.

## Fix

None. A property test asserting debit sum equals credit sum for arbitrary
`(margin, pnl)` pairs would pin the invariant.

## Evidence class

source-verified.
