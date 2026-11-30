# Gate 2 — Immediate and stateful (planters and seeding)

The first material effect changes persisted planter, seed, order, field, stand, inventory, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Planting completion writes stand/seed/field effects | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Registration/availability | Seed error enters settlement only when planter calibration overdue | `src/farmbench/engine/crop-completion.ts` via `src/farmbench/engine/calibration.ts#planterSeedErrorPct` |
| Handler | Seedbed and downforce factors shape establishment | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` |
| Engine mutation | Machine physics plus compaction uplift persist per order | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `#compactionUplift` in soil-grading |
| Scheduler/Night caller | Fire damage and spill recording mutate machine state | `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, `#recordMachineSpill` |
| Persisted state | Seed-lot contamination stamp persists on the lot | `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`, `SeedLotState.contamination` |
| Observation/alert | Fouling refusal blocks dirty-planter dispatch at threshold | `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`, `#IMPLEMENT_FOULING_REFUSAL_PCT` |
| Recovery action | Contain/clean transitions persisted spill state | `src/farmbench/engine/machinery.ts#containMachineSpill`, `#cleanMachineSpill` |
| Buyer/disposal gate | Seed-lot exit gate consumes lot truth at outlet | `src/farmbench/engine/crop-completion.ts#seedLotExitGate` |
| Ledger/NAV settlement | Fuel burn with reserve floor mutates litres immediately | `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L` |

Verdict: Holds.
Evidence class: source-verified.
