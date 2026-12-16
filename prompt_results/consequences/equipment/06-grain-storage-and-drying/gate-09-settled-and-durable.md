# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | dry, aerate, bait, repair, sale |
| Engine | `ledger.ts#postLedgerEntry`; `drying.ts#dryerBatchOnceKey`/`#dryerBatchFeeOnceKey` prevent duplicate drying charges; `assertDryingBatchState` validates the queue on restore. |
| Persisted state | ledger/cash reconciled; batch queue canonical-omitted when absent |
| Observation | cash from journal |
| Recovery | once keys |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `drying.ts#dryerBatchOnceKey` |
| Evidence class | source-verified |

**Verdict: PASS.**
