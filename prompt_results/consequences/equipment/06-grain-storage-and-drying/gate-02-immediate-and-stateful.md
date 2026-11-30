# Gate 02 — Immediate and stateful

The first effect of each storage or drying failure changes persisted lot moisture, grade, quantity, wet clock, structure condition, failure flag, capacity, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Wet fill stored via `manage_storage`/`store_grain` persists lot + clock | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Capacity block refuses intake beyond `storageCapacityAvailable` | `src/farmbench/tools/registry/storage.ts#storageCapacityWorkOrderBlock` |
| Handler | Store/aerate handler writes lot moisture, grade, and clock fields | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Engine mutation | Harvest stamps wet clock; aeration moves moisture toward equilibrium | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest`, `src/farmbench/engine/drying.ts#aeratedMoisturePct` |
| Scheduler/Night caller | Night shrink deducts quantity; wet clocks advance | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | `InventoryLotState` moisture/grade/quantity/clock; `StructureState` condition | `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/state/storage-state.ts#StructureState` |
| Observation/alert | Pre-sale risk view reflects new moisture, clock, and heating flag | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Aeration rewrites moisture/quantity/value and may clear the clock | `src/farmbench/engine/drying.ts#aerateGrainLot`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Buyer/disposal gate | Moisture disposition reads the same persisted moisture/clock truth | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition` |
| Ledger/NAV settlement | Fan/fuel/handling costs post to ledger and cash at once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional

Evidence class: source-verified
