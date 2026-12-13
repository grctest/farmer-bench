# Stage 7 — Growth and monitoring

**Stage question:** Do the stand helpers advance to bloom, regrow after each cut, and publish population, stage, bloom projection, pollination status and stresses?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Stand creation | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified | confirmed |
| GDD/stage advance | `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceStandDayWithClimate` | source-verified | confirmed |
| Photoperiod and solar modifiers | `#photoperiodFactor`, `#solarGddModifier` | source-verified | confirmed |
| Regrowth after cut | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (reset branch) | source-verified | confirmed |
| Cut counter published | `src/farmbench/tools/registry/observability.ts` (`flowerCutting.cutsThisYear`, `gddToNextCut`) | source-verified | confirmed |
| Bloom projection published | `predictedFloweringDay`, `floweringProjection` (advisory) | source-verified | confirmed |
| Projection updated after a cut | not recomputed in the reset branch | source-verified | **OS-06 (Medium)** |
| Pollination status published | `get_crop_guide` pollination fields; hive counts in observation | source-verified | confirmed |
| Water/N stress published | `get_field_status` stress fields | source-verified | confirmed |

## Trace

Plant → GDD → flowering → cut → stand reset (GDD 0, cut counter +1) → regrow → repeat until the plan's cuts are exhausted.
