# Gate 05 — Persistent (canola)

Gate statement: Failed canola stands, seedbank, pathogen pressure, lot condition, and debts survive tick, phase, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Unharvested stand carries marker past Aug 15 | `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop` |
| Registration | Schemas rollover-safe | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | No silent-reset predicate | Year-rollover state path |
| Handler | Single-writer completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Seedbank persists | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | Wet-holding clocks persist | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Lot moisture/grade, debts, no phantom credit persist | Inventory + ledger persisted state |
| Observation/alert | Carry-over visible after day 365/730 | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Debts persist until paid | Ledger liability entries |
| Ledger/settlement | Replay/rollover durable | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass — no silent healing; no phantom inventory or credit.
Evidence class: source-verified.
