# Stage 6 - Wear, service and breakdown

## Stage question

Does `machineHoursUntilService` trigger at 100 engine-hours or 500 km; does `machineMaintenanceCostCents` charge 2% of value plus 12,000 c; is `breakdownHazard` the published formula capped at 0.6 under neglect/cold; and does a breakdown set `outOfService` with readiness in 2 days (5 if condition < 20), pause bound orders and offer `schedule_maintenance`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 100-hour service interval | `src/farmbench/engine/machinery.ts:252` (`MACHINE_SERVICE_INTERVAL_HOURS`) | source-verified | Confirmed |
| 500 km interval | `machinery.ts:642` (`MACHINE_SERVICE_DISTANCE_KM`), `#machineServiceOverdue` | source-verified | Confirmed |
| Maintenance = 2% + 12,000 c | `machinery.ts:267-273` (`machineMaintenanceCostCents`) | source-verified | Confirmed |
| Breakdown formula and 0.25 standalone cap | `machinery.ts:317-327` (`breakdownHazard`) | source-verified | Confirmed |
| Combined cap 0.6 in regime | `src/farmbench/engine/machinery-system.ts:443-448` | source-verified | Confirmed |
| Breakdown sets outOfService, 2/5-day readiness | `machinery-system.ts:490-507` | source-verified | Confirmed |
| Scheduled service at Night | `machinery-system.ts:2614-2700` (`runScheduledMaintenance`) | source-verified | Confirmed |
| Service-due notice names the tool | `machinery-system.ts:2633-2652` (`SERVICE_DUE`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `schedule_maintenance`.
2. **Schema** - `machineId`.
3. **Handler** - marks `maintenanceScheduled`.
4. **Engine mutation** - wear, engine hours, odometer, breakdown roll, `outOfService`/`readyTick`.
5. **Scheduler/Night** - `runScheduledMaintenance`; `completeReadyRepairs`.
6. **Observation** - status exposes condition, hours, out-of-service, ready tick.
7. **Ledger/NAV** - maintenance debit once; deferred notice if cash is short.
8. **Invariants** - condition 0-100.

## Source-verified specifics and gaps

- The service clock is real for both hours and distance; the odometer runs in the unconditional Night pass in every ruleset.
- A breakdown during the irrigation season pauses the bound order and the repair path is the documented recovery.
- No gap found.
