# Gate 01 — triggerable-and-reachable

Triggerable and reachable — the omission, delay, overload, contamination, weather exposure or failure can actually occur through public tools, work orders, scheduler/Night systems or persisted state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Create-spray work order; `manage_sprayer` register/clean/rinsate/notify/inventory; `calibrate_equipment`; `repair_machine`; Night scheduler spray path | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Registration/availability predicate | Sprayer ops registered in equipment catalog; availability via machine capability and qualification gates | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`; `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Handler | Spray work-order handler validates label/buffer then applies spray completion | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Engine mutation | Label check, resistance update, tank-mix conflict, drift deposition, REI clock | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; `#resistanceFactorAfterSpray`; `#firstTankMixConflict`; `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` |
| Scheduler/Night caller | Scheduler work-order activation and Night carry-over resume the spray queue | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Machine condition/hours/service, hygiene register per machine/field, product inventory, field REI/PHI, violation ledger | machineId + equipmentId; hygiene register; `laidUp` / `layUpYearIndex` |
| Observation/alert | Label refusals, hygiene/calibration/service alerts, work-window and drift/neighbor observations | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts`; `src/farmbench/engine/work-windows.ts#workWindowGate` |
| Recovery action | `manage_sprayer` clean/rinsate/notify, `calibrate_equipment`, `repair_machine`, shop jobs, lay-up | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `#disposeRinsate`; `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Crop grade/refusal and sprayer resale/collateral consume the residue/condition truth | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Product use, cleanup/repair fees and fines post once; NAV recomputed | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional

Evidence class: source-verified
