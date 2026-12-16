# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | irrigate, repair, winterise |
| Engine | `ledger.ts#postLedgerEntry`; `agronomy-charges.ts#settleAgronomyCharges` posts burst and weed totals once with `burstIrrigationRepairOnceKey`; `water-rights.ts#clearBurstFromField` drops the stamp and marker together. |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | once key |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `agronomy-charges.ts#burstIrrigationRepairOnceKey` |
| Evidence class | source-verified |

**Verdict: PASS.**
