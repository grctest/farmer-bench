# Stage 5 — Harvest and postharvest (greenhouse)

**Stage verdict:** Partially functional.

**Scope:** `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`; daily capacity, labor/energy, trim loss, positive-quantity `*-GRADED` lots, grade-table pricing, storage and caller-price rejection.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified | Harvest/line tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` (108), `#processHarvestLot` (177) | source-verified | Line/processing. |
| Engine mutation | `src/farmbench/engine/postharvest.ts:197-287` | source-verified | `consumedKg`, graded lot, `processedKg` day key. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Harvest completion. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` (116–118) | source-verified | `dayKeys.length > 3` rejection. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Line/lot views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | Labor/energy postings; grade pricing. |

## Positive path

A line is built with capital and daily capacity; processing a lot consumes quantity, deducts labor/energy, applies trim and premium, and mints a positive-quantity `*-GRADED` lot.

## Negative / guard path

Two source-verified defects: `consumedKg = min(lot.quantity, ...)` and `gradedLot.quantity = keptKg` with `unit: lot.unit` treat native units as kilograms and relabel them (`postharvest.ts:206,232-234`); and `processedKg` retains every day key while `assertExpansionState` caps day keys at three (`invariants-extra.ts:116-118`), so a fourth processing day invalidates persisted state on the next read.

## Findings

- GH-01 (Critical): native-unit/ kilogram postharvest corruption — [findings-and-fixes.md](findings-and-fixes.md).
- GH-02 (Critical): unbounded processing-day keys — [findings-and-fixes.md](findings-and-fixes.md).
