# Stage 6 - Wear, service and breakdown

## Stage question

Does service trigger at 100 engine-hours or 500 km, does maintenance cost 2% of value + 12,000 c, is `breakdownHazard` the published formula capped at 0.6 under neglect or cold, and does a harvest breakdown set `outOfService` with a 2-day (5 if condition < 20) readiness and pause bound orders with `schedule_maintenance` as recovery?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `schedule_maintenance` and `repair_machine` registered once. |
| Reachable | Pass | source-verified | Any machine can be scheduled when service is due. |
| Executed | Pass | source-verified | Night rolls breakdown; `runScheduledMaintenance` runs at Night. |
| Effective | Pass | source-verified | Breakdown pauses orders and reduces resale; service resets clocks. |
| Observable & recoverable | Pass | source-verified | `hoursUntilService`, `dueInKm`, `outOfService`, `readyTick`, `partsStatus` published. |
| Settled & durable | Pass | source-verified | `outOfService`, `readyTick`, `workshopJobId` persist. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic roll by machine/phase/day. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 100 h / 500 km service | `src/farmbench/engine/machinery.ts:252` (`MACHINE_SERVICE_INTERVAL_HOURS`), `:642` (`MACHINE_SERVICE_DISTANCE_KM`), `:257` (`machineHoursUntilService`), `:730` (`machineServiceOverdue`) | source-verified | Confirmed |
| 2% + 12,000 c | `machinery.ts:253-254`, `:267-273` (`machineMaintenanceCostCents`) | source-verified | Confirmed |
| Hazard formula min .25 | `machinery.ts:317-327` (`breakdownHazard`) | source-verified | Confirmed |
| Combined cap .6 under neglect/cold | `machinery-system.ts:437-448` | source-verified | Wired |
| Readiness 2 days / 5 if < 20 | `machinery-system.ts:503-506` | source-verified | Wired |
| Order paused on breakdown | `machinery-system.ts:559-573` | source-verified | Wired |
| Night scheduled service | `machinery-system.ts:2614` (`runScheduledMaintenance`), called `:675-677` | source-verified | Wired |

## Full trace

- Public tool: `schedule_maintenance` (`registry/machinery.ts:1584`), `repair_machine`.
- Handler: `schedule_maintenance` refuses `SERVICE_NOT_DUE` unless the hour or km clock is due (`:1614-1634`), then stamps `maintenanceScheduled`.
- Engine mutation: Night pass rolls `breakdownHazard * ppeHazardFactor` plus neglect/cold, capped at 0.6, and writes `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`.
- Scheduler/Night: `runScheduledMaintenance` debits the service and resets the clocks; the order pause happens in the same pass.
- Observation: `MACHINE_GROUNDED` notice; status fields.
- Ledger/NAV: service debit; wear reduces resale.
- Invariants: `outOfService` boolean, `readyTick` non-negative.

## Source-verified specifics

- The standalone `breakdownHazard` cap is 0.25; the engine's combined cap is 0.6 (`machinery-system.ts:447`) - two distinct layers, as documented at `machinery.ts:308-316`.
- A header rolls its own `headerBreakageHazard` on cutting hours (`machinery-system.ts:438-440`).

## Gaps

- None material.
