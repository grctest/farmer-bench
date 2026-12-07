# Findings - futures margin/Night call/solvency

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365
days. Runtime not re-probed.

## FMN-01 - Margin-call cure deadline can cross the year boundary and liquidate early

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/market-system.ts:1257`
  (`marginCallDeadlineDay: clock.day + FUTURES_MARGIN_CURE_DAYS`) and
  `:1242-1245` (overdue uses `clock.yearIndex !== position.marginCallYearIndex`)
- Why it matters: on day 364 the deadline becomes 367 and the notice promises a
  day outside the 365-day calendar. On day 1 of the next year the year mismatch
  marks it overdue immediately, so the agent gets one night instead of three.
- Fix: store an absolute deadline (`yearIndex * 365 + day + FUTURES_MARGIN_CURE_DAYS`)
  or clamp/roll the day, and compare absolute days; format the notice with the
  resolved year/day.
- Positive regression: call on day 200 is liquidated on day 203 if uncured.
- Negative regression: call on day 364 is still curable through day 2 of the
  next year and is not liquidated on day 1.

## FMN-02 - `deposit_futures_margin` has no idempotency key

- Severity: **Low**
- Evidence class: source-verified
- Location: `src/farmbench/engine/market-system.ts:1126-1216`;
  `src/farmbench/tools/registry/markets.ts:1276-1299`
- Why it matters: a retried dispatcher call posts a second `cash` -> `margin`
  transfer and adds margin twice. Cash is conserved, but the action is not
  idempotent and the cure state can change unexpectedly.
- Fix: accept a caller/engine request key and persist it (e.g. on the position
  or a funds marker), returning the prior result on replay.
- Positive regression: the same key deposits once.
- Negative regression: a different key deposits again.

## FMN-03 - The NAV `margin` bucket includes option margin under a futures label

- Severity: **Low**
- Evidence class: source-verified
- Location: `src/farmbench/engine/market-system.ts:1349-1351`;
  `src/farmbench/engine/scoring.ts:611,643,695,717`;
  `src/farmbench/engine/financial-lifecycle.ts:112-193`
- Why it matters: `futuresMarginAssetCents` returns the whole `margin` ledger
  account, which also holds short-option margin calls. The NAV bucket is
  documented as futures margin. It is counted once (no double count), but the
  label is misleading for audit and for any future per-instrument breakdown.
- Fix: split the ledger into `margin_futures` and `margin_options`, or rename
  the bucket to `derivativeMargin` and document both sources.
- Positive regression: futures-only margin equals the bucket.
- Negative regression: an option margin call increases the bucket by exactly
  its posted amount and is still counted once.
