# Stage 5 — Maintenance

**Question:** does `enforceFuturesMaintenance` trigger a margin call and forced
`close_position` at the right threshold?

## What the source shows

`src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` runs each Night
after the mark:

- `equity = marginCents + unrealized`, `floor = futuresMaintenanceFloorCents`.
- `#futuresMaintenanceFloorCents` = notional × `_MAINTENANCE_MARGIN_RATE` (0.06)
  × a standing factor `1 + (50 - score)/500`, so worse broker standing raises the
  floor.
- On `equity < floor` with no open call it stamps
  `marginCallDeadlineDay = day + FUTURES_MARGIN_CURE_DAYS` (3) and emits a
  `MARGIN_CALL` notice naming `deposit_futures_margin`.
- Once `day >= marginCallDeadlineDay` (same year), it force-settles the position
  through `futuresSettlementEntries`, removes it and emits `MARGIN_LIQUIDATION`.
- `depositFuturesMargin` cures the call only if the resulting equity reaches the
  floor.

## Verdict

**Works with a real gap (F1).** The call fields are cleared only by a successful
deposit, never by the market recovering above the floor. A position that dips,
gets a call, then recovers keeps the stale deadline; a later dip on or after that
day liquidates the same night with no new 3-day window.

## Fix

In `enforceFuturesMaintenance`, when `equity >= floor` also strip
`marginCallDeadlineDay`/`marginCallYearIndex` from the position (and optionally
emit a `MARGIN_CALL_CLEARED` notice), so a call reflects current equity.

## Evidence

Source-verified: `engine/market-system.ts#enforceFuturesMaintenance`,
`#futuresMaintenanceFloorCents`, `#depositFuturesMargin`.
