# Stage 4 — First cut (flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `harvest_field` into inventory; verify the cut consumes the correct stand fraction, mints a unique provenance lot, uses a stem/bunch unit rather than `bu`, and leaves the stand open for another cut.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (harvest work order), `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` (`harvest_field`) | source-verified | Harvest registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `lot_id`/`quantity` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Quantity/unit validated. |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`, `#applyHarvestCompletion:1209` | source-verified | Settlement handler for completed harvest orders. |
| Engine mutation | `src/farmbench/engine/yield.ts#harvestedYield:75`, `#yieldPotential:17`; `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified | Biological yield → graded inventory lot. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Harvest work order runs via scheduler. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Unique lot ids; safe-integer quantities. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Ready-to-harvest opportunities. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Harvest posts real cash and inventory value. |
| Unit authority | `src/farmbench/engine/crop-completion.ts:481-486` (`yieldUnit === 'bu'/'lb'/'cwt'`), `src/farmbench/engine/state/storage-state.ts#InventoryLotState:35-39` | source-verified | Lot unit is a catalog native unit, never stem/bunch. |

## Positive path

Harvest is a complete generic loop: a harvest work order runs through `runScheduler`, `applyHarvestCompletion` settles it, `harvestedYield` computes biological yield from `yieldPotential × cumulativeQuality`, and `harvestToInventory` mints a unique provenance lot that the ledger prices and invariants validate. Unique lot ids are enforced at the invariant hub (`invariants.ts:102`).

## Negative / guard path

The first cut cannot be expressed. There is no `cutStemLot`/`manage_flower` action (no such symbol exists in current source), so the only way to harvest is a grain-style `harvest_field` that settles the whole stand through `applyHarvestCompletion:1209` using a native `bu`/`lb`/`cwt` unit (`crop-completion.ts:481-486`). `harvestedYield:75` returns a weight/volume, not a stem count; `InventoryLotState.unit: string` (`storage-state.ts:39`) has no stem/bunch value published anywhere. The stand is consumed by harvest settlement rather than left open, so even if a flower id were added, a "first cut" would still terminate the enterprise after one event. This is an evidence-of-absence trace, not a generic-path success.

## Findings

- **FF-02 (Critical):** no stem/bunch inventory unit — add a published unit and converter at `src/farmbench/engine/state/storage-state.ts#InventoryLotState:39` and `src/farmbench/catalog/schemas.ts:101-107`.
- **FF-03 (Critical):** no repeat-cut stand semantics — add a per-cut fraction and cut counter at `src/farmbench/engine/phenology.ts#createCropStand:293`/`src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`.
- **FF-06 (Critical):** no cut-stem work order/tool.
