# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | pass, treatment, repair |
| Engine | `ledger.ts#postLedgerEntry`; resistance stamped once per pass (`weedResistanceForOrder`), treatment once-keyed, repair idempotent. |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | once keys and stamps |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `crop-operations.ts#weedResistanceForOrder` |
| Evidence class | source-verified |

**Verdict: PASS.**
