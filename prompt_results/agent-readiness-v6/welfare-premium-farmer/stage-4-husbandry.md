# Stage 4 — Husbandry — welfare-premium farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock` breed/assist_birth/parturition, `husbandry_task task=shear` | M/A/E, herd/animal | manageLivestock + animal-care registries | state-derived operator skill; `dystociaAtCalving` at Night; `dystociaRisk` immediate; `applyRoutineProcedure` once | Night birth and wool-clip pass | paid complications and shear relief observable | source-verified |

## Complete trace

Immediate and Night paths use the same state-derived skill and do not double-credit or double-charge; `shearingYield`/`shearReliefActive` and the annual wool-clip guard are live. No finding.
