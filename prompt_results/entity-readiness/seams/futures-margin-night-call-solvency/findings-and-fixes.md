# Findings and fixes: futures margin → Night call → solvency

Evidence: source-verified. No runtime probe was run.

## F-01 (Medium) Cure deadline crosses the year boundary incorrectly

- Where: `src/farmbench/engine/market-system.ts:1371-1374`, `:1386-1387`.
- Why it matters: `day + 3` is not wrapped, and the overdue test treats any year change as overdue, so a call on day 364/365 gets zero to two days instead of three.
- Fix: compute the deadline on the absolute day (`yearIndex * 365 + day + 3`) and compare absolute days.
- Positive regression: a day-364 call is curable on days 1-2 of the next year.
- Negative regression: a call gets exactly three days and then liquidates on the fourth.

## F-02 (Medium) A margin call survives a market recovery

- Where: `market-system.ts:1369-1370` versus `:1375-1405`.
- Why it matters: the call stamp is only cleared by a deposit, so a recovered position keeps a stale deadline and can liquidate instantly on a small dip.
- Fix: clear `marginCallDeadlineDay`/`marginCallYearIndex` whenever `equity >= floor` before continuing.
- Positive regression: recovery clears the call and no notice is reissued.
- Negative regression: a position still below the floor keeps its original deadline.

## F-03 (Medium) Observation names the wrong enabling tool

- Where: `src/farmbench/engine/observe-views.ts:1411`.
- Fix: use `FUTURES_MARGIN_ENABLING_TOOL` (`deposit_futures_margin`) when a call is live, and keep `buy_futures` only for opening new positions.
- Positive regression: a call row names `deposit_futures_margin`.
- Negative regression: a position without a call may still point to `buy_futures`.
