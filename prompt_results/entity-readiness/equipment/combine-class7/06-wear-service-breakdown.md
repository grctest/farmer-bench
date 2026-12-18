# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `repair_machine`, `get_machinery_status` registered once |
| Reachable | PASS | `DUE_SERVICE`/`MACHINE_GROUNDED` gates with enabling tools; cash/worker gates are state-derived |
| Executed | PASS | Night machinery pass rolls wear and breakdown; scheduled jobs complete at ready tick |
| Effective | PASS | condition/hours/odometer/outOfService/readyTick persist; bound orders pause |
| Observable and recoverable | PASS | `hoursUntilService`, `dueInKm`, `readyTick`, `repairTimeDays`, `partsStatus`, `MACHINE_GROUNDED`, breakdown recovery alerts |
| Settled and durable | PASS | `withRecomputedResale` and once-keyed repair ledger; invariants post-invoke/tick |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Service intervals | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100`, `#MACHINE_SERVICE_DISTANCE_KM = 500`, `#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Service price | `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` = `max(dealerRepairQuoteCents(machine, 100−condition, false), NAV uplift restored by withRecomputedResale(machine,100))` — cannot mint NAV | source-verified |
| Hazard | `src/farmbench/engine/machinery.ts#breakdownHazard` = `min(.25, .01 + .15×((100−condition)/100)×min(1,hours/10))`; `#machineBreakdownProbability` caps neglect+cold uplift at 0.6 | source-verified |
| Roll | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` lines 423–510: `rollBreakdown(...)` over worked machines; on break sets `outOfService: true`, `readyTick: readyTickAfterDays(ticks, machineRepairQuote(...).days)`, `repairTimeDays`, `partsStatus`, `workshopJobId`, and pauses bound orders (`MACHINE_GROUNDED` notice) | source-verified |
| Downtime days | `src/farmbench/engine/machinery.ts#repairDowntimeDays` = `max(1, (gain≤20?2:4) + repairPartsDelayDays − express − yard)`; `#repairPartsDelayDays` 0 in stock / 5 peak / 2 otherwise; the prompt's "2 days (5 if condition <20)" maps to this parts-layered quote, not a separate literal constant | source-verified |
| Recovery | `schedule_maintenance` (`registry/machinery.ts`) books and `completeReadyRepairs`/`runScheduledMaintenance` at Night clear `outOfService` and reset clocks; `repair_machine` is the direct alternative | source-verified |
| Odometer | `src/farmbench/engine/machinery.ts#accumulateMachineOdometerKm` + `machinery-system.ts#applyMachineOdometer` runs **unconditionally every phase** (line 671), so the 500 km clock is reachable in every ruleset | source-verified |
| Observations | `get_machinery_status` publishes `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`, `outOfService`, `readyTick`; `ENABLING_TOOL_BY_CODE` maps `DUE_SERVICE`/`shop:service-due` to `schedule_maintenance` | source-verified |

## Entity-specific checks

- Starting combine: 4,100 h and no `lastServiceEngineHours` stamp other than itself (`scenario.ts` sets it to engine hours), so `hoursUntilService` starts at 100; the 100 h/500 km clocks are live.
- A breakdown during a harvest pass pauses the bound work order with an actionable recovery; repair completion resumes the persisted `repairResumeWorkOrderIds` list.
- Neglect/cold uplift is capped at 0.6; the standalone hazard is capped at 0.25.

## Findings

- No stage-specific finding.

## Resolved since prior audit

- F-EQ-02 (odometer only in the realism ruleset) is resolved: `applyMachineOdometer` runs in the unconditional per-tick pass.

Back to the [index](README.md).
