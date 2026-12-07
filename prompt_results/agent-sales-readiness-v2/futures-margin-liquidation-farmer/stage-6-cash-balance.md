# Stage 6 - Cash balance and NAV

Do margin debits, P&L credits and liquidation post equal and opposite cash so NAV stays balanced?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Settlement helper is balanced | `futuresSettlementEntries` `src/farmbench/engine/market-system.ts:1060-1102` | source-verified (arithmetic) | Pass |
| Ledger rejects unbalanced postings | `postLedgerEntry` `src/farmbench/engine/ledger.ts` (chart `:64`) | source-verified | Pass |
| Margin is a NAV asset | `ledger.ts:64`; `scoring.ts:695`, `:813`, `:841` | source-verified | Pass |
| Losses beyond margin become payable | `market-system.ts:1086-1093` | source-verified | Pass |
| Initial margin is a transfer, not an expense | `registry/markets.ts:1149-1165` | source-verified | Pass |

## Arithmetic check

Let margin `m > 0` and P&L `p`.

- `p >= 0`: debits `m + p` (cash); credits `m` (margin) + `p` (other_income). Balanced.
- `-m <= p < 0`: debits `(m + p) + (-p) = m` (cash + marketing); credits `m` (margin). Balanced.
- `p < -m`: debits `-p` (marketing); credits `m` (margin) + `(-p - m)` (accounts_payable). Balanced.

## What works

Every branch balances by construction, and an adverse hedge can never throw an unbalanced-ledger error. Cash, margin and payable together preserve NAV except for the realized P&L, which is correctly an income/expense.

## What is broken

Gains credit `other_income` while losses debit `marketing`; the net is right but the P&L presentation is asymmetric and makes a hedge's result harder to read. No futures fee/interest means the cash book overstates a round trip.

## How to fix

Use one symmetric P&L account (or a dedicated `futures_pnl`) for both directions. Add the fee band from stage 3.
