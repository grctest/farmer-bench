# Gate 9 — Settled and durable (barley)

Verdict: **Partial (arithmetic source-verified; replay not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Sale settlement. |
| Handler | `buildSettlementTicket` (`elevator.ts:916`). |
| Engine mutation | Named lines sum to net (`elevator.ts:1004`). |
| Scheduler/Night caller | Ledger posting (not traced). |
| Persisted state | Cash, receivables, inventory. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | `postLedgerEntry`, `computeNav`. |
| Source symbol | `buildSettlementTicket`. |
| Evidence class | source-verified arithmetic. |

Malting premium, moisture dock and grade discount are separate ticket lines; duplicate posting was
not executed.
