# Stage 5 — Breakdown avoidance — maintenance-shop farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `applyMachineWear` / `breakdownHazard` / `rollBreakdown` | engine | machinery.ts:232,266,340 | active-work caller; condition/hours inputs; seeded rolls | ready-tick return after downtime | grounded notices | source-verified |
| `machineGrounded` / cold start | engine | machinery.ts:578; machinery-system.ts cold-exposure pass | grounded gates work orders; exposure recomputes resale at :1739 | no hidden auto-resume | exposure notices | source-verified |

## Complete trace

Wear is applied by active work callers; hazard uses condition and hours, rolls are seeded, and grounded machines block work until a ready tick. There is no hidden auto-resume. `applyMachineOdometer`/`applyMachineLayUp` are real functions in `machinery-system.ts` with live callers, so the stale 'dead helper' claim is resolved. No open finding.
