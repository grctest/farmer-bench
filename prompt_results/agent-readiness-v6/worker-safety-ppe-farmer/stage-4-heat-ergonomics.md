# Stage 4 — Heat and ergonomics — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `set_worker_schedule` / task assignment | shift bounds, task | labor registry | persists schedule and repetitive-hour exposure | Night heat/strain rolls | blocked capabilities disclosed | source-verified |
| `rest_until_fit` | worker id | labor registry | clears fatigue and restores capability | next Night tick | recovery observable | source-verified |

## Complete trace

Heat injury factor uses live weather (`safety-system.ts#heatInjuryFactor`), ergonomic rate uses hours/fatigue (`#ergonomicInjuryRate`), and owner exposure is applied only on the owner tick (`advanceOwnerWellbeingTick`, wrapped by `advanceOwnerWellbeing`). Rotation and rest change the persisted exposure state that Night rolls consume. No blocker.
