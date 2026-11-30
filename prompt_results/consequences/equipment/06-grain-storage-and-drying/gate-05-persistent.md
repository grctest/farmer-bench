# Gate 05 — Persistent

Wet clocks, prep and inspection stamps, spoilage, failed flags, degraded grade, and receivables survive the next tick, phase, and crop-year boundary.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Store/inspect/repair stamps persist on structures and lots | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Bin-prep freshness window (180 days) and year-match gate read stamps | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS`, `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear` |
| Handler | Repair/inspect handlers stamp year and condition rather than resetting lots | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`, `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Engine mutation | Overdue/failed flags add `FAILED_BIN_SPOILAGE_STEP` to held lots nightly | `src/farmbench/engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP` |
| Scheduler/Night caller | Night and infrastructure-Night passes preserve clocks, flags, and grade | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` |
| Persisted state | Wet clocks, prep multipliers, failed flags, grade, receivables persist | `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` |
| Observation/alert | Risk readout re-derives from persisted moisture/clock, not session cache | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Clearing the wet clock requires reaching catalog safe moisture | `src/farmbench/engine/drying.ts#clearWetClockIfDry`, `src/farmbench/engine/drying.ts#safeStorageMoisture` |
| Buyer/disposal gate | Settlement grade after storage reads persisted history | `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage` |
| Ledger/NAV settlement | Receivables, liabilities, and NAV survive snapshots and replay | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
