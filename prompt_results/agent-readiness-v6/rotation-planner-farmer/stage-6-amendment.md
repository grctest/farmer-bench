# Stage 6: amendment

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Per-field plan replacement exists in engine | n/a (engine) | `recordCropPlan` supports amend/supersedes | engine can revise | n/a | plan seam | n/a | n/a | crop-plan.ts#recordCropPlan | source-verified |
| Public per-field handler omits amend | `record_crop_plan` | field-work handler sends no amend | no revision exposed | n/a | n/a | n/a | n/a | field-work.ts:1357-1373 | source-verified |
| Whole-farm re-baselining is public | `record_farm_plan amend:true` | forwarded to `recordFarmPlan` | supersedes link created | n/a | farm-plan seam | n/a | n/a | farm-plan.ts:46 | source-verified |
| Actual planting diverges transparently | reads | history vs plan both exposed | n/a | n/a | plan + history seams | n/a | n/a | crop-plan.ts, field-history.ts | source-verified |

## Complete source trace

The engine `recordCropPlan` supports amendment and `supersedes`, and the whole-farm `record_farm_plan amend:true` path re-baselines transparently. The public per-field `record_crop_plan` handler, however, forwards only budget fields, so an agent cannot revise a filed field plan (R-04). Plan vs actual history are both readable, so divergence is transparent once reality intrudes.

## Stage findings

- R-04: `record_crop_plan` does not forward `amend`/`supersedes`.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
