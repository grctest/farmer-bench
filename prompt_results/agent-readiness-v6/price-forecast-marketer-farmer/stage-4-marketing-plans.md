# Stage 4 — Marketing plans — price-forecast marketer farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `record_marketing_plan` | crop/acre/share fields, revision id | infoEconomyToolEntries | `createMarketingPlanRecord` (`marketing-plan.ts:165`) persists a revision with validated crop/acre/share | none | plan readout via get_marketing_plan | source-verified |
| `set_marketing_plan` (alias) | same fields | info-value.ts registration; distinct name, same handler family | resolves to plan record/evaluation helpers | none | duplicate alias names rejected at registry | source-verified |
| `get_marketing_plan` | read-only | infoEconomyToolEntries | `evaluateMarketingPlan` (:224) grades acreage match and sale/contract shares | no settlement consumer | coherence grade reported but never gates a sale | source-verified |

## Complete trace

Both plan-writing names are registered separately (no shadow entry) and share the record/evaluation helpers; revisions and crop/acre/share validation are live. Evaluation produces a coherence grade, but the current grade does not measure realized price or outcome variance and no sale reads it. PFM-02 is raised here as the shared advisory-only gap.

## Findings raised in this stage

- **PFM-02 (Medium) — plan coherence has no settlement consumer.**
