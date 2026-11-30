# Stage 5 — Lean grading (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

A no-line grading path exists: the cut completion grades and mints a positive-quantity bunch lot without requiring a built postharvest line.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| grade ladder / discounts | `engine/flower-quality.ts#flowerHarvestGrade` (`:53`), `engine/grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | supported |
| no-line path | `engine/crop-completion.ts#applyFlowerHarvestCompletion` grades via `storageQuality.flowerQuality`, no `buildPostharvestLine` prerequisite | source-verified | supported |
| skipped-input downgrade | quality overlay (`cumulativeQuality`, `dailyQualityProduct`) feeds grade; heat branch absent (AUD-02) | source-verified | partial |
| positive graded lot | `FL-${order.id}` lot, `unit:'bunch'`, grade from ladder (`crop-completion.ts:1305-1324`) | source-verified | supported |
| grading line optional | `engine/postharvest.ts#processHarvestLot`, `buildPostharvestLine` (optional enhancement) | source-verified | supported |

**Trace:** completion → `flowerHarvestGrade` → `GRADE_DISCOUNTS` value factor → `harvestToInventory` positive lot → observation → NAV inventory bucket. No caller-controlled grade/price alias is honored; value derives from persisted quality. No cull-grade sale blocker at this stage (see stage 7).

**Verdict: supported, with AUD-02 carried from stage 3.** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.
