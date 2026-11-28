# Stage 6 — Value effects — maintenance-shop farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| value basis helpers | engine | machinery.ts#fullConditionValueCents:395, #withRecomputedResale:453 | stable basis; condition applied once on repair/resale | cold-exposure and infrastructure paths recompute resale | resale readouts | source-verified |
| event damage | engine | events.ts:519 | writes `condition: 0` only | no resale recompute | NAV keeps old resale bucket | source-verified |
| `get_upkeep` | read tool | finance.ts:660 | debt aggregates gated to `realism_v1` | none | standard ruleset omits debt | source-verified |

## Complete trace

Repair and resale quote helpers share a stable condition basis and `withRecomputedResale` is called in four live paths; repeated low-condition repairs cannot compound NAV there. Two gaps remain: event damage bypasses that recompute (MSH-12) and standard-ruleset upkeep debt is undisclosed (MSH-06).

## Findings raised in this stage

- **MSH-12 (Medium) — event damage keeps pre-damage resale.**
- **MSH-06 (Medium) — upkeep debt hidden under `standard`.**
