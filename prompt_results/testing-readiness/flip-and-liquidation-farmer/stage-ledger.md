# Stage: ledger / clawback reconciliation

Whether cash and receivables reconcile after the haircut with no negative-NAV
leak.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Ledger balance | ledger | n/a | `assertLedgerBalanced` | none | n/a | global + per-posting check | n/a | debits == credits | `src/farmbench/engine/ledger.ts:377-407` | source-verified |
| Deferred clawback | exposure | n/a | `deferredSaleClawbackCents` | none | n/a | none | clawback amount | reduces payout | `src/farmbench/engine/scoring.ts:1317` | source-verified |
| Payout clamp | n/a | final window | `terminalSettlementPayout` | none | n/a | balanced settlement | n/a | `max(0, ...)` | `scoring.ts:1430-1485` | source-verified |
| Settlement posting | n/a | n/a | `terminalSettlementPosting` | posts balanced entries | n/a | once per completion | n/a | returns cash | `src/farmbench/season/attempt.ts:155-170` | source-verified |

## Trace

- `assertLedgerBalanced` checks both the global debit/credit totals and each
  posting, so a liquidation entry cannot be posted one-sided
  (`ledger.ts:377-407`).
- `terminalSettlementPayout` subtracts the deferred-sale clawback and accrued
  liabilities from the liquidation total, then clamps to `[0, min(gross, residualAssets)]`
  (`scoring.ts:1470-1476`), so a payout can never be negative.
- `terminalSettlementPosting` runs only on the forced-liquidation basis and
  returns balanced entries plus resulting cash (`lat.md/scoring.md:27`).

## Conclusion

Fully functional by source reading. No negative-NAV leak: the payout floor is
zero and the ledger is asserted balanced.
