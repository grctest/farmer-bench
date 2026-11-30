# Gate 05 — Persistent (sorghum)

Gate statement: Failed sorghum stands, seedbank, pathogen pressure, lot condition, and debts survive tick, phase, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Unharvested stand carries horizon marker past Oct 31 | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Registration | Schemas rollover-safe | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | No silent-reset predicate on rollover | Year-rollover state path |
| Handler | Single-writer completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Seedbank/weed stage persist | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | Wet-holding clocks persist | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Lot moisture/grade, failed stand, debts persist | Inventory + ledger persisted state |
| Observation/alert | Carry-over visible after day 365/730 | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Debts persist until paid | Ledger liability entries |
| Ledger/settlement | Invariants hold across replay/rollover | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass — no silent healing; no phantom inventory from unharvested stands.
Evidence class: source-verified.
