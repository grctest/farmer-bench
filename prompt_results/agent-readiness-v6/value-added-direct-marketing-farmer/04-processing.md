# Stage 4 - Processing

Do `process_harvest_lot` and `process_value_added_batch` consume source lots, apply
yield, integer-safe quantities, labour/energy charges, per-line/day capacity, bounded
batches, positive graded output, chain-audit evidence and rejection rollback?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - postharvest | `process_harvest_lot lotId lineId` registered once | source-verified | pass |
| Exposed - value-added | `process_value_added_batch lineId lotId [packaged]` registered once (`value-added-processing.ts:111`) | source-verified | pass |
| Reachable - line/lot | `UNKNOWN_ID` for a missing line or lot; `INVALID_QUANTITY` for a non-positive lot | source-verified | pass |
| Reachable - input kind | `UNKNOWN_PRODUCT` unless the source maps to the line input id or an alias | source-verified | pass |
| Reachable - withdrawal | `WITHDRAWAL_BLOCKED` before mutation when the source herd is in withdrawal | source-verified | pass |
| Reachable - capacity | per-line/day counter from `processedTodayKgByLine` on the current day key; over-capacity returns `CAPACITY_EXCEEDED` with remaining kg | source-verified | pass |
| Reachable - batches | active batches capped at `MAX_PROCESSING_BATCHES` 24 (`RECORD_CAP_EXCEEDED`) | source-verified | pass |
| Reachable - cash | labour (25c/min) + energy + optional packaging must be covered (`INSUFFICIENT_FUNDS`) | source-verified | pass |
| Reachable - provenance | source `valueCents` must be positive (`NO_PROVENANCE`) | source-verified | pass |
| Executed - yield | `outputKg = floor(consumedKg * yieldRatio * 1000) / 1000` and must be positive (`INVALID_QUANTITY`) | source-verified | pass |
| Executed - inventory | `consumeInventoryQuantity` draws exactly the consumed units; a partial intake leaves the remainder; the finished lot is `processed_<kind>` with unit `kg`, positive quantity, source value + costs, grade from the register (or persisted flower grade) | source-verified | pass |
| Executed - ledger | transformation cost is the only crossing value: `inventory` debit / `cash` credit; no unposted register margin | source-verified | pass |
| Executed - audit | `recordChainAudit` records the value-added production duty with the batch note | source-verified | pass |
| Effective - postharvest | trim loss applied, graded id collision-safe, dated shelf life stamped, premium posted `inventory`/`other_income` (`postharvest.ts#processHarvestLot`) | source-verified | pass |
| Rejection rollback | every failure returns the original `state` before postings | source-verified | pass |
| Observable | process result reports batch/output/cost/remaining capacity; status lists batches and lots | source-verified | pass |
| Settled / durable | batch, day counters and lots persist; batch sequence is a monotonic high-water mark | source-verified | pass |

## Trace

- Public tools: `process_harvest_lot`, `process_value_added_batch`.
- Handler: `processValueAddedBatch` (`value-added-processing.ts:724`);
  `processHarvestLot` (`postharvest.ts:433`).
- Engine: `consumeInventoryQuantity` (`storage-logistics.ts`),
  `nextSequenceAfter` (`src/farmbench/core/ids.ts`), `postLedgerEntry`,
  `recordChainAudit` (`src/farmbench/engine/chain-audit.ts`).
- Persisted state: inventory, `extendedSystems.valueAdded`
  (`batches`, `batchSequence`, `processedDayKey`, `processedTodayKgByLine`),
  `extendedSystems.postharvest.processedKg`.
- Scheduler/Night: capacity counters are day-keyed (a new day resets the value-added
  counter via `processedDayKey`); postharvest retained day keys are pruned on write
  (`pruneProcessedDays`); `advanceProcessingNight` ages finished batches.
- Invariants: `assertValueAddedState` (`invariants-extra.ts:941`) checks caps,
  sequence, unique line ids and batch/output consistency.
- Ledger/NAV: `inventory`/`cash` for transformation; `inventory`/`other_income` for
  the postharvest premium.

## Notes

- Output quantities are fractional kg rounded to three decimals, not integers; they
  are finite and bounded by capacity. Flower inputs convert through catalog net
  weight.
- Caller `grade`/`priceCents`/`priceCentsPerKg`/`valueCents` keys are echoed as
  `ignoredArgs`.
