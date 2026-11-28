# Stage 08 — Observation and alerts (generator)

**Intent.** Condition, due day, overdue days, failed state, fuel and next tool disclosed.

| Gate | Current source | Result |
|---|---|---|
| Status tools | `get_infrastructure_status` (asset fields/overdue/enabling tool) + `get_power_status` (grid/fuel/load) | Pass |
| Enabling logic | failed -> repair; overdue -> inspect; low reserve -> `refuel_generator`; outage -> `get_power_status` | Pass |
| Notice map | maps `INFRASTRUCTURE_FAILED`, `GENERATOR_LOW_RESERVE`, `POWER_UNAVAILABLE`, `STORM_GRID_OUTAGE`; not `INFRASTRUCTURE_INSPECTION_DUE` nor `_GENERATOR` | F-04 |
| Observation view | `projectInfrastructureView.power` has grid/fuel/load; no asset condition row | F-04 |

**Evidence matrix:** status disclosure [source-verified Pass]; enabling logic [source-verified Pass]; due/kind notice unmapped [source-verified F-04]; observation omits asset [source-verified F-04].

**Findings:** F-04 (Medium). **Regression:** + due notice offers inspection, failed notice offers repair, low reserve offers refuel, observation includes generator; - healthy generator no enabling tool.
