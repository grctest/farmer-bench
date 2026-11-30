# Gate 2 — Immediate and stateful (tractors and drawbar implements)

The first material effect of neglect, misuse or failure mutates persisted machine, work-order, soil or liability state rather than a transient label.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Field operation completion writes tillage/soil effects at completion | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Registration/availability | Tillage policy and compaction uplift read live field state | `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor`, `src/farmbench/engine/soil-grading.ts#compactionUplift` |
| Handler | Machine physics resolves power/weight/option uplift per order | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`, `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct` |
| Engine mutation | Fire damage writes condition/downtime; spill records contamination | `src/farmbench/engine/machinery.ts#applyMachineFireDamage`, `#recordMachineSpill` |
| Scheduler/Night caller | Night settles fire loss and spills once per tick | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`settleMachineFireLoss`, `settleMachineSpills`) |
| Persisted state | Field compaction, residue, seedbed, weed seedbank, last-tillage stamps persist | `FieldState.compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `seedbedQuality`, `lastTillageYearIndex`, `lastTillageDay` |
| Observation/alert | Fouling refusal blocks dispatch at threshold with explicit pct | `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`, `#IMPLEMENT_FOULING_REFUSAL_PCT` |
| Recovery action | Contain/clean spill transitions persisted spill state | `src/farmbench/engine/machinery.ts#containMachineSpill`, `#cleanMachineSpill` |
| Buyer/disposal gate | Fuel-grade stamp persists and uplifts burn/wear | `src/farmbench/engine/machinery.ts#stampMachineFuelQuality`, `#fuelQualityUpliftPct` |
| Ledger/NAV settlement | Fuel burn against reserve mutates litres with 5 L reserve floor | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L` |

Verdict: Holds.
Evidence class: source-verified.
