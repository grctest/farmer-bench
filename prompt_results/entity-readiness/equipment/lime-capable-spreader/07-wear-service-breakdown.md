# Stage 7 — Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence: source-verified. No runtime probe.

`applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overloadUplift))` and persists hours/condition/resale. Service is due at 100 engine-hours or 500 km; `machineHoursUntilService` counts down truthfully; `runScheduledMaintenance` debits the condition-gain quote floored at the NAV it records. `breakdownHazard = min(0.25, 0.01 + 0.15×((100−condition)/100)×min(1,hours/10))`, uplifted by neglect and cold risk and capped at 0.6 on a live tick, with a disclosed `paused_operator` alert and `repair_machine` enabling tool. No corrosive-lime case is modelled (prompt asked "if modelled").

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/machinery.ts#schedule_maintenance` (1610); `get_machinery_status` | source-verified | `hoursUntilService`, `dueInKm`, `maintenanceScheduled`, `grounded` public. |
| Reachable | Pass | `machineServiceOverdue` (747–755); `machineryNeglectUpliftWithLedger` | source-verified | Overdue clock or explicit booking; insufficient cash defers non-destructively. |
| Executed | Pass | `machinery-system.ts#createMachinerySystem` wear + maintenance passes (438–497, 665–674, 2680–) | source-verified | Wear, breakdown roll and service on real ticks. |
| Effective | Pass | `applyMachineWear`, `repairMachine`, `withRecomputedResale` | source-verified | Condition/hours/resale change; service restores to 100 and resets clocks. |
| Observable/recoverable | Pass | `SERVICE_DUE`, `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED` notices; `observe-alerts.ts` enabling-tool map (4422–4424) | source-verified | Named `repair_machine`/`activate_work_order`. |
| Settled/durable | Pass | `runScheduledMaintenance` `applyEffects` posting; `machineMaintenanceCostCents` NAV floor | source-verified | Balanced posting; cannot mint NAV. |
| Repeatable/economical | Pass (technical) | `applyMachineOdometer` unconditional (671) | source-verified | Resolved F-EQ-02; economics not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `schedule_maintenance` (machinery, `schedule_maintenance`, `M/A/E`); `get_machinery_status` (`*`); `repair_machine` (Stage 8). Fallback keys include `machineId`, `dry_run`.
- **Registration and availability.** `machineryToolEntries` (maintenance at 47, status at 43); repair group at 46/46.5; all provider-visible.
- **Handler.** `schedule_maintenance` stamps `maintenanceScheduled`; the Night pass charges the exact quote; `get_machinery_status` projects hours/odometer dues.
- **Engine mutation.** `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100` (237), `#machineHoursUntilService` (240–247), `#machineMaintenanceCostCents = max(dealerRepairQuoteCents(gain), NAV uplift)` (253–262), `#applyMachineWear` (265–295), `#breakdownHazard` (301–311), `#machineBreakdownProbability` (317–335), `#MACHINE_SERVICE_DISTANCE_KM = 500` (657), `#machineServiceOverdue` (747–755), `#machineryNeglectUpliftPct` (763–773), `#COLD_WEAR_MULTIPLIER = 4` (167), `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609), `#coldStartFailureRisk`/`#COLD_START_UPSET_PCT` (1585–1595).
- **Scheduler/Night caller.** `machinery-system.ts`: cold risk computed from `coldStartFailureRisk`/`sprayerWaterFreezeRisk` (368–373), wearFactor `freezing ? 4 : 0.5` (438–440), `machineBreakdownProbability` roll (423–437, 476–484), `applyMachineWear` with persisted weather (497), `outOfService`/`readyTick` from `machineRepairQuote`, `applyMachineOdometer` every phase (671), `runScheduledMaintenance` at Night (673, 2680+). `applyMachineColdExposure` caps annual nights (2643).
- **Persisted state and invariants.** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, `coldExposureCount`, `lastColdExposure*`, `mudWorkHours`, `weatherWearDeltaPct`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `NOTICE-SERVICE-DUE`, `NOTICE-MAINTENANCE-DEFERRED`, `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`, `MACHINE_COLD_EXPOSURE`, `NOTICE-COLD-EXPOSURE-*`; `observe-alerts.ts` maps codes to enabling tools; `get_machinery_status` publishes `coldExposureApplicable`, `coldStartRiskPct`, `wear` stamps.
- **Ledger/NAV settlement.** Service debits `machineMaintenanceCostCents` floored at NAV uplift via `applyEffects`; `withRecomputedResale` recomputes residual from stable `fullConditionValueCents`.
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (258–520, 650–690), `#runScheduledMaintenance` (2680+), `#applyMachineColdExposure` (2572–2677); `src/farmbench/engine/observe-alerts.ts` (4422–4427).
- **Evidence class.** source-verified.

## Findings / resolved

- No open finding in this stage.
- Resolved since prior audit: LM-COLD-CAP (annual exposure cap) and F-EQ-02 (odometer every phase/ruleset) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
