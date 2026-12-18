# Stage 3 - Payable window

**Verdict:** WORKS-WITH-GAPS

**Question:** check the short (about 3-day) payable window and whether it is the
only horizon used.

## What works

It is **not** the only horizon. Four different windows are live, each with a
different consumer:

| Window | Authority | Consumer |
|---|---|---|
| 3 days | `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS` (`observe-views.ts:33`), filter at 5120-5128 | itemised `Observation.deadlines` for `state.obligations` and `state.scheduled` |
| 14 days | `upcomingObligationItems(state, 14)` (`observe-views.ts:5285`) | aggregate `Observation.cashFlow` (payable, overdue, runway, critical) and the `cash_flow:payable_wall` high alert (5311-5321) |
| 30 days | default horizon of `upcomingObligationItems` (`obligations-night.ts:68`), used by `get_upcoming_obligations` (`finance.ts:1160`) and farm-plan variance (`farm-plan.ts:187`) | explicit tool call |
| 60 days | `src/farmbench/engine/observe-alerts.ts#NAMED_DEADLINE_HORIZON_DAYS` (`observe-alerts.ts:295`), filter at `observe-views.ts:5109-5110` | named contract, insurance, lease, certification and compliance rows |

The short window is payables-only and keeps past-due rows while they remain
unsettled, so an unpaid bill does not vanish from the 3-day list
(`obligations-night.ts:74-98`). The 14-day view computes a real cash-runway day by
cumulative payables (5286-5303) and raises an actionable alert naming
`project_cash_flow` when payables exceed cash (5311-5321). `project_cash_flow`
itself accepts 1..365 days and returns the item list plus a projected balance
(`finance.ts:1194-1257`).

## What is broken or missing

- **The 14-day view is aggregate only.** `Observation.cashFlow` carries
  `{horizonDays, payableCents, overdueCents, runwayDays, critical}`
  (`src/farmbench/engine/observe.ts:2791-2798`); it does not say *which* payable is
  due. Between day 4 and the due date the agent has a total but no itemised row
  unless the item is one of the named families (see stage 4).
- **Scheduled payables are itemised only in the last 3 days.** `lease_payment`
  (machinery), `contractor_booking`, `coop_capital_call` and crop-share settlements
  are not copied into the named 60-day slice; the named lease-rent loop filters to
  `kind === 'lease_rent'` only (`observe-alerts.ts:819-830`). A 10-day machinery
  lease payment or contractor booking is therefore only a number inside
  `cashFlow.payableCents`.
- **The horizon is duplicated as a literal.** `upcomingObligationItems(state, 14)`
  and `horizonDays: 14` are two separate literals in the same block
  (`observe-views.ts:5285` and `5305`); a change to one silently desynchronizes the
  data from its label.
- **Receivables are deliberately excluded.** `cashFlow` is payables-only, so
  `runwayDays` can read 0 on a farm with a harvest sale one day away. The
  `project_cash_flow` description discloses `receivablesModeled: false`
  (`finance.ts:1203`, 1246), but the observation-level critical alert does not.
- **Property-tax cash installments are not itemised as deadlines.** The wall has
  them at 30/14 days (`obligations-night.ts:254-283`), and the compliance slice has
  a same-day *filing* row (`observe-alerts.ts:857-876`), but the payment itself has
  no named deadline and no enabling tool.

## Fix

- Emit one shared, bounded item list for the 14-day view (nearest N with a dropped
  count) instead of an aggregate only, and name the horizon from one constant.
- Copy every payable kind from the 60-day wall into the named slice, or document
  explicitly why only lease rent is promoted.
- State the payables-only basis in the `cash_flow:payable_wall` alert text, and
  keep receivables out of the number rather than out of the explanation.

## Evidence chain

`upcomingObligationItems` (`obligations-night.ts:66`) -> `buildObservationTail`
(`observe-views.ts:4896`, wall at 5285) -> `Observation.cashFlow`
(`observe.ts:2793`) -> `cashFlowAlerts` (`observe-views.ts:5311`).
