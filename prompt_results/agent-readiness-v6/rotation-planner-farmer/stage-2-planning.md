# Stage 2: planning

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `record_crop_plan` records caller-assumption budgets | `record_crop_plan` (M/A/E) | registered in field-work registry | `recordCropPlan` persists plan | n/a | plan seam | n/a | assumption-only budget | crop-plan.ts#recordCropPlan | source-verified |
| `get_field_budget` reads the latest plan | `get_field_budget` | published read | n/a | n/a | plan seam | n/a | n/a | crop-plan.ts#latestCropPlan | source-verified |
| Whole-farm plan is a separate surface | `record_farm_plan` | amend:true forwarded | `recordFarmPlan` persists | n/a | farm-plan seam | n/a | assumption-only | farm-plan.ts#recordFarmPlan | source-verified |
| Per-field amendment is not forwarded | `record_crop_plan` | handler sends no amend/supersedes | n/a | n/a | n/a | n/a | n/a | field-work.ts:1357-1373 | source-verified |

## Complete source trace

`record_crop_plan` persists a caller-authored field plan and budget; `get_field_budget` reads the latest plan. Numeric fields are validated as numbers (default 0) and budgets remain explicitly assumption-only. The whole-farm `record_farm_plan` path forwards `amend:true` and re-baselines with a `supersedes` link, but the per-field handler does not forward `amend`/`supersedes` (R-04), so an agent cannot revise a filed field plan through the public crop-plan tool.

## Stage findings

- R-04: per-field amendment not forwarded.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
