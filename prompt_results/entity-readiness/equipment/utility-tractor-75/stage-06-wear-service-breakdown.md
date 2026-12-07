# Stage 06 — Wear, service and breakdown

## Stage question

Do the 100 engine-hour / 500 km service clocks, the 2%-of-value + 12,000¢ service quote, the breakdown hazard with its 0.6 combined cap, and the out-of-service pause / recovery all run for this tractor?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `schedule_maintenance` and `repair_machine` registered; status reports clocks |
| Reachable | Pass | source-verified | Service is due from state, not caller labels |
| Executed | Pass | source-verified | Night `runScheduledMaintenance` charges and resets; breakdown roll sets `outOfService` |
| Effective | Pass | source-verified | Condition resets to 100 on service; breakdown pauses bound orders |
| Observable & recoverable | Pass | source-verified | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MACHINE_GROUNDED`; `schedule_maintenance` / `repair_machine` |
| Settled & durable | Pass | source-verified | `lastServiceEngineHours`, `odometerKm`, `readyTick` persisted |
| Repeatable & economical | Pass | source-verified | Clock re-arms; no partial posting on insufficient cash |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 100-hour interval | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (`:252`), `#machineHoursUntilService` (`:257-264`) | source-verified | Confirmed |
| 500 km interval | `machinery.ts#MACHINE_SERVICE_DISTANCE_KM` (`:642`), `#machineServiceOverdue` (`:730-738`) | source-verified | Odometer-based |
| Maintenance cost | `machinery.ts#machineMaintenanceCostCents` (`:267-273`) | source-verified | 2% of value + 12,000¢ |
| Breakdown hazard | `machinery.ts#breakdownHazard` (`:317-327`) | source-verified | `min(.25, .01 + .15 × ((100−c)/100) × min(1, h/10))` |
| Combined cap 0.6 | `src/farmbench/engine/machinery-system.ts:437-448` | source-verified | Neglect + cold uplift capped at 0.6 |
| Readiness 2 / 5 days | `machinery-system.ts:495-512` | source-verified | 5 days when condition < 20 |
| Bound order pauses | `machinery-system.ts:559-573` | source-verified | `machine breakdown` pause |
| Recovery tool | `src/farmbench/tools/registry/machinery.ts#schedule_maintenance` (`:1584-1647`) | source-verified | Phase `E`; refuses when not due |
| Night service | `machinery-system.ts#runScheduledMaintenance` (`:2614-2729`) | source-verified | Charges, resets condition to 100, clears odometer |
| Insufficient cash defers | `machinery-system.ts:2657-2680` | source-verified | `MAINTENANCE_DEFERRED`; no partial post |

## Full trace

- Public tool: `schedule_maintenance`, `repair_machine`, `get_machinery_status`.
- Schema / registration: `schedule_maintenance` is evening-only (`phase: 'E'`); status is `*`.
- Handler: validates machine, refuses if already scheduled or not due; sets `maintenanceScheduled`.
- Engine mutation: Night service posts `repairs`/`cash`, resets `condition`, `lastServiceEngineHours`, `odometerKm`, clears `outOfService`.
- Scheduler / Night: breakdown roll in `createMachinerySystem`; service in the Night branch.
- Observation: `hoursUntilService`, `dueInKm`, `outOfService`, `readyTick`, `partsStatus`.
- Ledger / NAV: one repair expense line; condition reset recomputes resale.
- Invariants: `readyTick` and maintenance flags are persisted.

## Source-verified specifics and gaps

- `schedule_maintenance` is only available in the evening phase; if service is due in the morning the agent must advance to evening. Material friction is low because the Night pass services an overdue machine automatically anyway.
- An overdue machine is also refused at work-order activation (`DUE_SERVICE`, `scheduler/machine-capability.ts:246-256`).
- No runtime probe was performed; the breakdown roll is RNG-driven and was not executed.
