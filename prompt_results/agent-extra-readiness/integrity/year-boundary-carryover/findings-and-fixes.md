# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 0, Low 3.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**. No boundary-time reset was found in the live TTL, bump-cap, machine-hold or lifecycle paths.

## Y-01 (Low) Legacy paused orders without `pausedYearIndex` restart their TTL at the year boundary

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (378-397); writers that always set both fields: `scheduler/work-orders.ts:820`, `scheduler/index.ts:2024-2025`, `crop-completion.ts:1454-1455`, `crop-completion-harvest.ts:503-504`.
- Why: when the stored year index (or the caller's) is absent, `pausedDays` falls back to `currentDay - pausedDay`. Across day 365 that is negative and clamps to 0, so `AUTO_CANCEL_PAUSED_DAYS`, `MACHINE_HOLD_DAYS` and the resume window restart. Current writers always set both fields, so this affects only legacy/restored snapshots.
- Exact fix: migrate or reject a paused order without `pausedYearIndex` on restore (derive it from the snapshot clock), and require `currentYearIndex` in all aging helpers.
- Regression: positive - a paused order with `pausedDay: 363` and no year index in year 1 still reports at least 2 paused days; negative - a normal same-year pause is unchanged.

## Y-02 (Low) A standard one-year attempt can barely cross the boundary

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (838-850); horizon rejections (1320-1345, 1375-1395); `horizonEndAbsoluteDay` wired at `season/attempt.ts:458` (`targetAbsoluteDay = startAbsoluteDay + days`).
- Why: sleep is clamped to the horizon and an `end_phase` at or past it is rejected with `LIMIT_REACHED`. At the edge the agent can cross into the first phase of year 1 but no further, so a probe that wants TTL/holds/ages to elapse *past* day 365 needs a multi-year configuration or game mode (`horizonEndAbsoluteDay: null`). This is a scenario-reachability limit, not a carryover bug.
- Exact fix: for the audit, run the multi-year driver or a horizon-free session. No source change is needed unless the benchmark wants the boundary probe inside a one-year attempt.
- Regression: n/a (configuration).

## Y-03 (Low) The "paused yesterday" alert assumes the current year for a legacy order

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe-alerts.ts` (394-399).
- Why: the filter is `order.pausedDay === previousDate.day && (order.pausedYearIndex ?? previousDate.yearIndex) === previousDate.yearIndex`. For an order without `pausedYearIndex`, the fallback makes the year comparison always true, so a pause from the same day number in another year is reported as yesterday's pause. The status view (`observe.ts:3140-3156`) is correct because it uses `pausedDays`.
- Exact fix: use the same absolute-day helper in the alert filter (`pausedDays(order, day, yearIndex)`), and migrate legacy orders (`Y-01`).
- Regression: positive - a pause on day 10 of year 0 is not reported as yesterday on day 10 of year 1; negative - a true yesterday pause is reported.

## Verified strengths (no finding)

- `absoluteRunDay` is continuous across the year boundary and is the shared aging coordinate (`calendar.ts:94-102`).
- Every live `autoResumeDecision` caller passes `currentYearIndex` (`tools/registry/scheduler.ts:1530-1548`; `scheduler/index.ts:1745,1848`).
- The Night TTL pass, machine-hold release, overdue-day math and bump cap all use the year-aware form (`scheduler/index.ts:2280-2370`).
- Lifecycle expiries compare year-then-day against persisted year indexes (`options.ts:487-496`, `ecosystem-markets.ts:628-636`, `lease-engine.ts:1812-1841`).
