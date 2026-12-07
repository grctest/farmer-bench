# Stage 06 — Wear, service and breakdown

## Stage question

Do the service clocks, maintenance quote, capped breakdown hazard and out-of-service recovery run, especially given a 21-day replacement lead?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Tools/status |
| Reachable | Pass | source-verified | Due from state |
| Executed | Pass | source-verified | Night service; breakdown |
| Effective | Pass | source-verified | Reset; pause |
| Observable & recoverable | Pass | source-verified | Notices |
| Settled & durable | Pass | source-verified | Persisted |
| Repeatable & economical | Pass | source-verified | Re-arms |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 100 h | `src/farmbench/engine/machinery.ts:252, 257-264` | source-verified | Confirmed |
| 500 km | `machinery.ts:642, 730-738` | source-verified | Confirmed |
| Cost | `machinery.ts#machineMaintenanceCostCents` (`:267-273`) | source-verified | 2% + 12,000 |
| Hazard | `machinery.ts#breakdownHazard` (`:317-327`) | source-verified | Capped .25 |
| Combined cap | `src/farmbench/engine/machinery-system.ts:437-448` | source-verified | 0.6 |
| Readiness | `machinery-system.ts:495-512` | source-verified | 2/5 days |
| Pause | `machinery-system.ts:559-573` | source-verified | Confirmed |
| Recovery | `src/farmbench/tools/registry/machinery.ts:1584-1647` | source-verified | `schedule_maintenance` |
| Night service | `machinery-system.ts:2614-2729` | source-verified | Confirmed |

## Full trace

- Tool: `schedule_maintenance`, `repair_machine`.
- Handler: due check.
- Engine: Night service; breakdown sets out-of-service.
- Scheduler: activation `DUE_SERVICE`; pause.
- Observation: status.
- Ledger / NAV: repair expense.
- Invariants: flags.

## Source-verified specifics and gaps

- A breakdown on the only 300 hp tractor cannot be replaced quickly: a new order takes 21 days, so `repair_machine` is the only practical recovery.
- No runtime probe.
