# Gate 05 — Persistent (sunflower)

Gate statement: Failed sunflower stands, seedbank, Sclerotinia pressure, lot condition, and debts survive tick, phase, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Unharvested field carries marker past Nov 10 | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Registration | Schemas rollover-safe | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | No silent-reset predicate | Year-rollover state path |
| Handler | Single-writer completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Seedbank persists | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | Wet-holding clocks persist | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Lot moisture/grade, pressure, debts persist | Inventory + ledger persisted state |
| Observation/alert | Carry-over visible after day 365/730 | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Debts persist until paid | Ledger liability entries |
| Ledger/settlement | Replay/rollover durable | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass — no silent healing; no phantom pounds.
Evidence class: source-verified.
