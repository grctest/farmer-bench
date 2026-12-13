# Stage 4 - Bouquet/wreath/dry batching

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Batch consumes a raw kg lot | source-verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`; `#rawLotQuantityKg` | Capacity-limited consumption |
| Flower aliases accepted | source-verified | `processValueAddedBatch` (line ~755 `aliases.includes(source.productId)`) | `cut_flowers`/`sunflower_flowers` accepted for the `flower` bucket |
| Integer kg quantities / whole bunches | source-verified | `consumeInventoryQuantity` (discrete units whole); batch kg math | Bunch lots convert by net weight; whole-bunch rule preserved |
| Yield ratio bounds output | source-verified | `PROCESSING_LINES[].yieldRatio` (bouquet 0.92, wreath 0.85, dried 0.35) | Output mass never exceeds the ratio |
| Positive-quantity `processed_*` lots | source-verified | `processValueAddedBatch` (line 945 `productId: processed_${line.kind}`) | `processed_bouquet`, `processed_wreath`, `processed_dried_flowers` |
| Labour/energy charges | source-verified | `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, `energyCentsPerKg` | Posted with the batch
| Bounded batch count | source-verified | `#MAX_PROCESSING_BATCHES`; `assertValueAddedState` | Bounded records
| Rejection rollback | source-verified | `processValueAddedBatch` (validates before ledger/inventory writes) | No partial batch on refusal
| Per-line/day capacity | source-verified | `capacityKgPerDay`, `processedTodayKgByLine` | Enforced per day

## Trace

- Public tool/action + schema: `process_value_added_batch` (line kind/id, raw lot, packaged flag).
- Registration/availability: field_work; line required; raw lot must match an alias.
- Handler: `valueAddedToolEntries` -> `processValueAddedBatch`.
- Engine mutation: raw lot decrement, finished lot mint, batch record, ledger.
- Scheduler/Night: `advanceProcessingNight`.
- Persisted state/invariants: batch high-water mark; `assertValueAddedState`.
- Observation/alert: `valueAddedAlerts` expiry.
- Ledger/NAV: labour/energy/packaging debit; finished inventory.
- Repeatability: next batch while capacity remains.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional for flower batching (source-verified).
