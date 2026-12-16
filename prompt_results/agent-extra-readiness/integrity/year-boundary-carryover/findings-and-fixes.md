# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — MEDIUM: legacy paused orders without `pausedYearIndex` restart their TTL at the boundary

- Where: `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (lines 366–386): when `order.pausedYearIndex == null || currentYearIndex === undefined` it returns `currentDay - order.pausedDay`, a same-crop-year subtraction.
- Why it matters: a restored/legacy order paused on day 350 is counted as 0 days paused on day 1 of the next year, so the 5-day machine hold and the 21-day auto-cancel are postponed by a year's worth of days for that order. Live pauses write `pausedYearIndex` (`work-orders.ts#pauseWorkOrder` line 832), so only snapshots created before that field existed are affected.
- Fix: backfill `pausedYearIndex` on restore (infer from `lastProgressTick` via `clockAtTick`) or make the fallback treat a current day lower than `pausedDay` as a year rollover (`currentDay - pausedDay + 365`), and add an invariant that a paused order has both fields.

## F2 — LOW: two expiry conventions differ by a day

- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` expires when `day >= endsDay` in the end year, while `src/farmbench/engine/info-state.ts#infoNotExpired` still treats the expiry day as valid (`<=`).
- Why it matters: an "expires day X" record is usable on X in one seam and expired on X in the other; an agent comparing readouts can be surprised.
- Fix: pick one convention (inclusive or exclusive) and apply it across both, or rename the fields (`endsDay` exclusive vs `expiresDay` inclusive) explicitly.

## F3 — LOW: no committed cross-boundary probe
- Where: no artifact records TTL/bump/hold/aging across day 365.
- Fix: add a scripted probe that pauses an order on day 360, sleeps 10 days, and asserts `pausedDays` grew monotonically and the cancel threshold fired exactly at 21.

## F4 — LOW: the observation's overdue notice does not publish remaining TTL
- Where: `scheduler/index.ts` lines ~2430–2440 pushes `OVERDUE_ORDER` with bump state but no days-remaining-to-cancel.
- Fix: include `daysPaused` and `daysToAutoCancel` in the notice data so the agent sees the bounded cap.

## Verdict

For all live/reachable orders the carryover is boundary-safe; the residual risk is legacy state (F1) and one-day semantics (F2).
