# Stage 3 - Pricing and settlement math

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Settlement entries | `futuresSettlementEntries(marginCents, pnlCents)` | `engine/market-system.ts:1060-1102` | source-verified |
| Cash returned | `max(0, margin + P&L)` | `market-system.ts:1064` | source-verified |
| Loss beyond margin | booked to `accounts_payable` | `market-system.ts:1080-1093` | source-verified |
| Gain | credited to `other_income` | `market-system.ts:1094-1099` | source-verified |
| Mark price | convergence blend over `FUTURES_CONVERGENCE_DAYS` | `engine/markets.ts:664-693` | source-verified |
| Term quote | seasonal path + bounded carry | `engine/markets.ts:616-658` | source-verified |
| Close path | `close_position` settles through the same helper | `tools/registry/markets.ts:1216-1237` | source-verified |
| Expiry path | `settleExpiredFutures` settles through the same helper | `market-system.ts:1800-1816` | source-verified |

## Trace

P&L is `round((mark - entry) * quantity * direction)` with `direction = +1` long, `-1` short. Marks are integer cents derived from market state. The settlement posting balances in both branches: when `margin + P&L < 0`, cash back is 0 and the unpaid loss is credited to `accounts_payable`; when positive, cash back is `margin + P&L` and the margin credit plus gain credit equal the debits. Caller prices cannot enter: `close_position` and expiry both recompute the engine mark.

## Stage verdict

**Fully functional** for the settlement maths. The only caveat is downstream NAV treatment of the `accounts_payable` balance, which is a ledger account, not a dated payable record (see stage 9).
