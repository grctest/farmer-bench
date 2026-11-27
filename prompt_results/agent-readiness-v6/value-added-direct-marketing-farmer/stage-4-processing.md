# Stage 4 — Processing

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `process_harvest_lot`, `process_value_added_batch` — one entry each (source-verified) |
| Reachable | Pass | Real line, real source lot, cash for labour/energy, capacity headroom (source-verified) |
| Executed | Pass | `processValueAddedBatch` consumes source units, posts labour/energy and mints a positive graded `processed_*` lot with chain audit (`value-added-processing.ts:751`) (source-verified) |
| Effective | Pass | `yieldRatio`/`trimLossPct`, integer kg units, `labourMinutesPerKg`, `energyCentsPerKg`, per-line/day counters (source-verified) |
| Observable/recoverable | Pass | `DUPLICATE_BATCH`, `WITHDRAWAL_BLOCKED`, `CAPACITY_EXCEEDED`, `UNKNOWN_PRODUCT` with no state change (source-verified) |
| Settled/durable | Pass | `assertValueAddedState` bounds batches/lines and logs (source-verified) |
| Repeatable/economical | Pass | Re-processing allowed only when the prior output lot is fully sold (source-verified) |

## Trace

`processValueAddedBatch` (`:578-760`) checks source lineage, withdrawal, daily capacity, batch cap, cash, integer consumed units, and calls `recordChainAudit` on the produced batch. `processHarvestLot` (`postharvest.ts:397-470`) computes `keptKg = round(consumedKg * (1 - trimLossPct))`, charges labour/energy and writes the remainder value back to the source lot. Caller `grade`/`priceCents`/`valueCents` are echoed as `ignoredArgs` in the public handler. No runtime probe was run.
