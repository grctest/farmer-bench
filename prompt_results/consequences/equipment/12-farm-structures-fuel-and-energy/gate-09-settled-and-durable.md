# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | repair, leak, incident, energy settlement |
| Engine | `ledger.ts#postLedgerEntry`; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` for repairs, leaks, incidents, energy (`energy-settlement:`, `biogas-settlement:`, `power-export-settlement:`). |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | once keys |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `ledger.ts#postOnceKeyedLedgerEntry` |
| Evidence class | source-verified |

**Verdict: PASS.**
