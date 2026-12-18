# Stage 3 - Wet-ground compaction uplift

## What works (source-verified)

- `src/farmbench/engine/soil-grading.ts#compactionUplift` (lines 97-123)
  prices wet passes: WFPS above 0.85 adds a 0.02 wet base plus weight and tyre
  pressure terms, capped at 0.25, halved in a controlled-traffic lane.
- `src/farmbench/engine/crop-operations.ts#compactionAfterPass` (448-466) adds
  a flat 0.15 when WFPS > 0.85 and returns the physics uplift. It is called by
  the whole-field till path (`crop-operations.ts`, line 1837) and the
  whole-field plant path (`crop-completion.ts`, line 1202), and the result is
  persisted to `field.compaction` (crop-operations 1979/2024; crop-completion
  1253).
- `src/farmbench/engine/soil-grading.ts#compactionYieldFactor` (213-218) maps
  compaction 0..1 to a floor of 0.75 (up to -25%), and the whole-field harvest
  folds it through `soilGradingQualityFactor`
  (`src/farmbench/engine/crop-completion-harvest.ts`, lines 918-952 and 1369).
- Deep compaction is a signed NAV sub-bucket
  (`src/farmbench/engine/scoring.ts`, 605-621) and an alert with an enabling
  tool (`src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`,
  2790-2810).

## Gaps for an agent

- **Wet passes barely compact on the default path (High; H3).** The zoned
  plant commit (`src/farmbench/engine/crop-zone-commit.ts`, plant case
  780-1004) and the zoned till commit
  (`src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect`,
  90-211) never call `compactionAfterPass`; the `till` zone branch (114-156)
  only writes residue, weeds, P stratification and lime incorporation. The
  whole-field plant path that does compact is skipped for zoned fields
  (`src/farmbench/engine/scheduler/index.ts`, 2674-2706). The one survivor is
  an **unzoned** till order on a zoned field: it is not a D/E op, so
  `applyFieldOperationCompletion` still runs at 2588-2594 and compacts
  `field.soil` through `crop-operations.ts` 1837. On zoned fields, planting -
  the pass that matters most for the persona - never compacts, and neither
  does zone-scoped tillage. Otherwise compaction can only fall
  (`src/farmbench/engine/agronomy.ts`, 1579-1586).
- **Compaction never prices at zoned harvest (Critical; C1).**
  `settleZonedHarvest` (`src/farmbench/engine/crop-zone-commit.ts`, 307-685)
  has no `soilGradingQualityFactor` term in its `valueFactor` (561-567), so
  even compaction from another path (an unzoned till, a prior year) does not
  lower a zoned lot.
- **Relief is slow and undisclosed (Low; L2).** The nightly relief is
  `compaction * 0.999` when WFPS is below the denitrification onset
  (`agronomy.ts`, 1582-1586): about 30% over 365 dry nights, less in a wet
  year. The field readout does not state this, so an agent cannot know a wet
  pass is a season-long cost.
- **Deep-compaction carryover is advisory-only (Low; L2).**
  `deepCompactionCarryover` (`soil-grading.ts`, 150-207) is documented as
  feeding `soilGradingQualityFactor`, but its only caller is the alert
  projection (`observe-alerts.ts`, 2798 and 3018). No state write persists the
  0.9/year carry at the year boundary.
- The pre-flight work-order result still does not warn "this pass will
  compact"; the field read shows current compaction and WFPS only (Low,
  unchanged).

## Verdict

**Not functional on zoned fields.** The physics and the yield curve exist
and settle on the whole-field path, but a zoned farm neither accrues
compaction from planting or zone-scoped tillage nor prices it at harvest.
