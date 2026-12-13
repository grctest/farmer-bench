# Stage 7 — Growth, monitoring and the four-cut stand

**Stage question:** Do the stand helpers advance to `flowering` on each cycle, does the stand regrow after each cut, and does field status publish the cut counter, next bloom date and stresses?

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
| Effective GDD and photoperiod | `#effectiveGddForDay`, `#photoperiodFactor` | source-verified | confirmed |
| Stage fractions include flowering | `#STAGE_GDD_FRACTIONS` | source-verified | confirmed |
| Regrowth after cut: stand retained with GDD reset | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (non-final branch: stage `planted`, `gddAccrued: 0`, `flowerCutting.cutsThisYear + 1`) | source-verified | confirmed |
| Final cut removes the stand | same function (final branch) | source-verified | confirmed |
| Cut counter published | `src/farmbench/tools/registry/observability.ts` ~725-740 (`flowerCutting.cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`, `enablingTool`) | source-verified | confirmed |
| Next bloom date recomputed after a cut | `predictedFloweringDay` is not updated in the reset branch | source-verified | **CF-05 (Medium)** |
| Water/nitrogen stress published | `get_field_status` stress fields; `etDeficitFactor` | source-verified | confirmed |
| Per-cut GDD target resets each cut | `gddTarget` unchanged, `gddAccrued` reset to 0 | source-verified | confirmed |

## Trace

Plant → GDD accrual to the flowering stage fraction → cut gate opens in a window → cut → stand reset (same `gddTarget`, zero accrued, cut counter incremented) → next cycle. The counter is persisted and year-rolled by `flowerCutCycleForYear`.

## Gaps

- CF-05: stale `predictedFloweringDay` after the first cut means the agent's "next bloom" read is wrong (Medium). `gddToNextCut` is correct, which mitigates it.
- No runtime probe.
