# Stage 1 — Orientation — maintenance-shop farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_machinery_status` | phase `*`, read-only | machineryToolEntries → TOOL_REGISTRY | reads persisted machines | none | condition, hours, service countdown observable | source-verified |
| `manage_shop action=due\|status` | `action` plus id | shopToolEntries | reads `maintenanceDue` (`shop.ts:204`) and `onHandParts` (:182) | no write for reads | parts ETAs, bay hours, open jobs, grounded state | source-verified |
| `get_observation` | phase `*`, read-only | observeToolEntries | `buildObservation` + shop alerts | none | deadlines name enabling tools | source-verified |

## Complete trace

Condition, engine hours, service countdown, parts ETAs/on-hand stock, bay hours and grounded state are all state-derived reads behind single registrations. `maintenanceDue` now exposes `hoursUntilService`/`dueInHours`, so the agent can plan service before a window. No blocker at this stage.
