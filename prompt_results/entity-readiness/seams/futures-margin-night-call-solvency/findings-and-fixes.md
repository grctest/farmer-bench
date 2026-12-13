# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 0 - Medium 3 - Low 3.

---

## F1 (Medium) - Margin-call cure deadline is day-scoped and can cross the year boundary

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/market-system.ts:1392-1409` (deadline
  `clock.day + FUTURES_MARGIN_CURE_DAYS`, notice text) and `:1381-1383`
  (overdue on year mismatch).
- Why it matters: a call issued on day 364 stamps deadline 367 and the notice
  promises "by day 367", outside the 365-day calendar. On day 1 of the next
  year the year mismatch marks it overdue immediately, so an uncured position is
  liquidated on the first Night of the new year instead of after three days.
  Reachable only in a run that crosses the year boundary (not inside the fixed
  365-day setup).
- Exact fix: persist an absolute deadline
  (`yearIndex * 365 + day + FUTURES_MARGIN_CURE_DAYS`) or resolve the deadline to
  `{yearIndex, day}` and compare absolute days; format the notice from the
  resolved date.
- Positive regression: a call on day 200 liquidates at Night of day 203 when
  uncured.
- Negative regression: a call on day 364 is curable through day 2 of the next
  year and is not liquidated on day 1.

---

## F2 (Medium) - The position readout computes a different maintenance floor from the enforced one, hides the deadline and names the wrong enabling tool

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/observe-views.ts:983-999` versus
  `src/farmbench/engine/market-system.ts:1247-1256`, `:1381-1409`.
- Why it matters: the view computes
  `entryPriceCents * quantityBu * FUTURES_MAINTENANCE_MARGIN_RATE` while
  enforcement uses `mark * quantity * rate * standingFactor`. The two can
  disagree in both directions (mark above or below entry, non-neutral
  standing), so `marginCallRisk` can read false while a call is triggered, or
  true while none is. The view also omits `marginCallDeadlineDay` and points at
  `buy_futures` (open a new position) instead of `deposit_futures_margin`
  (cure the call). The Night-persisted `marginFloorCents` has no reader.
- Exact fix: in the view call `futuresMaintenanceFloorCents(state, position, markCents)`,
  surface `marginCallDeadlineDay`/`marginCallYearIndex`, and set
  `enablingTool: FUTURES_MARGIN_ENABLING_TOOL`.
- Positive regression: for a fixed position the view's floor and risk flag equal
  the values the Night enforcement computes.
- Negative regression: a position that is not in a call still reports no risk
  and no deadline.

---

## F3 (Medium) - A margin call survives a market recovery and can liquidate immediately on the next breach

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/market-system.ts:1378-1383`.
- Why it matters: when equity recovers above the floor the code just
  `continue`s; the old `marginCallDeadlineDay` stays on the position. A later
  dip below the floor is then overdue on the stale deadline and is liquidated
  the same Night without a fresh 3-day call.
- Exact fix: clear `marginCallDeadlineDay`/`marginCallYearIndex` when equity is
  at or above the floor (and emit a call-cleared notice), or re-stamp the
  deadline when a new breach follows a recovery.
- Positive regression: call on day 100, recovery on day 101, new breach on day
  105 -> a fresh call with a day-108 deadline instead of immediate liquidation.
- Negative regression: an uncured continuous breach still liquidates after
  three nights.

---

## F4 (Low) - `deposit_futures_margin` has no idempotency key

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/market-system.ts:1263-1352`,
  `src/farmbench/tools/registry/markets.ts:1356-1385`.
- Why it matters: a retried call in a new session (no dispatcher call id)
  posts a second cash -> margin transfer and raises the recorded margin twice.
  Cash is conserved, but the cure state and NAV margin change unexpectedly.
- Exact fix: accept an engine request key and persist it (position or funds
  marker), returning the prior result on replay.
- Positive regression: the same key deposits once.
- Negative regression: a different key deposits again.

---

## F5 (Low) - The NAV `margin` bucket includes option margin under a futures label

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/market-system.ts:1486-1490`,
  `:2124-2180`; `src/farmbench/engine/scoring.ts:851`.
- Why it matters: short-option margin calls also debit the `margin` ledger
  account (`market-system.ts:2135-2145`), so `futuresMarginAssetCents` and the
  documented NAV bucket include option margin. Counted once, but the label
  misstates the asset for audit and any per-instrument breakdown.
- Exact fix: split into `margin_futures`/`margin_options`, or rename the bucket
  to `derivativeMargin` and document both sources.
- Positive regression: futures-only margin equals the bucket.
- Negative regression: an option margin call raises the bucket by exactly its posted amount, once.

---

## F6 (Low) - Legacy ornamental futures expiry removes the position without releasing its margin

- Evidence: **source-verified** (legacy-state path; not reachable from current tools).
- Location: `src/farmbench/engine/market-system.ts:2013-2040` (ornamental
  `continue`) and `:2077-2087` (expired positions filtered).
- Why it matters: `buy_futures` now refuses flower crops, but a persisted
  legacy flower position expires with only a notice: its margin stays in the
  `margin` account and NAV forever while the position disappears.
- Exact fix: on the ornamental branch, settle the margin through the balanced
  settlement helper (or a margin-only release) before removing the position.
- Positive regression: a legacy ornamental position's margin returns to cash on expiry.
- Negative regression: a normal grain position still settles its P&L once.

---

## Summary

| id | severity | disposition |
|---|---|---|
| F1 | Medium | confirmed: deadline crosses the year boundary |
| F2 | Medium | new in this run: readout floor/observability drift |
| F3 | Medium | confirmed: stale deadline after recovery |
| F4 | Low | confirmed: no deposit idempotency |
| F5 | Low | confirmed: option margin in the futures NAV bucket |
| F6 | Low | confirmed: legacy ornamental margin stranded |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
