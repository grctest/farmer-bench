# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `irrigate_field` / `manage_water_ops` |
| Engine mutation | `water-rights.ts#applyIrrigateCompletion` raises field soil water from persisted depth/rights and debits energy cost; `applyBurstToField` stamps a burst on the field; `advanceWaterOpsNight` writes frost guards and trough records. |
| Persisted state | soil water, right usage, burst stamp, frost guard, trough record, pivot uniformity |
| Observation | status and alerts |
| Recovery | repair, winterise, service |
| Buyer/disposal gate | crop grade |
| Ledger/NAV | energy/water cents posted |
| Exact source symbol | `water-rights.ts#applyIrrigateCompletion` |
| Evidence class | source-verified |

**Verdict: PASS.**
