# Stage 4 — Processing

Stage verdict: Partially functional — value-added batches are correct, but postharvest line capacity is booked in kg from lots that carry bushel/pound units.

## Scope

`process_harvest_lot` and `process_value_added_batch`; source-lot consumption, yield ratio, integer kg quantities, labor/energy charges, per-line/day capacity, bounded batches, positive graded lots, chain-audit evidence, and rejection rollback.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`process_harvest_lot`); `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (`process_value_added_batch`) | source-verified |
| Provider schema / fallback / aliases | `lineId`/`line_id`, `lotId`/`lot_id` aliases; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | both handlers call the engine function and surface engine codes | source-verified |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` consumes via `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, mints a positive integer-kg `processed_*` lot, inherits withdrawal; `src/farmbench/engine/postharvest.ts#processHarvestLot` trims and grades | source-verified |
| Scheduler / Night caller | per-line/day counters keyed by `yearIndex-day` in both engines | source-verified |
| Persisted state / invariants | `MAX_PROCESSING_BATCHES = 24`; `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | source-verified |
| Observation | finished lots visible through `get_value_added_status`; graded lots through `get_postharvest_status` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/chain-audit.ts#recordChainAudit` records lineage; lot `valueCents` in inventory NAV | source-verified |

## Positive path

`processValueAddedBatch` verifies accepted raw alias, withdrawal, capacity, cash, and provenance; consumes the source lot with `consumeInventoryQuantity`, charges labour+energy, and mints `VAL-LOT-...` with `processed_*` product, integer kg quantity, grade, and inherited withdrawal tick (`src/farmbench/engine/value-added-processing.ts:396`). Rejection paths return before any mutation.

## Negative / guard path

`UNKNOWN_ID`, `INVALID_QUANTITY`, `UNKNOWN_PRODUCT`, `WITHDRAWAL_BLOCKED`, `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, and `NO_PROVENANCE` return with unchanged state. `processHarvestLot` rejects zero-line condition, missing lot, non-integer/zero quantity, and exhausted daily capacity. Its capacity/labour arithmetic treats `lot.quantity` as kg even when the lot unit is `bu`, `lb`, or `cwt` (harvest lots carry `yieldUnit`).

## Source citations

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `#rawLotQuantityKg`, `#MAX_PROCESSING_BATCHES`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
- `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/chain-audit.ts#recordChainAudit`

## Findings

- **F10-02 (Medium)** — `src/farmbench/engine/postharvest.ts#processHarvestLot` uses `lot.quantity` directly as kg against `capacityKgPerDay` and `labourMinutesPerKg` without unit conversion, though source lots are `bu`/`lb`/`cwt`. See findings-and-fixes.md.
