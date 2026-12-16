# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | storm/flood incident, tank leak Night, outage report, greenhouse fault |
| Engine mutation | condition and resale written together (`applyStructureConditionWrite`); storm stamp recorded; fuel reserve drawn; power state and automation pause written; greenhouse humidity and energy debited. |
| Persisted state | all of the above plus incident records |
| Observation | notices with ids |
| Recovery | repair, refuel, service |
| Buyer/disposal gate | condition-priced sale |
| Ledger/NAV | write-downs and cash |
| Exact source symbol | `machinery.ts#applyStructureConditionWrite` |
| Evidence class | source-verified |

**Verdict: PASS.**
