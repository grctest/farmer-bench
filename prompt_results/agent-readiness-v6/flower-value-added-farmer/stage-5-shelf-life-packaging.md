# Stage 5 — Shelf life and packaging

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `advanceProcessingNight` through the owner-only Night pass, `SHELF_LIFE_SPOILAGE_SHARE`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `get_value_added_status`; dated shelf life, one-time expiry haircut, and packaging with a live state effect rather than a label.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Partially | `packaged` is accepted by the tool (`value-added-processing.ts:115`, fallback key at `src/farmbench/tools/input-schema-fallbacks.ts:248`) but not shown in status | source-verified |
| Reachable | Yes | night pass calls `advanceProcessingNight` then `advancePostharvestNight` (`src/farmbench/engine/labor-system.ts:500-501`) | source-verified |
| Executed | Yes | `advanceProcessingNight` (`value-added-processing.ts:925-1000`) | source-verified |
| Effective | Yes | one-time 60% haircut guarded by `batch.spoiled` (`933-938`, `992-996`); packaging adds cost and +7 shelf days (`295-296`, `799-805`) | source-verified |
| Observable/recoverable | Partially | spoiled lots get `enablingTool`; `packagingState` is not surfaced | source-verified |
| Settled/durable | Yes | cash-neutral `losses` debit / `inventory` credit write-down (`954-973`) | source-verified |
| Repeatable/economical | Yes | a second Night cannot post a second write-down | source-verified |

## Stage trace

- Tool/action: `process_value_added_batch` with `packaged: true`; Night pass is non-interactive.
- Handler: `processValueAddedBatch` sets `shelfLifeDays` and `packagingState`; `advanceProcessingNight` ages.
- Engine mutation: batch `spoiled = true`, lot value × (1 − 0.6).
- Scheduler/Night: `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`500-501`).
- Persisted state/invariants: `ProcessingBatchState.shelfLifeDays`, `packagingState`.
- Observation/alert: `valueAddedAlerts`; status shows `spoiled` and enabling tool.
- Ledger/NAV: losses/inventory write-down.

## Findings

- **FV-02 (Medium):** an expired finished lot remains sellable until the Night pass sets `batch.spoiled`. `finishedGoodSaleGate` (`value-added-processing.ts:434-469`) checks only `batch.spoiled`, never `producedDay + shelfLifeDays` against the clock, so a sale between expiry and the Night close is not blocked. Multiple outlets call this gate (`markets.ts:203`, `market-channels.ts:810`, `markets-specialty.ts:967`, `market-system.ts:1476`).
- **FV-03 (Medium, corrected in the enhancement pass):** packaging has a live cost and shelf-life effect and is optional at sale. Correction: `get_value_added_status` returns the full batch records, which include `packagingState` (`tools/registry/value-added-processing.ts:166`; `value-added-processing.ts:402-405`), and the specialty settlement reports `packaged`/`packagingCostCents` (`markets-specialty.ts:1709-1710`) - so it is not wholly invisible. Still open: the per-lot rows do not join it, no alert mentions it, and the sale gate neither requires nor prices it. The prompt's "packaging engine-only, tool passes four args" note is partially stale because the tool reads `packaged`.

**Result: partially functional.**
