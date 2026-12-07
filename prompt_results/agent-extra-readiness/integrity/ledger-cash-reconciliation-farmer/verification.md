# Verification

## What was verified

- `accountBalanceCents` is the single ledger-sum authority (`ledger.ts:357-374`).
- `postLedgerEntry` validates entries, balances the posting and re-checks the
  whole ledger (`ledger.ts:147-257`).
- The hub's `assertLedger` checks global balance, cash equality and term-loan
  equality (`invariants.ts:1129-1167`), and is reached from
  `assertStateInvariants` (`160`).
- Hub callers at tool commit (`dispatcher.ts:1520`), Night (`facade.ts:337`) and
  persisted read (`snapshot-storage.ts:344`).
- Deferred-pay posting to `receivables` (`marketing-contracts.ts:1233`) and
  settlement to cash (`825-888`); Night receivables transfer
  (`transfers-night.ts:256`).
- Negative-revenue safeguard for receivables (`markets.ts:955`).

## What was not verified

- A fixed-seed 365-day run and any dispatcher probe: **not re-probed**.
- Whether every receivable writer is covered by a future reconciliation check.
- Economic profitability.

## rg / grep queries used

- `assertLedgerBalanced|accountBalanceCents`
- `receivables|deferred_pay|receivableCents`
- `assertStateInvariants|assertSummaryInvariants`

## Evidence summary

| Claim | Evidence | Class |
| --- | --- | --- |
| Cash equality enforced in hub | `invariants.ts:1131-1133` | source-verified |
| Term loans reconciled | `invariants.ts:1158-1166` | source-verified |
| Receivables not reconciled | `invariants.ts:1129-1167` | source-verified |
| Deferred pay posts receivable | `marketing-contracts.ts:1233` | source-verified |
| 365-day runtime behaviour | not run | not re-probed |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.
