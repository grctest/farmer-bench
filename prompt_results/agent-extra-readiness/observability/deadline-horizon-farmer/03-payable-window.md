# 03 — Payable window

## Scope

Check the short (~3-day) payable window and whether it is the only horizon the
observation uses.

## What the docs promise

- `lat.md/tools.md#Observations` — "Deadlines also include state-backed contract,
  insurance, certification, lease and compliance dates on a 60-day horizon, while
  obligations and scheduled items stay within three days."

## What the code does (source-verified)

- `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS = 3` (line 141).
- `observe-views.ts` deadline assembly (lines 7683–7692) maps `state.obligations`
  and `state.scheduled` through `obligationDeadline` / `scheduledDeadline`, then
  filters `deadline.daysUntil <= NEAR_TERM_DEADLINE_DAYS` (upper bound only, so
  overdue negative rows are kept and clamped to −7).
- The 3-day window is **not** the only horizon in play:
  - `namedDeadlines(state, yearIndex, day)` adds the 60-day horizon
    (`NAMED_DEADLINE_HORIZON_DAYS = 60`, `observe-alerts.ts:362`).
  - `Observation.cashFlow` uses a 14-day payable window
    (`upcomingObligationItems(state, 14)`, `observe-views.ts:7848`).
  - `get_upcoming_obligations` defaults to 30 days and accepts 1–365.
  - The lease-rent rows reach the deadline wall through the 60-day named path
    (so a day-1 lease rent is visible at `daysUntil: 0` on day 1, not only inside
    the 3-day scheduler slice).

`obligationDeadline` (`observe-alerts.ts:413`) computes
`daysUntil: obligation.dueDay - day` and `dueYearIndex: yearIndex`, whereas
`scheduledDeadline` (line 736) uses
`(dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + item.dueDay - day`. Because
`ObligationState` has no year field (`finance-state.ts:58`) the difference is
latent for the shipped season; see F9.

## Probe evidence (`--seed 1`)

`probes/probe-03-payable-window.seed1.ts` (output
`probe-03-payable-window.seed1.out`):

- Day 1: observation `deadlines` count 7; short rows (`daysUntil <= 3`) = 1
  (`lease_rent` due day 1 @0); long rows = 6; `maxDaysUntil = 284` (the RMA
  Dec 10 cutoff); `cashFlow.horizonDays = 14`, `cashFlow.payableCents = 54000`.
- Day 130 (clock-injected seed-1 state): deadlines count 18; 10 rows at
  `daysUntil <= 3` (mostly overdue, clamped to −7), 8 rows beyond 3 days
  (including `insurance:rma:premium_due@38`, `lease:home_place_40:notice@55`,
  `insurance:rma:dec10_cutoff@155`).
- `get_upcoming_obligations` at day 130 returned 1 item for horizons 3, 30 and 60
  (`lease_rent` day 1, unpaid in the injected state).

## Verdict

**Pass on "the 3-day window is not the only horizon".** The observation merges
three horizons plus the tool's own 1–365 window. Two defects remain:

- The Dec 10 RMA fallback ignores the 60-day horizon (F4).
- `obligationDeadline` uses non-year-aware `daysUntil` arithmetic (F9).

The 3-day cap on scheduled pays (contractor bookings, machinery leases) is
documented; a scheduled payable 20 days out is absent from `observation.deadlines`
but present in `get_upcoming_obligations` (see 08 / F8).

