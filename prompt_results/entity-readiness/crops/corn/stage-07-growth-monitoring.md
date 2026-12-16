# Stage 7 - Growth and monitoring

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | field-status read tools |
| Reachable | pass | any planted corn stand |
| Executed | pass | agronomy tick advances thermal time |
| Effective | pass | stage gates uptake, pest susceptibility, heat and kill checks |
| Observable | pass | population, stage, GDD, stress and next tool |
| Settled | pass | quality product persists into harvest |
| Repeatable | pass | replant/new stand path |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Stand opens with valuation terms | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified |
| Live per-day stand authority | `src/farmbench/engine/phenology.ts#advanceCropStandTick` | source-verified |
| Stage from stand GDD | `src/farmbench/engine/phenology.ts#stageForStandGdd` | source-verified |
| Daily quality is a product | `src/farmbench/engine/phenology.ts#dailyQualityProduct` | source-verified |
| Harvest explain block | `src/farmbench/engine/observe-views.ts#harvestExplainView` | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
