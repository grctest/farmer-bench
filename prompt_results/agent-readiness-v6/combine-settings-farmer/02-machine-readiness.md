# Stage 2 — Machine readiness

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Fully functional.** Service scheduling, repair (direct and shop), calibration and refuel are singly registered, admitted by their closed schemas, gated by condition/delivery/parts/fuel, mutated synchronously, settled once, observed with enabling tools, and recovered (orders resume after repair). Cold-start and axle-limit authorities are live.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `schedule_maintenance` `registry/machinery.ts#1612`; `repair_machine` `registry/machinery-repair.ts#57`; `manage_shop` `registry/shop.ts#27`; `calibrate_equipment` `registry/machinery-logistics.ts#112`; `refuel` `registry/machinery-logistics.ts#799`. One entry each. | source-verified |
| Reachable | Pass | `configure_machine` refuses grounded machines (`registry/machinery-configure.ts#103`); activation refuses `MACHINE_OUT_OF_SERVICE`/`DUE_SERVICE`/`COLD_START_REFUSED`/`MACHINE_NOT_DELIVERED`/low fuel (`engine/scheduler/machine-capability.ts#185,234,246,270,290`), each with an `enablingTool` naming the enabling action. | source-verified |
| Executed | Pass | `repairMachine` (`engine/machinery.ts#466`) returns units to service; shop `completeRepairJob` (`engine/shop.ts#444`) calls the same `repairMachine`; `createMachinerySystem` (`engine/machinery-system.ts`) runs the per-tick fleet pass. | source-verified |
| Effective | Pass | Condition gain, `outOfService`/`readyTick` clear, calibration clock reset, tank fill and winterDiesel flag all mutate persisted machine state. Cold risk feeds real breakdown probability (`machinery-system.ts#368-436`) and `COLD_WEAR_MULTIPLIER=4` (`machinery.ts#167`, used at `machinery-system.ts#439`); spring axle limit owner is `engine/calibrated-livestock.ts#axleLimitLb` (consumed at `engine/scheduler/index.ts#458` and `engine/crop-haul.ts#433`). | source-verified |
| Observable/recoverable | Pass | `get_machinery_status` exposes condition, `dueInKm`, `maintenanceScheduled`, `readyTick`, `partsStatus`, `repairResumeWorkOrderIds`, `coldStartRiskPct`, `lowFuelReserve` (`registry/machinery.ts#700-769`). Paused orders resume via `repairResumeWorkOrderIds` (`machinery.ts#104,1114,1168,1178`; `machinery-system.ts#1061`) and scheduler `autoResumeDecision`/`autoResumePlan` (`engine/scheduler/carry-over.ts#638,799`). | source-verified |
| Settled/durable | Pass | `repairQuoteCents`/`repairPartsDelayDays`/`repairDowntimeDays` (`machinery.ts#1042,997,1011`) are posted by `repair_machine` as a `parts`+`labour` debit equal to `partsCents+labourCents` with cash/inventory legs (per `lat.md/machinery-labor.md` §Machinery wear); some NAV via `resaleValueCents`/`fullConditionValueCents` (`machinery.ts#withRecomputedResale`). | source-verified |
| Repeatable/economical | Pass | Repair rewrites the resume list (including empty), so a stale job cannot resume orders a new job never paused; grounded machines return 0 work rate (`machineWorkRateFactor` per `lat.md/machinery-labor.md`). | source-verified |

## Complete trace

- **Public tool / action + schema.** `schedule_maintenance` (machinery.ts#1612), `repair_machine` (machinery-repair.ts#57), `manage_shop` (shop.ts#27), `calibrate_equipment`, `refuel` (machinery-logistics.ts#112, #799), `configure_machine` (machinery-configure.ts#148).
- **Registration / availability predicate.** `machineryToolEntries`, `repairToolEntries`, `shopToolEntries`, `refuelToolEntry`, `calibrateToolEntry`, `configureMachineToolEntry`; phase `M/A/E` for the mutations; `availableToolsForState` gates by domain/phase.
- **Handler.** shop router in `registry/shop.ts`; repair router `registry/machinery-repair.ts#370` calls `repairMachine`; calibration/refuel routers in `registry/machinery-logistics.ts`.
- **Engine mutation.** `applyMachineWear` (machinery.ts#265), `breakdownHazard` (#301), `rollBreakdown` (#446), `repairMachine` (#466), `machineGrounded` (#722), `coldStartFailureRisk` (#1589, `COLD_START_UPSET_PCT=0.25` #1585), `axleLimitLb` (calibrated-livestock.ts#710), `createMachinerySystem` (machinery-system.ts) and its cold/breakdown/wear/parts gates (#335-489), repair resume completion (#1061).
- **Scheduler / Night caller.** `engine/scheduler/machine-capability.ts#185-294` gates dispatch; `machinery-system.ts#476-489` rolls Night breakdowns and quotes repairs; `carry-over.ts#638/799` resumes orders.
- **Persisted state / invariants.** Machine fields `condition`, `readyTick`, `outOfService`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`, `calibrationDays`, `fuelTankL`, `winterDiesel`, `combineSettings`; validated in `engine/state/invariants-foundation.ts#279-380` and combine bounds #345-362.
- **Observation / alert.** `get_machinery_status` fields above; `repair`/`refuel`/`unlay_machine` enabling codes; cold-start notice `COLD_START_REFUSED`.
- **Ledger / NAV settlement.** Repair debits `repairs`/credits `cash` and inventory parts leg; resale recomputed on condition writes; NAV machinery bucket at `engine/scoring.ts#780-781`.
- **Exact source symbols.** `repairMachine`, `machineRepairQuote`, `breakdownHazard`, `rollBreakdown`, `applyMachineWear`, `machineGrounded`, `coldStartFailureRisk`, `axleLimitLb`, `createMachinerySystem`, `openRepairJob`, `completeRepairJob`, `shopToolEntries`.

**Not re-probed.** No runtime repair/refuel/calibration cycle was invoked; success, idempotency and Night posting are derived from current source and the `lat.md/machinery-labor.md` implementation map, not from an observed run.
