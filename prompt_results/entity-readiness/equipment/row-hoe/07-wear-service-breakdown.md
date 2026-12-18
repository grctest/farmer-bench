# Stage 7 — Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence class: `source-verified` (math, live Night callers, notices). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance` / `repair_machine` registered once, provider-visible. |
| Reachable | PASS | Service due notices name `schedule_maintenance`; overdue service and breakdown are live Night states. |
| Executed | PASS | `applyMachineWear`, `rollBreakdown`, `runScheduledMaintenance`, `applyMachineOdometer` all called in `createMachinerySystem.run`. |
| Effective | PASS | Condition, hours, odometer, outOfService/readyTick, resale and cash change truthfully. |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, breakdown `outOfService`/`readyTick` and repair resume. |
| Settled and durable | PASS | Service debits `repairs`/credits `cash` once; invariants post-call and per tick. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `schedule_maintenance` (`machinery.ts` tool entries), `repair_machine` (`machinery-repair.ts#repairToolEntries`). |
| Registration / availability | Domain `machinery`, phase `M/A/E`; `MAINTENANCE_ALREADY_SCHEDULED` / `SERVICE_NOT_DUE` guards. |
| Handler / engine mutation | `runScheduledMaintenance` (machinery-system.ts:2680) charges `machineMaintenanceCostCents`, restores condition via `repairMachine`, resets `lastServiceEngineHours` and `odometerKm: 0`. |
| Scheduler / Night caller | `applyMachineWear` at lines 476–530; `rollBreakdown` at 476 with `machineBreakdownProbability` cap 0.6; `applyMachineOdometer` at 671 **every phase**; `runScheduledMaintenance` at 673 on Night. |
| Persisted state / invariants | `condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `repairTimeDays`, `coldStartRiskPct`; `assertStateInvariants`. |
| Observation / alert | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MACHINE_GROUNDED`, `NOTICE-COLD-EXPOSURE`; `get_machinery_status` publishes hours/odometer/due-in. |
| Ledger / NAV settlement | `machineMaintenanceCostCents = max(dealerRepairQuoteCents, NAV gain)` floored at the NAV uplift; one `repairs`/`cash` posting. |

## Entity-specific checks (all source-verified)

- **Wear formula:** `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` (plus loader-overload uplift); persists hours and condition through `withRecomputedResale`.
- **Service cadence:** `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineHoursUntilService(machine) = max(0, 100 − (engineHours − lastServiceEngineHours))`; `machineServiceOverdue` also checks odometer ≥ 500 km. Used unit mints hours/lastService at 2,000 → 100 h remaining (not immediately overdue).
- **Service cost:** `machineMaintenanceCostCents` takes the condition-gain dealer repair quote floored at the NAV gain `withRecomputedResale` records, so servicing cannot mint NAV. `runScheduledMaintenance` posts that exact quote and restores the machine.
- **Breakdown hazard:** `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; `machineBreakdownProbability` layers neglect/cold uplifts capped at 0.6; `rollBreakdown` draws on the seeded `machinery` stream. A breakdown sets `outOfService` with `readyTick = readyTickAfterDays(...)`, prices a 20-point-gain repair quote, and pauses bound orders.
- **Alert disclosure:** `SERVICE_DUE` notice names `schedule_maintenance`; the repair/breakdown path records `repairResumeWorkOrderIds` so completion resumes exactly the paused orders (`pausedWorkOrderIdsForMachine`).

## Resolved since prior audit

- **F-EQ-02** (odometer live only in realism ruleset) is resolved: `applyMachineOdometer` runs unconditionally at `machinery-system.ts:671` in every phase and ruleset.
- Prior "scheduler/Night actually run" gate: `runTick` calls `createSchedulerSystem` (slot `scheduler`) and `createMachinerySystem` (slot `machinery`) in canonical order before `scoring`/`observation`.

## Findings

None stage-specific.

Back to the [pack index](README.md).
