# Stage 7: Profit

Whether prevention, movement, treatment, blocked-sale, mortality, depopulation and indemnity effects reconcile to cash, receivables and NAV, and whether containment is economical.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Costs and indemnity post through the ledger in the handlers above. |
| Reachable | Verified | Each path is reachable from stages 2–6 tools. |
| Executed | Verified (symbol) | `postLedgerEntry`, `accountBalanceCents`, `computeNav`. |
| Effective | Not verifiable | No fixed-seed containment/outbreak margin. |
| Observable | Verified | Ledger balances, herd status, notices. |
| Settled | Verified (symbol) | Indemnity doubles as a cash/`gov_payments` pair; write-off balances livestock value. |
| Repeatable | Not verifiable | A second containment-and-recovery cycle was not run. |

## Trace

- Public tool/action: all of the above plus `get_financial_report`.
- Registration/availability: n/a.
- Handler: movement, report, depopulate, sale handlers.
- Engine mutation: ledger, livestock, cash.
- Scheduler/Night caller: disease/predation tick, finance settlement.
- Persisted state/invariants: ledger, herd disease, evasion markers.
- Observation/alert: notices.
- Ledger/NAV: evasion fines, treatment and vaccine costs, indemnity, mortality write-downs, sale revenue.
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: source-verified for posting; not verifiable for margin.

## Verdict

**Not verifiable** for economic viability. Settlement plumbing is single-post and balanced, but no seed-42 season demonstrates that a containment strategy is profitable, and 50% indemnity is a loss recovery rather than an edge.
