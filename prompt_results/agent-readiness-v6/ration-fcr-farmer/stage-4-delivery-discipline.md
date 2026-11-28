# Stage 4 — Delivery discipline — ration-and-FCR farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| feed integer kg from a real lot | quantityKg, lotId | manageLivestock | sequential share allocation; hunger/thirst tiers; sorting waste; switch penalty | Night gain/health effects | short lot rejected without double consumption | source-verified |

## Complete trace

Sequential share allocation and hunger/thirst tiers are persisted in `livestock-reserves`, bunk-space discount and ration-switch penalty are applied in `herdDiscipline`, and a failed or repeated feed call cannot consume the same lot twice. The advertised transition behavior is bounded by `transitionDays`. No finding.
