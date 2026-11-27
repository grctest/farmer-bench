# Stage 4 — Pending inputs and cash flow

Persona step: confirm pending inputs and cash-flow facts are surfaced where the agent can react.

## Source-verified

- `Observation.pendingInputs` (`observe.ts:1773-1779`) entries are `{productId, quantity, dueDay, dueYearIndex}` — **no `enablingTool` field**. `buildObservationContext` (`observe-views.ts:2408-2422`) builds them from `state.scheduled.filter(kind === 'input_delivery' && quantity > 0)`, sorted by due date.
- `Observation.cashFlow` (1765–1772) is built from `upcomingObligationItems(state, 14)` (`observe-views.ts:3040-3066`): `horizonDays:14`, `payableCents`, `overdueCents`, `runwayDays`, `critical`. When critical, a `cash_flow:payable_wall` alert with `enablingTool:'project_cash_flow'` is added (3068–3075).
- `lat.md/tools.md#Observations` says pendingInputs lists "paid-but-undelivered input orders with their due day so agents do not plant before seed arrives" — visibility promised, enabling tool not promised there.

## Runtime probe (seed 1)

`get_observation` reported `pendingInputs: []` (no input orders at opening) and `cashFlow: {horizonDays:14, payableCents:54000, overdueCents:0, runwayDays:null, critical:false}` — a real value derived from ledger/obligations, not a placeholder.

## What works / what is broken

- **Works**: cash-flow numbers are live and derived from the same obligation helper as `get_upcoming_obligations`; critical cash flow names `project_cash_flow`.
- **Broken**: `pendingInputs` has no enabling tool (e.g. `schedule_delivery`/`place_input_order`), so an agent that sees seed due later cannot tell which tool to call from the slice itself. `v6ObservationViews` does emit a separate `pendingInputs` view with `enablingTool:'schedule_delivery'` (`observe.ts:250-253`) — the two views disagree; the main slice drops the tool.
- **Fix**: add `enablingTool:'schedule_delivery'` (or the resolved tool from `v6ObservationViews`) to each `Observation.pendingInputs` entry in `observe-views.ts:2408-2422`, keeping the field additive.
