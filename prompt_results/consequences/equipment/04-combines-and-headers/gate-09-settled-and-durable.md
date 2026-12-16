# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | harvest, haul, dry, sell |
| Engine | `ledger.ts#postLedgerEntry`; `hasCombineLossApplied` + deterministic lot ids (`L-<order.id>`, `L-<order.id>-ELEV`) prevent duplicate loss/dockage; `elevator.ts#elevatorSettlementTicketId` prevents a duplicate receipt |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | idempotency keys |
| Buyer/disposal gate | lien release |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `harvest.ts#hasCombineLossApplied`; `elevator.ts#elevatorSettlementTicketId` |
| Evidence class | source-verified |

**Verdict: PASS.**
