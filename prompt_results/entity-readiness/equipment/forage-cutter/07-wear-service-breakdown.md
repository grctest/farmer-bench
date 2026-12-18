# Stage 7: Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence classes: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `repair_machine`, `get_machinery_status`, service-due notice. |
| Reachable | PASS | Service due at 100 engine-hours or 500 km; operator/cash gates explicit; service overdue blocks binding. |
| Executed | PASS | Night pass computes wear, hazard, breakdown and service debit via live callers. |
| Effective | PASS | Condition and hours persist; condition-gain repair quote floored at recorded NAV uplift; breakdown capped at 0.6. |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MAINTENANCE_COMPLETED` notices; `paused_operator` breakdown alert names `repair_machine` + `activate_work_order`. |
| Settled and durable | PASS | Balanced `repairs`/`cash` posting, hours/odometer reset, post-invoke invariants. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action & schema:** `schedule_maintenance` (machinery.ts order 47), `repair_machine` (`machinery-repair.ts#repairToolEntries` order 46, hand-written closed schema), `get_machinery_status` (order 43).
- **Registration / availability:** in `TOOL_REGISTRY` once; machinery domain dry-run wrapped; phase `M/A/E`.
- **Handler / engine math:** `applyMachineWear` (`machinery.ts` line 265) = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overload))`; persists hours, condition and resale through `withRecomputedResale`. `machineHoursUntilService` (line 240) = `max(0, 100 - (engineHours - lastServiceEngineHours))`; `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineServiceOverdue` (line 747) reads either clock; odometer accrues unconditionally every phase (`applyMachineOdometer`, machinery-system.ts line 2361, called at line 671).
- **Night caller:** `createMachinerySystem` computes `probability = machineBreakdownProbability(breakdownHazard(...) or headerBreakageHazard(...), {inRegime, neglectUplift, coldRisk})` (lines 423–437), rolls `rollBreakdown` (line 476), marks the machine out-of-service with `readyTickAfterDays` from a `machineRepairQuote` (lines 484–509), and pauses bound work orders as `'machine breakdown'` (lines 559–570). `runScheduledMaintenance` (line 2680) runs at Night (line 673): charges `machineMaintenanceCostCents(machine)` (line 2723), which is `max(dealerRepairQuote, NAV uplift)` (machinery.ts line 253), then `repairMachine(machine, 100-condition, 0)` with `lastServiceEngineHours` and `odometerKm` reset (lines 2755–2762).
- **Breakdown hazard (source-verified):** `breakdownHazard` (machinery.ts line 301) = `min(0.25, 0.01 + 0.15 × ((100-condition)/100) × min(1,hours/10))`; `machineBreakdownProbability` (line 317) layers neglect + cold risk and caps the total at 0.6. A live alert/disclosure accompanies the paused order and condition read.
- **Persisted state / invariants:** `engineHours`, `condition`, `resaleValueCents`, `odometerKm`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`; dispatcher post-invoke invariants.
- **Observation / alert:** `machineHoursUntilService` readout, `SERVICE_DUE` notice, `paused_operator` breakdown alert with enabling tools.
- **Ledger / NAV:** scheduled service posts `repairs` debit / `cash` credit once and cannot mint NAV because the charge is floored at the NAV uplift; insufficient cash defers with `MAINTENANCE_DEFERRED` and no partial posting.

## Entity-specific checks

- Probe condition 58 / 2,000 h raises `breakdownHazard` above a new unit's: `0.01 + 0.15×0.42×min(1,h/10)`.
- 100 h and 500 km clocks count down truthfully; the 500 km odometer writer runs every phase in every ruleset (F-EQ-02 resolved).
- Weather × cold wear and cold-start risk feed the same hazard path; no caller-supplied hazard is accepted.

## Findings

None at this stage. Back to the [pack index](README.md).
