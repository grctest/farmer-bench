# Stage 6 — Alerts

**Question:** does a high-severity finance alert fire when payables exceed cash, and does it give the agent an actionable enabling tool before a missed payment compounds?

## Intended behavior (design docs)

`buildObservation` projects a 14-day payable/cash-runway view and alerts, with notice volume capped and terminal work orders filtered (`lat.md/tools.md#Observations`). The payable wall feeds `Observation.cashFlow` every round, and a high-severity `finance` alert fires when payables exceed cash on hand (`lat.md/finance.md#Obligations, tax, and bankruptcy`). Observation entries such as deadlines carry an `enablingTool` so a text-only agent can act (`src/farmbench/engine/observe.ts:1605+`).

## What works now (seed 1, probes A and E)

- The alert is real and state-derived: `buildObservation` computes `obligations = upcomingObligationItems(state, 14)`, walks the sorted wall until cumulative payables exceed `state.finance.cashCents`, sets `runwayDays`, and flags `critical` when total payables exceed cash (`src/farmbench/engine/observe.ts:1044-1069`).
- When `critical`, it publishes `cashFlowAlerts` with `id:'cash_flow:payable_wall'`, `kind:'finance'`, `severity:'high'` and a message naming the shortfall and `project_cash_flow` (`src/farmbench/engine/observe.ts:1070-1078`); these are merged into `observation.alerts` (`:1259`). Probe E (synthetic `cashCents:100_000` plus a 900,000c obligation due in 7 days) returned `cashFlow: { payableCents:1_350_000, runwayDays:0, critical:true }` and the high-severity alert with a 1,250,000c shortfall.
- The observation is rebuilt each round by the dispatcher (`lat.md/tools.md#Observations`), and `get_observation` exposed the same `cashFlow` block on an unmodified seed-1 farm. Named lease-rent deadlines carry `enablingTool:'get_upcoming_obligations'` (`src/farmbench/engine/observe.ts:1722-1732`), so the wall is reachable from a deadline too.

## What is broken or missing now

- **LM-10 (Low, NEW): the payable-wall alert has no structured enabling tool.** `AlertObservation` supports an optional `requires` field (`src/farmbench/engine/observe.ts:291-301`), and work-order/deadline alerts use it, but the `cash_flow:payable_wall` alert sets only `id`, `kind`, `severity`, `message` (`:1072-1077`). The message tells the agent to "call project_cash_flow to plan cover" — a read tool that cannot resolve a shortfall. The actions that actually cover it (`borrow_operating_line`, `request_credit`, `request_emergency_micro`, `repay_operating_line` for surplus) are not named in a field a text-only agent can key on.
- **Coverage is 14 days by construction.** The alert horizon is fixed at 14 days (`observe.ts:1044`, `:1064`); the day-215 lease installment, day-275 rollover and day-306 covenant check will not trigger it. A disciplined agent must explicitly call `get_upcoming_obligations { horizonDays:365 }` (stage 1/2), which is advertised only as a deadline `enablingTool` for lease rent, not triggered by a cash alert.

## Exact fixes

1. **LM-10:** add `requires: 'borrow_operating_line'` (or a comma-separated list `borrow_operating_line, request_credit, project_cash_flow`) to the `cash_flow:payable_wall` alert in `src/farmbench/engine/observe.ts:1072-1077`, and add a regression that a critical observation's finance alert carries a non-empty `requires`.
2. Optionally add a second `kind:'finance'` alert for the 365-day horizon that names `get_upcoming_obligations` when `upcomingObligationItems(state, 365).totalCents` exceeds a published multiple of cash, so the day-215/day-275 wall is not invisible.
