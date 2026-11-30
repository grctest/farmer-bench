# Gate 07 — Recoverable at real cost

Re-pass, treatment, calibration, repair and replacement are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Calibrate | Calibrate tool entry | src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry |
| Repair | Repair machine path | src/farmbench/engine/machinery.ts#repairMachine |
| Clean | Cleaning action priced | src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry |
| Spill clean | Spill cleanup writer | src/farmbench/engine/machinery.ts#cleanMachineSpill |
| Fire cleanup | Once-per-fire cleanup | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| Lay-up | Winter lay-up cost | src/farmbench/engine/machinery-system.ts#applyMachineLayUp |
| Scheduled maint | Night maintenance | src/farmbench/engine/machinery-system.ts#runScheduledMaintenance |
| Treatment | Species treatment charge | src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents |
| Quote/downtime | Bounded cost + delay | src/farmbench/engine/machinery.ts#repairQuoteCents |
| No erase | History retained on repair | src/farmbench/engine/machinery.ts#repairMachine |

Verdict: Pass — recovery is priced, bounded and history-preserving.

Evidence class: source-verified
