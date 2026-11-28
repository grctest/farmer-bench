# Stage 1 — Orientation — preventive herd-health farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_herd_health_status` | phase `*`, read-only | herdHealthToolEntries | reads task schedules, results, programme coverage, fridge state | none | due/overdue work and enabling tools | source-verified |
| `get_herd_status` | phase `*`, read-only | livestock registries | reads disease/quarantine and care ages | none | herd state observable | source-verified |
| `get_observation` | phase `*`, read-only | observeToolEntries | `buildObservation` projects due tasks and alerts | none | named deadlines and enabling tools | source-verified |

## Complete trace

Schedules, due/overdue work, results, coverage, care ages, fridge state and disease/quarantine are all read through single registrations; `buildObservation` names the next enabling tool. The synthetic fridge state (PHH-8) is disclosed but not materialized.

## Findings raised in this stage

- **PHH-8 (Low) — fridge view is synthetic until an outage.**
