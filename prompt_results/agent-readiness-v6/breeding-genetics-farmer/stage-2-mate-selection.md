# Stage 2 — Mate selection — breeding and genetics farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=genetics\|mating_plan` | action, herd, optional candidates | manageLivestockDepth | state-derived candidate list; selection index and inbreeding coefficient computed from ledger | none | read-only recommendation; no mutation | source-verified |

## Complete trace

`selectMatings`, `selectionIndex`, `inbreedingCoefficient` and `pedigreeInbreedingPct` derive candidates from persisted herd/pedigree state, enforce the inbreeding ceiling and species/age/condition gates, and return recommendations without mutating breeding state. Caller candidates are hypothetical-only. No blocker.
