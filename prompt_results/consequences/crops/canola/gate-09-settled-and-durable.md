# Gate 9 — Settled and durable (canola)

Verdict: **Partial (arithmetic source-verified; replay not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Sale settlement. |
| Handler | `buildSettlementTicket` (`elevator.ts:916`). |
| Engine mutation | Ticket lines sum to net (`elevator.ts:1004`). |
| Scheduler/Night caller | Ledger posting (not traced). |
| Persisted state | Cash, receivables, inventory. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | `postLedgerEntry`, `computeNav`. |
| Source symbol | `buildSettlementTicket`. |
| Evidence class | source-verified arithmetic. |

Seed (5.5 lb/ac), N (80 lb/ac reference, no legume credit), hive, fuel and drying are the expected
cost lines; duplicate posting was not executed.
