# Gate 2 — Immediate and stateful (tractors/tillage)

The first material effect of every reachable failure changes persisted machine, work-order, soil, fuel, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `till` order on chisel/cultivator/subsoiler; `calibrate_equipment`; maintenance and repair tools | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | `checkMachineConfigure` rejects incompatible power-unit/implement pairs before any mutation | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`IMPLEMENT_INCOMPATIBLE`) |
| Handler | Machinery tick applies wear, fuel burn, cold exposure, breakdown rolls to the working units | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | `applyMachineWear` (condition/hours), `machineFuelBurnL` + `fuelBurnAgainstReserve` (tank vs 5 L reserve), `machineColdExposureLossPct` | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#fuelBurnAgainstReserve`, `#machineColdExposureLossPct`, `#FUEL_TANK_RESERVE_L` |
| Scheduler/Night caller | Breakdown pauses the order (`rollBreakdown`); `machineGrounded` (cond < 40) stops progress at rate 0 | `src/farmbench/engine/machinery.ts#rollBreakdown`, `#machineGrounded`, `#machineWorkRateFactor`, `#GROUNDED_CONDITION` |
| Persisted state | Condition, engine hours, odometer, fuel litres; field `compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `weedSeedbank`, `seedbedQuality`, `lastTillageYearIndex/Day` | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor` |
| Observation/alert | Reserve warning at 5 L; cold-exposure loss; grounded/breakdown status with `repair_machine` enabling tool | `src/farmbench/engine/machinery-system.ts` (reserve/cold alerts), `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Same-tick recovery tools mutate the same persisted fields (condition via repair, fuel via refill, stamps via calibration) | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Condition loss immediately reprices `machineSaleQuoteCents` | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Fuel burn and repair post cash/liability lines once per completion hook | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — cleaning residue from points/shanks/rollers/couplers/cooling surfaces has no
persisted dirt state or cost path; fire has no machine/structure/worker mutation; spills
have no creation/containment/cost mutation (gaps F-T1..F-T3).

Verdict: **Fully functional** (for all implemented mechanics; missing-mechanic statefulness is charged to gates 7/8)

Evidence class: source-verified
