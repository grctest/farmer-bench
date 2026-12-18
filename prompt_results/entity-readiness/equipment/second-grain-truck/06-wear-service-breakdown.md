# Stage 6: Wear, service and breakdown

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `get_machinery_status`, `repair_machine` single registry entries. |
| Reachable | PASS | 100 h / 500 km clocks observable; owner cash can pay the service quote. |
| Executed | PASS | `runScheduledMaintenance` runs at Night per machine. |
| Effective | PASS | Servicing restores condition, resets hours/odometer, charges the NAV-floored quote. |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MAINTENANCE_COMPLETED` notices with enabling tool. |
| Settled and durable | PASS | Ledger `repairs/cash` posting; resale recomputed from stable basis. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; breakdown readiness constant drifts from prompt wording (TR2-REPAIR-READINESS-DRIFT). |

## Complete trace

- **Public tool/action and schema.** `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, lines 1612–1680), `get_machinery_status` (638–825), `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, 57–499).
- **Registration/availability.** Single registry entries admitted through `providerVisibleTools`; `validateToolArgs` checks `machineId`.
- **Handler.** `schedule_maintenance.invoke` (machinery.ts tools 1612–1680) rejects unknown machine, already scheduled and `SERVICE_NOT_DUE`, stamps `maintenanceScheduled = true`.
- **Engine mutation.** `src/farmbench/engine/machinery.ts#machineHoursUntilService` (240–247) = `max(0, 100 − (engineHours − lastServiceEngineHours))`; `#machineServiceOverdue` (747–755) also fires at `odometerKm ≥ MACHINE_SERVICE_DISTANCE_KM` (500, line 657); `#machineMaintenanceCostCents` (253–262) = `max(dealerRepairQuoteCents, NAV gain)`; `#breakdownHazard` (301–311) = `min(.25, .01 + .15 × ((100−condition)/100) × min(1, hours/10))`; `#machineBreakdownProbability` (317–335) caps neglect/cold uplift at **0.6**.
- **Scheduler/Night caller.** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (258+): probability layered with PPE, neglect and cold risk (423–437); `rollBreakdown` per `machineId` (476–483); on failure sets `outOfService: true`, `readyTick` from `machineRepairQuote.days`, `partsStatus`, `workshopJobId` on **that unit only** (484–509); work orders bound to the broken unit are paused (553–570); the first truck remains active. Odometer runs every phase (671); `runScheduledMaintenance` runs at Night (672–674).
- **Persisted state/invariants.** `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus` per machine; status publishes all (697–726). Invariants bound machine money (invariants.ts 1568–1574).
- **Observation/alert.** `SERVICE_DUE` notice at the moment the clock crosses (machinery-system.ts 2697–2711) naming `schedule_maintenance`; `MAINTENANCE_DEFERRED` when cash short (2734–2745); `MAINTENANCE_COMPLETED` (2788–2798).
- **Ledger/NAV settlement.** Night service posts `repairs/cash` at `machineMaintenanceCostCents` (machinery-system.ts 2763–2780); `withRecomputedResale` keeps NAV consistent (`machinery.ts#withRecomputedResale`, 561–574).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#repairDowntimeDays`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#MACHINE_LAY_UP_COST_CENTS` (2356).

## Entity-specific checks

- Service clock is per `machineId`: `runScheduledMaintenance` maps over machines (2686–2692, 2781–2787), so the second truck's 100 h/500 km service is independent of the first.
- A breakdown pauses only orders whose `machineId` (or working implement id) is the broken unit (`machinery-system.ts`, 553–570); the first truck's orders keep running. `repair_machine` recovery is the named next tool, and `pausedWorkOrderIdsForMachine` (`machinery.ts`, 1178–1192) records the resume list.
- **TR2-REPAIR-READINESS-DRIFT (Low):** prompt expects readiness "2 days (5 if condition <20)". Current code passes a fixed `conditionGain: 20` into `machineRepairQuote` (machinery-system.ts 487–495), and `repairDowntimeDays` (machinery.ts 1011–1039) computes `base = conditionGain <= 20 ? 2 : 4`, plus parts delay `0 in stock / 5 peak / 2 otherwise`. So the 5-day figure arises from *peak-season parts*, not from condition <20, and a badly worn unit does not get a longer readiness than a lightly worn one.

## Findings

- **TR2-REPAIR-READINESS-DRIFT (Low)** — breakdown readiness is part/peak-driven, not condition-driven as the prompt expects.

## Resolved since prior audit

- **F-EQ-02** (odometer live only in realism ruleset) resolved: `applyMachineOdometer` runs unconditionally each phase (`machinery-system.ts`, 669–671).
- **odom-drift** resolved: nightly odometer accumulation via `accumulateMachineOdometerKm` (`machinery.ts`, 2177–2190).

Back to the [pack index](README.md).
