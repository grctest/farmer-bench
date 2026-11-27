# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ticket inputs visible before booking | get_field_status, get_spray_stop_status, get_observation, scout_field | Registered once: observability.ts (1.5, 2495), observe.ts:0, field-work.ts | Read-only handlers; `buildObservation` live in engine-core/engine/grid-tick | None | No mutation | stop status and field read published | n/a | observabilityToolEntries, buildObservation | source-verified |
| Qualified operators discoverable | get_worker_performance, get_action_capacity | labor-performance.ts, scheduler.ts:176 | Read-only | n/a | worker skill/certification seam | `crewHint` in observation | n/a | laborPerformanceToolEntries, schedulerToolEntries | source-verified |
| Stop status is read-only, not a gate | get_spray_stop_status | Single observability entry | `weatherForSprayStop`/`sprayStopBreach` consumed by observability | n/a | n/a | publishes cutoff vs weather | n/a | spray-ticket-terms.ts:226,241 | source-verified |

## Complete source trace

The four orientation tools are registered once and are `*` or M/A/E reads. `get_spray_stop_status` (observability.ts:2495) is a read derived from `weatherForSprayStop` and `sprayStopBreach`, so the cutoff is visible before booking — but it is advisory: no booking path refuses on it. Operator qualification is published by the readiness view and `get_action_capacity` (scheduler.ts:176), so the agent can discover the `sprayer_applicator`/`wps_handler`/`spray_hand` prerequisites documented in the `spray_field` description (field-work.ts:147).

## Stage findings

- T-02: stop status is observable but does not drive an execution-time stop.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
