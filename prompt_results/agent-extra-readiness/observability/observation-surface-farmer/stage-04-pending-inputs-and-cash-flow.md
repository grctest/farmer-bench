# Stage 4 - Pending inputs and cash flow

## Contract

`lat.md/tools.md#Observations`: the observation carries a 14-day
payable/cash-runway view and `pendingInputs` lists paid-but-undelivered input
orders with their due day, "so agents do not plant before seed arrives".

## What works (source-verified)

- `pendingInputs` is assembled from `state.scheduled`
  (`src/farmbench/engine/observe-views.ts#buildObservationContext`, lines
  3900-3918): every `input_delivery` with a product id and positive quantity is
  projected as `{productId, quantity, dueDay, dueYearIndex}`, sorted by year,
  day, product. Input deliveries are created with an explicit
  `dueYearIndex` (`src/farmbench/engine/input-market.ts`, lines 880-956) and
  the shape is invariant-checked (`state/invariants-extra.ts`, lines 776-801),
  so the projection cannot invent a year.
- `cashFlow` is computed from the same items as the obligations tool
  (`observe-views.ts`, lines 4627-4663) over a 14-day horizon:
  `upcomingObligationItems(state, 14)` covers payroll, payable scheduled kinds,
  obligations, term loans, insurance premiums, non-crop renewals, lease rent
  and property tax (`engine/finance/obligations-night.ts#upcomingObligationItems`,
  lines 67-273). `critical` is `totalCents > cashCents`; a critical wall raises
  an alert naming `project_cash_flow` (lines 4653-4663).
- The cash-flow alert is merged into `Observation.alerts`
  (`observe.ts:3394-3424,3964-3972`).

## What is broken or missing

- **F-03 (Medium) - no enabling tool, and no order id, on the pending-input
  slice.** `Observation.pendingInputs` is
  `{productId, quantity, dueDay, dueYearIndex}` (`observe.ts`, lines 2377-2383);
  there is no `id`, `enablingTool` or status. An agent can see that seed is
  coming but cannot name the order to inspect, expedite or cancel
  (`get_input_market` / `cancel_input_order` exist but are never hinted).
  `cashFlow` likewise has no `enablingTool` unless the wall is critical.
- **F-14 (Medium) - the same obligation gets two different due dates.** An
  `ObligationState` has only a day-of-year (`state/finance-state.ts`, lines
  53-58). `upcomingObligationItems` rolls a past day-of-year into next year
  (`obligations-night.ts`, lines 127-142), while `obligationDeadline` pins it to
  the current year (`engine/observe-alerts.ts`, lines 272-287). Near year end
  the cash-flow view says "due next year" while the deadline view says "hundreds
  of days overdue" for the same record.
- **F-15 (Medium) - overdue payables are excluded from the payable wall.**
  `upcomingObligationItems`'s `push` rejects any item whose ordinal is before
  today (`obligations-night.ts`, lines 75-88). Overdue term loans, overdue
  payroll and `mandatoryPaymentFailure` are passed with `overdue: true` but
  dropped before insertion, and obligations can never be flagged overdue after
  the year rollover. The returned `overdueCents` (lines 255-257) is therefore
  structurally zero, and `critical` ignores overdue amounts entirely.

## Evidence

| Claim | Source |
| --- | --- |
| pendingInputs projection | `observe-views.ts:3900-3918`; `observe.ts:2377-2383` |
| Input delivery year persisted | `input-market.ts:880-956`; `invariants-extra.ts:776-801` |
| 14-day cash flow | `observe-views.ts:4627-4663` |
| Obligation source | `obligations-night.ts:67-273` |
| Year disagreement | `obligations-night.ts:127-142` vs `observe-alerts.ts:272-287` |
| Overdue items dropped | `obligations-night.ts:75-88,255-257` |

Runtime values in a seeded run: **not re-probed**.
