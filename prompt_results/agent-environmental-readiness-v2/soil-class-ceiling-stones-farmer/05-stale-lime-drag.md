# Stage 5 - Stale lime ceiling drag

Goal: old lime stops lifting pH and keeps dragging yield.

Status: **works at settlement, with a perception gap.**

## What works

- Lime staleness is a published rule: `LIME_STALE_SEASONS = 3`, `LIME_STALE_DAYS = 1,095`
  (`src/farmbench/engine/soil-grading.ts:397`-`399`), with a within-horizon window of
  `round(365 * 0.75) = 274` days (`:408`-`410`) and an explicit
  `PAYBACK_BEYOND_HORIZON` disclosure when the three-season rule is requested inside a
  365-day run (`:458`-`464`).
- `limeStaleStatus` (`soil-grading.ts:443`) returns `ceilingDragRetained` when the window has
  passed without a later soil test, and `limeStalenessYieldFactor` returns 0.97
  (`:508`-`510`).
- It reaches settlement: `soilGradingQualityFactor` multiplies the lime factor
  (`soil-grading.ts:557`) and the harvest completion passes the resolved staleness
  (`crop-completion-harvest.ts:707`-`730`).
- `get_soil_report` publishes lime status and staleness with the resolved fields
  (`src/farmbench/tools/registry/observability.ts:1102`+).

## What is broken or missing

- The farm observation publishes only `limeStatus` (`observe-views.ts:3029`-`3031`), not the
  staleness verdict or the 3% drag, even though settlement applies it. An agent watching the
  briefing can miss that its lime is stale until harvest. See SOC-02.
- A re-test clears the stamp (verified by `hasRetest`, `soil-grading.ts:469`-`495`), but the
  observation does not show which test qualifies, so the agent cannot tell whether the last
  test was after the application.

## Fix

Project `limeStaleStatus` (with `reason`, `seasonsSinceApplication`, `ceilingDragRetained` and
an enabling tool such as `soil_test`) into `projectFieldBlocks` beside `limeStatus`.

Positive regression: an agent sees the drag and can re-test or re-apply before harvest.

Negative regression: `get_soil_report` output and the settlement factor are unchanged.
