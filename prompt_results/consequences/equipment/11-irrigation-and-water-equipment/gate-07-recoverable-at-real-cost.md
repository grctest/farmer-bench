# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | winterise (6,000c), service pivot (6,000c), repair burst (65,000c), repair well/pump, trough heater (3,500c), recalibrate sensor |
| Engine | `water-rights.ts#clearBurstFromField` clears stamp + cost-posted marker so a second repair cannot charge twice; `water-operations.ts#servicePivot` (+8 uniformity points, cap at maintained band); `sensor-irrigation.ts#recalibrateSensor`. |
| Recovery gain | bounded; winterisation does not restore a missed season. |
| Persistence | repair history retained. |
| Observation | receipts. |
| Buyer/disposal gate | post-repair resale. |
| Ledger/NAV | paid once. |
| Exact source symbol | `water-rights.ts#clearBurstFromField` |
| Evidence class | source-verified |

**Verdict: PASS.**
