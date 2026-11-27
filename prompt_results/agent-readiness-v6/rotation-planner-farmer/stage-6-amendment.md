# Stage 6: amendment

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Per-field revision | record_crop_plan | Handler forwards only plan fields; no amend/supersedes | `recordCropPlan` supports amend but never receives it | n/a | plan seam | result lacks revision | n/a | field-work.ts:1261, crop-plan.ts:40 | source-verified |
| Whole-farm rebase | record_farm_plan amend:true | farmPlanToolEntries | `recordFarmPlan` validates prior plan | n/a | variance rebaselined | variance readout | n/a | farm-plan.ts:94,172 | source-verified |
| Actual vs plan divergence | get_field_budget, get_field_status | Plans are assumption-only | `latestCropPlan` vs settled stand | Completion | stand/history truth | n/a | no settlement from plan | crop-plan.ts:303 | source-verified |

## Complete source trace

`record_farm_plan amend:true` re-baselines whole-farm variance and satisfies the plan invariant (`lat.md/agent-readiness.md:79`). The per-field `record_crop_plan` handler does not forward `amend`/`supersedes`, so a mid-season crop-plan change cannot replace a prior field plan (R-04). Divergence between actual planting and the filed plan is transparent because budgets are assumption-only and settlement reads the stand, not the plan.

## Stage findings

- R-04: per-field amendment is not exposed.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
