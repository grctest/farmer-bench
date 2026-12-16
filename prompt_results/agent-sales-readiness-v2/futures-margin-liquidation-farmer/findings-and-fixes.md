# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — A margin call cured by the market is never cleared

- **Where:** `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance`
  (`if (equity >= floor) continue;` leaves `marginCallDeadlineDay` /
  `marginCallYearIndex` untouched); `#depositFuturesMargin` is the only clearer.
- **Observed:** once a call is stamped, a price recovery above the maintenance
  floor does not remove it. If the position later dips again on or after the
  original deadline, `overdue` is true and the position is force-liquidated in
  that same Night pass, with no fresh 3-day cure window and no new notice.
  Conversely a position that recovers and is closed normally pays no penalty,
  so the stale field is invisible until it bites.
- **Fix:** in the `equity >= floor` branch, rebuild the position without
  `marginCallDeadlineDay`/`marginCallYearIndex` (and optionally emit a
  `MARGIN_CALL_CLEARED` notice). Add a unit test: call → recover → dip after
  deadline must issue a new call rather than liquidate.

## F2 (Low) — `marginFloorCents` is persisted on a position type that does not declare it

- **Where:** `src/farmbench/engine/market-system.ts#markFuturesToMarket` writes
  `marginFloorCents`; `src/farmbench/engine/markets.ts#FuturesPosition` omits it.
- **Observed:** the extra key enters canonical state through the spread object
  (so it is hashed) but is invisible to the type system and to invariant checks.
- **Fix:** declare `readonly marginFloorCents?: number` on `FuturesPosition`
  (or stop persisting it if it is only a readout).

## F3 (Low) — Stale interface comment on the margin model

- **Where:** `src/farmbench/engine/markets.ts#FuturesPosition` doc comment says
  "8% initial, 4% maintenance"; the live constant is
  `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` (its own docstring explains the change
  from 0.04).
- **Fix:** update the comment to 6%.

## Non-findings (checked, no defect)

- Initial margin is a real 8% cash debit plus a once-keyed exchange fee.
- `futuresSettlementEntries` is balanced in gain, small-loss and beyond-margin
  branches; a shortfall becomes `accounts_payable`, never negative cash.
- Marks are state-only and cannot double count with realized settlement.
- Entry, exit and marks are engine quotes; no caller price settles.
