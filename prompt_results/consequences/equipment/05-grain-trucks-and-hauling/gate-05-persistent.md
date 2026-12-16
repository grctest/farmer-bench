# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | truck condition/hours/odometer/fuel/grade, received-lot provenance, wet clocks, receivables, buyer standing |
| Year-boundary | scheduled collections settle by absolute day (`addInfoDays`); no reset writer found for truck stamps |
| Clamps | contract/collection deadlines bounded |
| Observation | receivables and delivery windows |
| Recovery | settlement |
| Buyer/disposal gate | standing persists |
| Ledger/NAV | receivable NAV |
| Exact source symbol | `marketing-contracts.ts#settleDueCollections` |
| Evidence class | source-verified |

**Verdict: PASS.**
