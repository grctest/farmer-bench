# Stage 2: Value-added processing

One raw lot must become one finished lot, and the source must be consumed
exactly once.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `process_value_added_batch` (tools/registry/value-added-processing.ts:96-150) |
| Reachable | Pass | Caller at same file:116 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Source consumed at engine/value-added-processing.ts:775-779 |
| Observable | Pass | Returned `data` includes source/output kg and remaining source (890-913) |
| Settled | Pass (source) | Output lot appended to inventory (837-856); cost posted (811-830) |
| Repeatable | Partial | Daily capacity counter (678-693, 869-878) |

## Trace

- Tool/schema: `process_value_added_batch` with `lineId`/`lotId` and ignored
  grade/price keys (tools/registry/value-added-processing.ts:104, 133-146).
- Registration/availability: order 145.2, domain `field_work`, phase `M/A/E`.
- Handler: calls `processValueAddedBatch` (same file:116-122).
- Engine mutation: capacity check (engine/value-added-processing.ts:678-693);
  batch cap (695-697); source consumption via `consumeInventoryQuantity`
  (775-779); output lot with `processedFromLotId: source.id` (837-856);
  transformation cost posted inventory/cash (811-830).
- Scheduler/Night caller: `advanceProcessingNight` is called from the Night
  labour pass (engine/labor-system.ts:76, 500).
- Persisted state/invariants: `batches`, `batchSequence`, per-day kg bounded
  (engine/state/invariants-extra.ts:847-854).
- Observation/alert: `get_value_added_status` and `valueAddedAlerts`.
- Ledger/NAV: cost capitalised into the finished lot; no unposted register
  margin enters NAV (comment at engine/value-added-processing.ts:807-810).
- Source symbol: `processValueAddedBatch` in
  `src/farmbench/engine/value-added-processing.ts`.
- Evidence class: source-verified.

## Notes

The source is consumed through the same guarded helper used by settlement
paths, so an over-draw throws rather than minting a batch
(engine/storage-logistics.ts:864-909). A partial batch leaves a positive
remainder that can be sold or processed later; that is consume-once by
quantity, not a double mint.
