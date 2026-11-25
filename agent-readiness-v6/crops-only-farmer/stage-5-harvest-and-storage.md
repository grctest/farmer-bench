# Stage 5 — Harvest and storage (crops-only)

**Stage verdict:** Partially functional.

**Scope:** `harvest_field` → grade/moisture/dockage → `store_grain`/`manage_storage`/`store_root_crop`, drying capacity, bin preparation, spoilage, optional `manage_harvest`; integer lot quantities, conversions, provenance, storage caps and Night quality changes.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/storage.ts`, `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified | Storage/drying tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/storage.ts:416,437,904` | source-verified | `rateCentsPerBu` caller argument. |
| Engine mutation | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | source-verified | Grade/moisture/drying/capacity. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Harvest orders settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Integer lots/bounded bins. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Storage views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Drying/storage postings; inventory in NAV. |

## Positive path

Harvest completion mints graded lots with moisture/grade provenance; drying reduces moisture and quantity through `estimateDrying`; storage capacity is bounded and Night spoilage is applied.

## Negative / guard path

Because `rateCentsPerBu` is a caller argument (`storage.ts:416,437,904`), an agent can request rate `0` and dry a lot for no cash cost, bypassing the drying expense. No engine-side floor is applied in the handler.

## Findings

- CRP-02 (High): caller-controlled drying economics — [findings-and-fixes.md](findings-and-fixes.md).
- CRP-01 (Critical): settlement failure on completed harvest/haul order — [findings-and-fixes.md](findings-and-fixes.md).
