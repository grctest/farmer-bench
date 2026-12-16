# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `repair_machine`, `schedule_maintenance`, `manage_shop`, `calibrate_equipment`, `manage_storage dry_batch`, `unload_grain` |
| Engine | `machinery.ts#machineRepairQuote`; `#applyIdempotentRepair`; `shop.ts#completeRepairJob`; `drying.ts#dryGrainLot` / `#recordFinishedDryingBatch` behind once keys; `harvest.ts#applyHarvestDowntime` sets a ready tick |
| Recovery gain | bounded condition gain; drying conserves dry matter and resets the loss share |
| Persistence | residual hours, lot history |
| Observation | `REPAIR_COMPLETED` |
| Buyer/disposal gate | post-repair sale quote |
| Ledger/NAV | parts+labour once; drying fuel + fee once |
| Exact source symbol | `shop.ts#completeRepairJob`; `drying.ts#dryerBatchOnceKey` |
| Evidence class | source-verified |

**Verdict: PASS.**
