# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | milk sale, dump, treatment, repair |
| Engine | `ledger.ts#postLedgerEntry`; cleanup and treatment once-keyed (`consumeDairyIncidentTick`, `postOnceKeyedLedgerEntry`); tank occupancy derived from unsold milk so a sale frees space. |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | once keys |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `dairy-operations.ts#bulkTankOccupancyLitres` |
| Evidence class | source-verified |

**Verdict: PASS.**
