# 5. Count reconciliation — notices and work orders vs `changes` sets

**Verdict: PARTIAL (source-verified).**

## Contract / docs

`lat.md/tools.md#Observations` — "Notice volume is capped" and terminal work orders are filtered; `lat.md/runner-internals.md#Observation and result caching` — the cache key covers the full transcript entries, not just their length.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts:2551` sets `noticeCount: state.notices.length` (full), while `notices` comes from the bounded slice; `noticesDropped` is computed at `src/farmbench/engine/observe-views.ts:3043` with `MAX_OBSERVED_NOTICES = 100` (observe-views.ts:17).
- **source-verified** — `src/farmbench/engine/observe-alerts.ts#optionalChanges` diffs only the capped arrays into `changes.notices`; `ObservationDelta` (observe.ts:2251-2276) has `noticeCountDelta`/`workOrderCountDelta` but no `noticeCount`, `noticesDropped`, or `noticesDroppedDelta`.
- **runtime-probed** — the seed-1 cash mutation left `noticeCount` and `workOrderCount` unchanged, and the emitted delta had no count fields — correct for that probe.

## What works

When counts are unchanged the delta emits no spurious count fields; `workOrderCountDelta` is a plain difference of the projected counts.

## What is broken / missing

`noticeCountDelta` derives from the full count while `changes.notices` derives from the last-100 slice (finding OD-03). A real notice outside the cap can change `noticeCountDelta` with no `changes.notices` entry; adds can be offset by drops. `noticesDropped` is disclosed only on the full view.

## Fix

Carry `noticeCount` and `noticesDropped` into `ObservationDelta` and emit a `noticesDroppedDelta`, so every count change is attributable to either a visible `changes.notices` entry or a disclosed drop.
