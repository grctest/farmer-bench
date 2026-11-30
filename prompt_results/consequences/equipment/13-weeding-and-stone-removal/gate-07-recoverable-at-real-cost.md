# Gate 07 — Recoverable at real cost

Re-pass, treatment, calibration, repair and replacement are reachable, bounded and
charged once, except hopper/residue cleaning which has no cost path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `calibrate_equipment`, `repair_machine`, `lay_up_machine`, treatment via charges | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | Calibration kinds and intervals gate overdue state; grounding gates rebinding | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Repair quotes from full-condition basis; calibration clears overdue stamps | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Engine mutation | Wear, breakdown hazard and cold loss bounded; repair restores without erasing history | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |
| Scheduler/Night caller | Scheduled maintenance and lay-up run at Night; cold-start risk gates freezing work | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Persisted state | Condition/hours/service/calibration stamps persist on the machine | `src/farmbench/engine/state/types.ts#FarmState` |
| Observation/alert | Repair-completed and calibration-status notices point at resume | `src/farmbench/engine/observe-alerts.ts#REPAIR_COMPLETED`, `src/farmbench/engine/observe-alerts.ts#CALIBRATION_STATUS` |
| Recovery action | Treatment charge, re-pass cost, parts/downtime all priced | `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Buyer/disposal gate | Post-repair resale uses restored condition with history (no compounding) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Each recovery posts once; lay-up posts its storage-prep cost once | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` |
| Hopper/residue cleaning | MISSING — no stone-hopper or weeder-residue cleaning state, cost or effect located | MISSING |

Verdict: Partially functional
Evidence class: source-verified
