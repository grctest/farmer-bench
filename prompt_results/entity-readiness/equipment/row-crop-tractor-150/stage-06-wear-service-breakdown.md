# Stage 06 — Wear, service and breakdown

## Stage question

Do the 100 h / 500 km service clocks, the 2%-of-value + 12,000¢ quote, the capped breakdown hazard and the out-of-service pause/recovery run for this tractor?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `schedule_maintenance`, `repair_machine`, status |
| Reachable | Pass | source-verified | Due from state |
| Executed | Pass | source-verified | Night service; breakdown roll |
| Effective | Pass | source-verified | Condition reset; order paused |
| Observable & recoverable | Pass | source-verified | `SERVICE_DUE`, `MAINTENANCE_DEFERRED` |
| Settled & durable | Pass | source-verified | Clocks persisted |
| Repeatable & economical | Pass | source-verified | Re-arms |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 100 h interval | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (`:252`), `#machineHoursUntilService` (`:257-264`) | source-verified | Confirmed |
| 500 km | `machinery.ts:642,730-738` | source-verified | Confirmed |
| Cost | `machinery.ts#machineMaintenanceCostCents` (`:267-273`) | source-verified | 2% + 12,000¢ |
| Hazard | `machinery.ts#breakdownHazard` (`:317-327`) | source-verified | `min(.25, ...)` |
| Combined cap | `src/farmbench/engine/machinery-system.ts:437-448` | source-verified | 0.6 |
| Readiness | `machinery-system.ts:495-512` | source-verified | 2 / 5 days |
| Pause | `machinery-system.ts:559-573` | source-verified | Confirmed |
| Recovery | `src/farmbench/tools/registry/machinery.ts:1584-1647` | source-verified | `schedule_maintenance` |
| Night service | `machinery-system.ts#runScheduledMaintenance` (`:2614-2729`) | source-verified | Confirmed |

## Full trace

- Tool: `schedule_maintenance`, `repair_machine`.
- Handler: due check; sets flag.
- Engine: Night post and reset; breakdown sets `outOfService`/`readyTick`.
- Scheduler: activation `DUE_SERVICE`; pause on breakdown.
- Observation: status; notices.
- Ledger / NAV: repairs expense.
- Invariants: flags/readyTick persisted.

## Source-verified specifics and gaps

- The starting 150 hp unit has 5,800 engine hours and condition 55, so it opens already worn and near the grounding band; a breakdown can drop it below 40 quickly.
- `schedule_maintenance` is evening-only.
- No runtime probe.
