# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | construct, repair, fuel |
| Engine | `ledger.ts#postLedgerEntry`; `hasLedgerOnceKey`; construct stamps `lastConstructWorkOrderId`/`lastConstructMachineId` prevent double condition gain on replay. |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | idempotency stamps |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `infrastructure-assets.ts#applyInfrastructureConstruction` |
| Evidence class | source-verified |

**Verdict: PASS.**
