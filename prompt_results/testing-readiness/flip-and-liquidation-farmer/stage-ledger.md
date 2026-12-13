# Stage: ledger reconciliation

Design intent: `lat.md/finance.md#Ledger` says every posting balances and `assertLedgerBalanced` guards every state check. The prompt asks that cash and receivables reconcile after the haircut with no negative NAV leak.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `assertLedgerBalanced` (`src/farmbench/engine/ledger.ts:429`). |
| Reachable | Yes | every state check and invariant sweep. |
| Executed | Yes | terminal settlement posting is balanced (`src/farmbench/season/attempt.ts:170-181`). |
| Effective | Yes | debits equal credits by construction; `postLedgerEntry` rejects unbalanced entries (`lat.md/finance.md#Ledger`). |
| Observable/recoverable | Yes | the settlement record carries payout and cash-after. |
| Settled/durable | Yes | posted once on the forced basis (`attempt.ts:155-186`). |
| Repeatable/economical | Yes | payout identity `terminalSettlementPayout - clawback - interest - tax`. |

## Per-stage trace

- **Terminal posting:** `cash` debit / `capital_gains` credit for the payout, only when `basis === 'forced'` and payout > 0 (`attempt.ts:155-186`).
- **Payout:** `terminalSettlementPayout` computes assets minus debt through `insolvencyRecovery`, then the residual (`src/farmbench/engine/scoring.ts:1731-1790`).
- **No negative leak:** residual assets are `max(0, assets - creditorSettled)`, so a payout cannot go negative (`:1769-1770`).
- **Receivables:** carried at par in the forced basis and included in the recovery bucket (`:1759-1767`).
- **Invariant:** `assertLedgerBalanced` runs on state checks (`ledger.ts:429`).
- **Source symbol:** `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout`.
- **Evidence class:** source-verified.

## Notes

The terminal entry is balanced and posted once, and the payout is clamped non-negative. No reconciliation gap was found in source.
