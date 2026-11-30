# Stage 7 — Single posting of cash and receivables — flower budget

Verdict: **Functional**. Florist sales settle graded lots once through the shared ledger and lien guard; no double-post path found. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `postLedgerEntry` single posting | source-verified | `engine/ledger.ts#postLedgerEntry` | present |
| Settlement ticket reconciles receivables | source-verified | `elevator.ts#buildSettlementTicket` | present |
| Lien guard at outlets | source-verified | `lienSaleGuard` in market registries | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sell_direct`, `sell_spot`, contract sale |
| Exact schema | no caller price |
| Registration / availability | markets channels |
| Handler | validates lot, grade, lien, then posts |
| Engine mutation | removes lot, credits cash/receivables once |
| Scheduler/Night caller | synchronous sale |
| Persisted state / invariants | ledger postings, lot removal |
| Observation / alert | settlement ticket |
| Ledger / NAV settlement | one balanced posting |
| Exact source symbols | `postLedgerEntry`, `buildSettlementTicket`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
None.
