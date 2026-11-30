# Gate 01 — Triggerable and reachable

Every wet/hot fill, aeration, mixing, overfill, storm, pest, structural, and drying failure is reachable through public storage, infrastructure, or Night paths; helpers alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_storage` store/draw/aerate verbs; `store_grain`; inspect/repair work verbs | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Work-order ops allow-listed; capacity block refuses overfill | `src/farmbench/tools/registry/storage.ts#STORAGE_WORK_ORDER_OPERATIONS`, `src/farmbench/tools/registry/storage.ts#storageCapacityWorkOrderBlock` |
| Handler | Storage dispatcher routes store/aerate/dry intents to engine | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Engine mutation | Wet-holding clock stamped at harvest; dryer batch planned against cap | `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest`, `src/farmbench/engine/drying.ts#planDryerBatch` |
| Scheduler/Night caller | Night advances wet clocks, shrink, heating, and mixing share | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Lot `wetHoldingHours`, `moisturePct`, structure capacity/condition | `src/farmbench/engine/state/storage-state.ts#StructureState`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Risk readout, heating and capacity notices | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Aerate, batch-dry, transfer, prep/bait, inspect, repair, commercial dry | `src/farmbench/engine/drying.ts#aerateGrainLot`, `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal gate | Saleable assertion; moisture disposition; grade after storage | `src/farmbench/engine/elevator.ts#assertLotSaleable`, `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`, `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage` |
| Ledger/NAV settlement | Ledger post; NAV and scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional

Evidence class: source-verified
