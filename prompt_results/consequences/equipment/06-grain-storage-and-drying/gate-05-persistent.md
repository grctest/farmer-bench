# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | wet clocks, prep and inspection stamps, spoilage, failed flags, grade, receivables, aeration metadata |
| Year-boundary | no reset writer found; `binPrepStampMatchesYear` is year-scoped by design; carryover lots keep the same lot record |
| Clamps | retention/caps on records |
| Observation | holding-window risk lots |
| Recovery | dry, repair |
| Buyer/disposal gate | grade persists |
| Ledger/NAV | stored-lot NAV |
| Exact source symbol | `storage-logistics.ts#binPrepStampMatchesYear` |
| Evidence class | source-verified |

**Verdict: PASS.** Prep is year-scoped (correct), while damage persists (correct).
