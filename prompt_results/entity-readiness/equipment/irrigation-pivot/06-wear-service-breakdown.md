# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `repair_machine`, `get_machinery_status` registered once; helpers exported |
| Reachable | PASS | status/hours published; service queue phase E; repair phases M/A/E |
| Executed | PASS | Night machinery pass applies wear/breakdown; `runScheduledMaintenance` posts service |
| Effective | PASS | condition, hours, outOfService, readyTick and bound order pause change |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MACHINE_GROUNDED`, paused `machine breakdown` alert names `repair_machine` + `activate_work_order` |
| Settled and durable | PASS | condition→resale recompute; repair ledger once-key; invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 100 h/500 km service/breakdown cycle executed |

## Complete trace

- **Public tool/action and schema.** `schedule_maintenance {machineId}` (phase E, order 47), `repair_machine {machineId, conditionGain?, express?, vendor?, workerId?}` (repair entries order 46/46.5), `get_machinery_status` (order 43).
- **Registration/availability.** Each name once. `repairToolEntries`/`machineryToolEntries` assembled into `TOOL_REGISTRY`; no duplicate shadowing.
- **Handler/engine mutation.** `applyMachineWear` (`min(5, hours×wearFactor×0.1×weatherMultiplier×overload)`), `breakdownHazard = min(0.25, 0.01+0.15×((100-condition)/100)×min(1,hours/10))`, `machineBreakdownProbability` adds neglect/cold uplift capped at 0.6. Night caller sets `wearFactor = (freezing ? 4 : 0.5)×(1+fuelQualityUplift)` and rolls `rollBreakdown` on the machinery stream. A breakdown returns `outOfService:true`, `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)`, `repairTimeDays`, `partsStatus`, `workshopJobId`. Bound active/reserved orders pause with reason `machine breakdown` (or grounding/fire/dry/frozen).
- **Scheduler/Night caller.** `machinery-system.ts#createMachinerySystem` (~423–602) performs wear/breakdown/pause; `runScheduledMaintenance` (~2680+) runs at Night for `maintenanceScheduled` or 100 h/500 km overdue, charging `machineMaintenanceCostCents = max(condition-gain repair quote, NAV uplift)` and restoring condition/odometer clock. `applyMachineOdometer` runs every phase; service clock also uses `MACHINE_SERVICE_DISTANCE_KM=500`.
- **Persisted state/invariants.** `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `repairResumeWorkOrderIds`; work-order `paused_operator` reasons. Invariants bound conditions/hours/resume lists and work-order status coupling.
- **Observation/alert.** `get_machinery_status` publishes `condition`, `engineHours`, `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`, `outOfService`, `readyTick`, `partsStatus`, `maintenanceScheduled`, `grounded`. Notices `SERVICE_DUE`, `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`; observation surfaces a `paused_operator` order with `machine breakdown` naming both `repair_machine` and `activate_work_order`.
- **Ledger/NAV settlement.** Scheduled service posts `repairs`/`cash` at the published quote; repair posts are once-keyed (`repairLedgerOnceKey`); condition writes recompute resale via `withRecomputedResale`, so service cannot mint NAV.

## Entity-specific checks

- 100 engine-hour cadence verified (`MACHINE_SERVICE_INTERVAL_HOURS=100`, `machineHoursUntilService`); 500 km distance cadence verified (`MACHINE_SERVICE_DISTANCE_KM=500`, resumed by unconditional Night `applyMachineOdometer` — prior F-EQ-02 resolved).
- `machineMaintenanceCostCents` charges the condition-gain dealer quote floored at NAV uplift (`machinery.ts` ~253–261); the Night service posts exactly that quote.
- Breakdown cap 0.6 under neglect/cold (`machineBreakdownProbability`), cold start risk 0.25 (`COLD_START_UPSET_PCT`), annual cold-exposure nights capped at 6 (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`).
- A breakdown during a dry spell sets `outOfService` with a readiness tick derived from `machineRepairQuote(...).days` (condition-gain 20, then ±parts/express/vendor, floored at 1) and pauses bound work orders; `schedule_maintenance`/`repair_machine` are actionable recoveries. Source note: the prompt's "5 days if condition <20" has no current authority in `machinery.ts`/`machinery-system.ts`; current readiness follows `repairDowntimeDays` only. This is documented drift, not a separate finding.

## Findings

- None stage-specific. Pack-wide PV-03 concerns the separate lay-up fee/cold-exposure delivery gate.

Back to the [pack index](README.md).
