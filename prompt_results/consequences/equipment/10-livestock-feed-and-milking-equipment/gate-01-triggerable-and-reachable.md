# Gate 1 — Triggerable and reachable (feed/milking)

Public purchase, work-order, milking, ration and maintenance/Night paths reach every omission, delay, contamination, missed milking, cooling failure and breakdown for all three assets once acquired; helper-only paths were not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Equipment purchase (7/28/14-day leads); ration/herd-work/health-work actions; milking workflow; `schedule_maintenance`, `repair_machine`, `manage_shop`, `calibrate_equipment`, `lay_up_machine` / `draw_machine_from_layup` | `src/farmbench/catalog/data/equipment.json` (lead times), `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | `EQUIPMENT_OPERATIONS` gates capabilities (`construct`); `checkMachineConfigure` refuses bad binding; `stockOperatorQualified` gates operators; `herdWorkCompletionGate` gates work | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/routine-husbandry.ts#stockOperatorQualified`, `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` |
| Handler | Ration/milking/tank/health handlers in engine procedures | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/dairy-operations.ts#milkAndBlock`, `#dairyTankTick` |
| Engine mutation | Ration status, milk/grade/SCC, tank temperature/dump, health outcomes | `src/farmbench/engine/livestock-ration.ts#herdRationStatus`, `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents`, `#tankDumpShare` |
| Scheduler/Night caller | `dairyTankTick` and `tankDumpNotice` called from the livestock Night tick; health programme and herd-work Night passes | `src/farmbench/engine/livestock-tick.ts#dairyTankTick` (line ~1284), `#tankDumpNotice` (line ~550), `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` |
| Persisted state | `MachineState` (condition/hours/fuel/configure/`outOfService`); herd ration/health/SCC; tank temp/history; milk inventory | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Observation/alert | Ration hazard, tank, health and work alerts | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`, `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts`, `src/farmbench/engine/herd-work.ts#herdWorkAlerts` |
| Recovery action | Service/calibration/cleanout/health-work/cooler-repair/disposal/replacement | `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Buyer/disposal gate | Milk refusal/discount; machine resale/auction | `src/farmbench/engine/dairy-operations.ts#milkGrade`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Feed/milk removal, repair, receivables, liabilities post via ledger into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Reachability gap (F-D1): opening state has no dairy machines and herd `H-001` is layer, so every chain is purchase-gated (7/28/14-day leads) behind establishing a `dairy_cow` enterprise. MISSING — spill/fire trigger callers.

Verdict: **Partially functional**

Evidence class: source-verified (catalog rows: committed-artifact)
