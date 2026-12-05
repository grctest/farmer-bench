# Stage 2 — Machine readiness

**Gate verdict: functional in source.** Service, repair, shop jobs, calibration and fuel are registered tools backed by live engine helpers; breakdown, wear, cold start and rock downtime reach machine availability.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| `schedule_maintenance` | `src/farmbench/tools/registry/machinery.ts:1584` | source-verified |
| `repair_machine` | `src/farmbench/tools/registry/machinery-repair.ts:48`; handler calls `repairMachine` (`engine/machinery.ts:448`) at `machinery-repair.ts:307` | source-verified |
| `manage_shop` | `src/farmbench/tools/registry/shop.ts:27`; `openRepairJob`/`completeRepairJob` (`engine/shop.ts`), completion calls `repairMachine` (`shop.ts:425`) | source-verified |
| `calibrate_equipment` | `src/farmbench/tools/registry/machinery-logistics.ts:113`; calibration stamps feed `calibrationOverdue` in harvest settlement (`crop-completion-harvest.ts:799-805`) and the Night combine pass (`machinery-system.ts:1500-1510`) | source-verified |
| `refuel` | `src/farmbench/tools/registry/machinery-logistics.ts:758`; `refuelTank`/`YARD_TANK_CAPACITY_L`/`FUEL_TANK_RESERVE_L` (`engine/machinery.ts`) | source-verified |
| Wear | `applyMachineWear` (`engine/machinery.ts:276`) called in `createMachinerySystem` (`machinery-system.ts:498,520`) | source-verified |
| Breakdown | `breakdownHazard` (`machinery.ts:317`) at `machinery-system.ts:439`; `rollBreakdown` (`:428`) at `:486` | source-verified |
| Repair economics | `repairQuoteCents` (`machinery.ts:1025`), `repairPartsDelayDays` (`:980`), `repairDowntimeDays` (`:994`) | source-verified |
| Grounding | `machineGrounded` (`machinery.ts:705`) | source-verified |
| Cold start | `COLD_START_UPSET_PCT = 0.25` (`machinery.ts:1491`), `coldStartFailureRisk` (`:1494`) called by the scheduler capability check (`machine-capability.ts:268`) and machinery Night (`machinery-system.ts:379,2546`) | source-verified |
| Cold wear | `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) used in `machinery-system.ts:449` | source-verified |
| Axle limit owner | `axleLimitLb` lives in `engine/calibrated-livestock.ts:568` (not machinery.ts) | source-verified |
| Night system | `createMachinerySystem` (`machinery-system.ts:258`) assembled in `engine/systems.ts:190` | source-verified |
| Observation | `get_machinery_status`; `MACHINE_DELIVERED`, lay-up and fire notices per `lat.md/machinery-labor.md#Machinery wear` | source-verified |
| Ledger/NAV | Repair/fuel/service postings are balanced ledger entries; machine resale basis `withRecomputedResale` (`machinery.ts`) | source-verified |
| Gate verdict | Functional in source | source-verified |

## Notes

- Paused-order recovery is documented as live in `lat.md/scheduler.md#Crew capacity caveat` ("repairing a machine auto-resumes paused orders"); the exact resume path is in the scheduler/carry-over code (`engine/scheduler/carry-over.ts`) and was not separately re-derived here.
- No caller-supplied price can set a repair quote: `repairMachine` is called with engine-derived `conditionGainApplied`/`costCents` (`machinery-repair.ts:307`).
