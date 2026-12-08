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

Re-verified (source-verified): deadline stamp at `market-system.ts:1257`, overdue
test at `:1242-1245` - still unclamped and year-scoped.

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

Re-verified (source-verified): `depositFuturesMargin` `market-system.ts:1126-1216`
and the tool at `tools/registry/markets.ts:1276-1299` accept no request key.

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

Re-verified (source-verified): `futuresMarginAssetCents` `market-system.ts:1349-1351`
returns the whole `margin` balance; short-option margin posts to the same account
at `financial-lifecycle.ts:175-183`; `computeNav` consumes it as the `margin`
bucket at `scoring.ts:611,643,695,717`.

## New findings (enhancement pass)

## NEW-01 - A margin call cured by a market recovery keeps its stale deadline

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/market-system.ts:1241` (`if (equity >= floor) continue;`), `:1242-1245` (overdue test), `:1189-1194` (deadline cleared only by a deposit)
- Why it matters: when the mark recovers and equity climbs back above the
  maintenance floor, the enforcement loop simply skips the position and leaves
  `marginCallDeadlineDay`/`marginCallYearIndex` stamped. If the position later
  falls below the floor again, the old deadline is reused: once
  `clock.day >= marginCallDeadlineDay` (or the year differs) the position is
  liquidated on the first breach night, with no fresh `MARGIN_CALL` notice and
  no three-day cure window. `depositFuturesMargin` (`:1189-1194`) is the only
  code that clears the stamp.
- Fix: clear `marginCallDeadlineDay`/`marginCallYearIndex` in
  `enforceFuturesMaintenance` when `equity >= floor` (and emit a
  `MARGIN_CALL_CURED` notice), so any later breach starts a new three-day
  window; combine with the absolute-day deadline from FMN-01.
- Positive regression: call on day 100, mark recovers on day 101, mark falls
  again on day 150 - a new call is issued and liquidation happens no earlier
  than day 153.
- Negative regression: a position that stays below the floor is still
  liquidated at the original deadline, not deferred by the clear-on-recovery
  path.

## NEW-02 - Legacy ornamental futures expiry removes the position without releasing its margin

- Severity: **Low**
- Evidence class: source-verified (legacy persisted positions only; the current
  `buy_futures` path blocks non-bushel crops)
- Location: `src/farmbench/engine/market-system.ts:1776-1799` (ornamental branch posts only a notice), `:1840-1848` (the id is filtered out of positions)
- Why it matters: the ornamental branch `continue`s without any ledger posting,
  yet the final filter removes the expired position. Its `marginCents` stays
  stranded in the ledger `margin` account forever - the NAV `margin` bucket
  (FMN-03) keeps counting an asset that no position or obligation backs, and
  the cash that was posted as margin is never returned. No invariant
  reconciles the `margin` balance against position margins
  (`invariants-advanced-systems.ts:604` only validates the option position's
  own field), so the stranded balance persists silently.
- Fix: in the ornamental branch, release `position.marginCents` from `margin`
  back to `cash` (a balanced `cash` debit / `margin` credit), or explicitly
  write it off to `marketing` with a notice, before the position is filtered
  out; add an invariant that `accountBalanceCents(ledger,'margin')` equals the
  sum of open futures and option position margins.
- Positive regression: an ornamental legacy position at expiry returns its
  margin to cash and leaves the `margin` balance equal to remaining position
  margins.
- Negative regression: a valid bushel futures position at expiry still settles
  P&L through `futuresSettlementEntries` exactly as today.

## Enhancement pass summary

| id | disposition |
| --- | --- |
| FMN-01 | Confirmed (Medium) - re-verified at `market-system.ts:1242-1245`, `:1257` |
| FMN-02 | Confirmed (Low) - re-verified at `market-system.ts:1126-1216`, `tools/registry/markets.ts:1276-1299` |
| FMN-03 | Confirmed (Low) - re-verified at `market-system.ts:1349-1351`, `financial-lifecycle.ts:175-183`, `scoring.ts:611,643,695,717` |
| NEW-01 | New (Medium) - stale margin-call deadline after a market recovery |
| NEW-02 | New (Low) - stranded margin on legacy ornamental futures expiry |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 superseded / 2 new.
Runtime was not re-probed; all claims are source-verified.
