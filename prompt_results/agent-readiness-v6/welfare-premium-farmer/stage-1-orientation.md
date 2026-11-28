# Stage 1 — Orientation — welfare-premium farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_welfare_report`, `get_herd_status`, `manage_livestock action=inspect` | phase `*`/`M/A/E`, read actions | animal-care + livestock registries | reads `welfareBand`, `farmWelfare`, `farmMeetsWelfareStandard`, care ages, neglect, housing | none | buyer-standard flag and premium derived from same persisted signals | source-verified |

## Complete trace

Farm and herd scores, bands, premium multipliers, care ages, neglect, housing and transport readiness are read from the same persisted signals that gate settlement. No orientation defect.
