# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `manage_storage dry_batch`, `aerate`, `store_grain`, `bait` |
| Engine mutation | `drying.ts#dryGrainLot` moves lot moisture, resets the loss share, restarts the aging clock, drops stale aeration equilibrium; `recordFinishedDryingBatch` appends to `dryingBatches`; `storage-logistics.ts#advanceWetHoldingClocks` advances wet clocks; `#transferGrainLot` moves quality across bins. |
| Persisted state | lot moisture/quality/wet clock, storage structure, drying batch queue, fuel inventory |
| Observation | storage status exposes grain temperature source (recorded or provisional) |
| Recovery | re-dry, aerate, move |
| Buyer/disposal gate | grade follows the lot |
| Ledger/NAV | fuel + commercial fee posted once via `dryerBatchOnceKey` |
| Exact source symbol | `drying.ts#dryGrainLot`; `#recordFinishedDryingBatch` |
| Evidence class | source-verified |

**Verdict: PASS.**
