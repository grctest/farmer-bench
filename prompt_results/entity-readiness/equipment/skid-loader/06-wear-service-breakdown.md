# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional** (source implements a coherent but different breakdown-ready-day rule than the prompt's "2 days / 5 if condition <20"; tracked as SKL-BREAKDOWN-DAYS, Low).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `machineHoursUntilService` triggers at 100 engine-hours | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100`, `#machineHoursUntilService` (lines 237–247) | source-verified | Pass |
| 500 km service interval | `machinery.ts#MACHINE_SERVICE_DISTANCE_KM = 500` (line 657); `#machineServiceOverdue` (line 747) | source-verified | Pass |
| `machineMaintenanceCostCents` = condition-gain repair quote floored at restored NAV | `machinery.ts#machineMaintenanceCostCents` (lines 253–262) | source-verified | Pass |
| `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1, hours/10))` | `machinery.ts#breakdownHazard` (lines 301–311) | source-verified | Pass |
| Hazard capped at 0.6 under neglect/cold | `machinery.ts#machineBreakdownProbability` (lines 317–335) | source-verified | Pass |
| Breakdown sets `outOfService`, `readyTick`, pauses bound orders | `machinery-system.ts` lines 476–510, 555–570; `#completeReadyRepairs` lines 1040–1085 | source-verified | Pass |
| `schedule_maintenance` is the actionable recovery; Night runs scheduled service | `src/farmbench/tools/registry/machinery.ts` schedule handler (lines 1612–1650); `machinery-system.ts#runScheduledMaintenance` (line 2680, invoked line 673) | source-verified | Pass |
| Prompt's "readiness in 2 days (5 if condition <20)" | current source uses `repairDowntimeDays` with fixed `conditionGain: 20` → 2/4/7 days by parts/season, never by current condition | source-verified | **Divergent (Low)** |

## Complete loop trace

- **Exposed.** `schedule_maintenance` (order 47, phase `E`, domain `machinery`) is the agent-facing service tool; `repair_machine` (order 46, phase `M/A/E`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`) is the breakdown recovery tool. Night service is an engine system (`createMachinerySystem`), not a separate tool.
- **Reachable.** `schedule_maintenance` accepts a machine id, refuses duplicate bookings (`MAINTENANCE_ALREADY_SCHEDULED`) and refuses if neither the hour clock nor the odometer is due (`MAINTENANCE_NOT_DUE` with `hoursUntilService`, `odometerKm`). The hour/distance values come from state, never from the caller.
- **Executed.** At Night, `runScheduledMaintenance` posts the `machineMaintenanceCostCents` quote once (balanced `repairs`/`cash`, floored at NAV uplift), resets `lastServiceEngineHours` and the odometer clock, and clears the booking. `createMachinerySystem` rolls `rollBreakdown` per machine per worked tick using `machineBreakdownProbability(breakdownHazard × PPE, { inRegime, neglectUplift, coldRisk })`; on failure it stamps `outOfService: true` and `readyTick = readyTickAfterDays(clock.ticks, repairQuote.days)` with `conditionGain: 20`, and pauses active/reserved orders to `paused_operator` with reason `machine breakdown`. `completeReadyRepairs` clears `outOfService` when `readyTick <= ticks`.
- **Effective.** Condition/hours/odometer are read from persisted seams; a breakdown removes capacity and stops progress until repaired; maintenance changes condition/NAV and posts a real cost; the hazard is bounded by 0.25 standalone and 0.6 uplifted. `machineWorkRateFactor` returns 0 below `GROUNDED_CONDITION = 40`, so even a direct rate reader cannot progress a grounded loader.
- **Observable and recoverable.** `get_machinery_status` publishes `outOfService`, `readyTick`, `hoursUntilService`, `odometerKm`, `distanceUntilServiceKm`, `maintenanceScheduled`; notices name `repair_machine` / `schedule_maintenance`. The paused work order carries `pausedReason: 'machine breakdown'` and is resumed from persisted `repairResumeWorkOrderIds` or the scheduler recovery path.
- **Settled and durable.** Maintenance and repair costs post through `postLedgerEntry` with balanced accounts; service/resale writes route through `withRecomputedResale`; `readyTick` persists across ticks and phase boundaries. Post-invoke invariants run in the dispatcher.
- **Repeatable and economical.** A second season starts from persisted `engineHours`, `lastServiceEngineHours` and `odometerKm`; the 100 h / 500 km clocks persist. Guard paths (overdue service, grounded unit, insufficient cash) fail safely without partial postings. No runtime probe was performed.

### Divergence detail (SKL-BREAKDOWN-DAYS)

The prompt states breakdown readiness is "2 days (5 if condition <20)". Current source does not implement a condition-banded ready time: `src/farmbench/engine/machinery-system.ts` lines 488–501 always price a breakdown repair with `conditionGain: 20`, so `repairDowntimeDays` returns 2 (stocked parts), 4 (ordered off-peak) or 7 (ordered peak) days, independent of the machine's actual condition. This is coherent with the published repair authority but does not match the stated "5 days if condition <20". See findings-and-fixes.md for the exact fix and regressions.

**Bottom line:** Wear/service/breakdown are fully source-wired and bounded; the only gap is a Low spec drift on the condition-banded readiness figure.
