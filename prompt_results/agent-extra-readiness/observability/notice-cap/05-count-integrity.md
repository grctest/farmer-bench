# 05 — Count integrity

## Scope

Confirm `noticeCount` reports the total while the returned list is truncated, without claiming an undercount.

## What works (observation level)

- `noticeCount: allNotices.length` is published in the observation (`src/farmbench/engine/observe-views.ts:8818`), where `allNotices` is the merged `state.notices` + synthetic cold-exposure list. It is the total, not the shown count.
- `noticesDropped` is `allNotices.length - notices.length` (`src/farmbench/engine/observe-views.ts:7797`) and is omitted when zero (observed as absent at day 1 and days 2–22).
- `actionableNotices: actionableNotices.length` (`src/farmbench/engine/observe-views.ts:8820`) publishes how many of the merged total carry an enabling tool, and is also omitted at zero.
- The invariant `noticeCount === notices.length + noticesDropped` holds in every observation probe: 130 = 100 + 30; 103 = 100 + 3; 120 = 100 + 20.
- `src/farmbench/runner/observability.ts:336` sets `noticesShown` when a non-full observability level filters records, with a note explaining the difference; `lat.md/tools.md#Observations` describes the cap as actionable-first and reconciled.

## What is broken (prompt level)

- `src/farmbench/providers/prompt.ts:725-729` re-trims `value.notices` to the last 25 entries under context pressure **without recomputing** `noticesDropped`, `actionableNotices` or setting `noticesShown`.
- `injected-state-probe`: prompt body carried `noticeCount: 130`, `noticesDropped: 30`, `actionableNotices: 130`, `notices.length: 25`, `noticesShown: undefined`. Truthful gap is 105 (130 − 25), so the disclosed drop count understates the actual missing set by 75. This is the exact defect the prompt anticipated.
- Even at `observability: 'reduced'`, `noticesShown: 78` is computed before the 25-trim and is stale in the rendered prompt.
- The prompt's `window.trimmedSections` does mention `notices`, so the caller knows a trim happened, but no count accompanies that signal.

## Fix direction

In the `notices` trim step (`prompt.ts:725-729`), recompute `noticesDropped = (value.noticeCount ?? value.notices.length) - kept.length` and `noticesShown = kept.length`, and prefer keeping actionable notices (or at least attaching the dropped enabling tools) rather than the lexical tail.
