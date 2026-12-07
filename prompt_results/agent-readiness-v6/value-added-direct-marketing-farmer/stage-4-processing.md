# Stage 4 - Processing

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `process_value_added_batch` (`value-added-processing.ts:99`), `process_harvest_lot` (`crop-animal-expansion.ts:105`) | source-verified |
| Reachable | Pass | owned line + non-empty source lot + cash for labour/energy | source-verified |
| Executed | Pass | `processValueAddedBatch` (`value-added-processing.ts:619`) | source-verified |
| Effective | Pass | yield ratio, integer/rounded kg, per-line/day capacity, graded `processed_*` output (`value-added-processing.ts:683-785`) | source-verified |
| Observable/recoverable | Pass | `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`, `NO_PROVENANCE`, `ALREADY_GRADED`; no state mutation on rejection | source-verified |
| Settled/durable | Pass | source consumed, output lot appended, cost ledger posted once (`value-added-processing.ts:811-830`) | source-verified |
| Repeatable | Pass | remaining source and remaining capacity support a second batch | source-verified |

## Trace

- **Tool/schema:** `process_value_added_batch` (`lineId`, `lotId`, `packaged`); caller `grade`/`priceCents`/`valueCents` are reported in `ignoredArgs` (`value-added-processing.ts:133-138`).
- **Registration/availability:** `valueAddedToolEntries`.
- **Handler:** `process_value_added_batch`.
- **Engine mutation:** `processValueAddedBatch` computes `batchKg = min(sourceKg, remainingKg)`, `outputKg = floor(consumedKg * yieldRatio * 1000)/1000`, labour+energy+packaging cost, provenance from the source lot's booked value, chain-audit evidence via `recordChainAudit`.
- **Scheduler/Night:** capacity counters keyed by `processedDayKey`.
- **Persisted state/invariants:** `valueAdded.batches`, `batchSequence`, `processedTodayKgByLine`; inventory output lot with `processedFromLotId`.
- **Observation/alert:** `MAX_PROCESSING_BATCHES = 24` guard (`value-added-processing.ts:695`).
- **Ledger/NAV:** transformation cost debit `inventory` / credit `cash`; output value is consumed value + cost, never the register price (`757-763`), so no margin is minted at booking.
- **Source symbols:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `src/farmbench/engine/postharvest.ts#processHarvestLot`.
- **Evidence class:** source-verified.

Fully functional. Positive output quantity and rollback on every rejection path were checked.
