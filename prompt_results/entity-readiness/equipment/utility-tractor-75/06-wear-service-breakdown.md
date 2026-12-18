# Stage 6: Wear, service and breakdown

**Stage verdict: Partially functional.** Wear, 100-hour service, breakdown hazard, grounding and Night service all run, but the 500 km odometer effectively halves the service interval, and the breakdown recovery path is weaker than documented. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening (utility tractor 3,200 h, condition 65, service clock fresh at opening because `lastServiceEngineHours = engineHours`); horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `get_machinery_status`, `schedule_maintenance`, `repair_machine` registered once. |
| Reachable | PASS | Service due is state-derived; status and observation publish the clock. |
| Executed | PASS | `runScheduledMaintenance` runs at Night and services overdue units; breakdown rolls in the wear pass. |
| Effective | PARTIAL | Service and breakdown persist, but the distance interval binds at 50 h and low condition adds no extra downtime. |
| Observable and recoverable | PARTIAL | `SERVICE_DUE`, `MACHINE_GROUNDED`, due-service deadline; `schedule_maintenance` refuses with `SERVICE_NOT_DUE` after a breakdown that did not cross the service interval. |
| Settled and durable | PASS | Service posts `repairs`/`cash`; condition/resale writes are canonical. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `get_machinery_status` (order 43, phase `'*'`); `schedule_maintenance` (order 47, phase `E`); `repair_machine` (order 46, phase `M/A/E`). |
| Registration and availability predicate | All in `machineryToolEntries`, one entry each; no `available()` predicate; phase gates only. |
| Handler | Status inline read; `schedule_maintenance` inline invoke; `repairToolEntries` for repair. |
| Engine mutation | `machineHoursUntilService`, `machineServiceOverdue`, `machineMaintenanceCostCents`, `breakdownHazard`, `machineBreakdownProbability`, `rollBreakdown`, `machineryNeglectUpliftPct`, `ppeHazardFactor`; `runScheduledMaintenance` heals to 100 and resets `lastServiceEngineHours`/`odometerKm`; the breakdown branch stamps `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`. |
| Scheduler/Night caller | Machinery TickSystem: wear/breakdown pass, then `runScheduledMaintenance` at Night (after `applyMachineOdometer`), then `completeReadyRepairs` at the start of the next pass. |
| Persisted state and invariants | `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `maintenanceScheduled`, `coldStartRiskPct`; `assertConditions` checks condition 0..100 and maintenance-state sanity (last service ≤ hours). |
| Observation | `SERVICE_DUE` (`NOTICE-SERVICE-DUE-...`), `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`, `MACHINE_GROUNDED`, `REPAIR_COMPLETED`; due-service deadline row enabling `schedule_maintenance`; status hours/km-to-service. |
| Ledger/NAV settlement | Night service debits `repairs` and credits `cash` by `machineMaintenanceCostCents`; wear also posts `repairs` per working hour. |
| Exact source symbols | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (100), `#MACHINE_SERVICE_DISTANCE_KM` (500), `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#rollBreakdown`, `#GROUNDED_CONDITION` (40), `#machineGrounded`, `#machineWorkRateFactor`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `#completeReadyRepairs`, `#applyMachineOdometer`; `src/farmbench/engine/machinery.ts#MACHINE_ODOMETER_KM_PER_HOUR` (10). |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Hour clock.** `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))`; at 100 h `machineServiceOverdue` is true and Night service is due automatically (`runScheduledMaintenance` includes every serviceable overdue machine, not just scheduled ones).
- **Distance clock.** `applyMachineOdometer` adds `hours × 10 km` on every phase for each bound/working machine. 500 km is therefore reached after **50 engine hours**, so the distance interval binds first and the advertised "100 h or 500 km" cadence is effectively 50 h. This doubles service frequency and its cash cost.
- **Service price.** `machineMaintenanceCostCents = max(dealerRepairQuoteCents(machine, 100 − condition), NAV gain to 100)`. At the opening unit (condition 65, full-condition 2,769,231c) the quote is 1,800,000 × 35% = 630,000c while the NAV gain is about 181,000c, so the Night debit is 630,000c. Insufficient cash defers the service with `MAINTENANCE_DEFERRED`.
- **Breakdown hazard.** `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100 − condition)/100) × min(1, hours/10))`, then `machineBreakdownProbability` adds neglect uplift and cold risk and caps the total at 0.6. At condition 40 and 10 h: 0.01 + 0.15 × 0.6 = 0.10 before uplifts.
- **Breakdown consequences.** `outOfService: true`, `readyTick = now + days×4`, `repairTimeDays` from `machineRepairQuote` with a fixed 20-point gain. The bound order is paused with reason `machine breakdown`. No cash or parts are debited by the breakdown itself; wear expense already posted per hour. `completeReadyRepairs` clears `outOfService` when the tick elapses but resumes only ids stored in `repairResumeWorkOrderIds` - the breakdown path stores none - and the carry-over state machine never auto-resumes an operator pause. Recovery is therefore manual (`repair_machine`, then `activate_work_order`/`resume_work_order`).
- **Documented 5-day low-condition downtime.** `repairDowntimeDays` chooses the base from `conditionGain` (`<= 20 → 2`, else 4), not from the machine's condition. A machine at condition 5 with a 20-point gain still takes 2 days, not 5 (UT-M7).
- **Maintenance as recovery.** `schedule_maintenance` refuses unless the hour/distance interval is overdue (`SERVICE_NOT_DUE`). A breakdown that did not cross the interval cannot be recovered through it, even though the grounded notice mentions it.

## Findings

- UT-M2 (odometer scale halves the service interval), UT-M7 (breakdown recovery and low-condition downtime) - see [findings-and-fixes.md](findings-and-fixes.md).
