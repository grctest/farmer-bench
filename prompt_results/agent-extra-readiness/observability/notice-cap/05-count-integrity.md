# Stage 5 — Count integrity

## Question

Does `noticeCount` report the total while the returned list is truncated, without claiming an undercount?

## Intended contract (docs)

`lat.md/tools.md#Observations` says "Notice volume is capped" — the cap applies to the returned view, not to the stored record. `lat.md/state-seams.md#Field and records` describes `notices` as an append-only record seam. The prompt's own guardrail: the reported count is the total, so the audit must not claim `noticeCount` understates drops.

## What works

- `src/farmbench/engine/observe.ts#buildObservation:1231` sets `noticeCount: state.notices.length`; the visible `notices` array is the 100-item slice (lines 1006-1021). The two are deliberately independent.
- `--seed 1` probe (`noticecap.ts` stage5): `noticeCountEqualsStateLength:true`, `noticeCount:822`, `stateLength:822`, `visible:100`, `dropped:722`. The observation delta also publishes `noticeCountDelta` (`observe.ts:1452-1454`) from the same total.
- No evidence of an undercount: the count and the raw `get_notices` array agree with state length at every sampled tick (stage3 trajectory); `assertStateInvariants` passes with 822 notices retained.

## What is broken or missing for an AI agent

- The honest total does not itself warn the agent that actionable notices were dropped. `noticeCount:822` beside `notices.length:100` is a gap the agent must notice and act on; there is no `noticesDropped`, `oldestVisibleNoticeDay`, or `hasUnseenActionableNotice` field.
- `applyObservability(level:'delayed')` filters the visible array by `notice.day < observation.date.runDay` (`src/farmbench/runner/observability.ts:201-203`) **without comparing yearIndex**. At the year rollover the count stays honest but the view becomes empty: `--seed 1` probe (`delayed.ts`) at year 1 day 1 shows `noticeCount` 100, all 100 visible notices from year 0, and `delayed.notices.length:0`. The documented guarantee "earlier records remain complete" is violated exactly at the boundary.

## Fix

1. Add `noticesDropped = noticeCount - notices.length` and `oldestVisibleNoticeDay` to `Observation`, so the honest gap is explicit rather than inferred.
2. In `applyObservability`'s `delayed` branch, compare `(yearIndex, day)` tuples, e.g. `notice.yearIndex < obs.yearIndex || (notice.yearIndex === obs.yearIndex && notice.day < obs.date.runDay)`.
3. Pin the year-boundary case with a regression test at tick 1460 → 1461.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1231`, `#Observation:476-477`, `#observationDelta:1452-1454`; `src/farmbench/runner/observability.ts#applyObservability:198-222`; `src/farmbench/engine/state/record-state.ts#NoticeState:33-41`; probes `noticecap.out.json#stage5`, `delayed.out`, `explore.out`.
