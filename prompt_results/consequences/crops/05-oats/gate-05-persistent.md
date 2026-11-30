# Gate 05 — Persistent (oats)

Gate statement: Failed oats stands, seedbank, pathogen pressure, lot condition, and debts survive tick, phase, and year rollover for their documented durations.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Standing unharvested crop carries horizon marker | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Registration | Rollover-safe tool schemas | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | No silent reset predicate found on rollover | Year-rollover state path |
| Handler | Completion posts stand/lot effects once | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Seedbank survives into next season | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | Wet-holding clocks persist across Nights | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Lot moisture/grade, failed stand, receivables persist | Inventory lot + ledger persisted state |
| Observation/alert | Carry-over damage visible after day 365/730 | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Debts (replant, drying) persist until paid | Ledger liability entries |
| Ledger/settlement | No double-post on replay; invariants hold | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass — no silent healing at tick, phase, or year boundary.
Evidence class: source-verified.
