# Stage 4 — Pending inputs and cash flow

**Question:** are pending inputs and cash-flow facts surfaced where the agent
can react to them?

**Verdict:** both are surfaced, but neither names a tool, and pending inputs
carry no id an agent could act on (OBS-03, OBS-04).

## Contract

- `lat.md/tools.md#Observations`: the observation includes "a 14-day
  payable/cash-runway view" and "`pendingInputs` lists paid-but-undelivered
  input orders with their due day so agents do not plant before seed arrives".
- `lat.md/finance.md#Obligations, tax, and bankruptcy`: `get_upcoming_obligations`
  aggregates payables and "the same items feed `Observation.cashFlow` every
  round so the payable wall is visible without an explicit tool call".

## Pending inputs

### Live chain

`src/farmbench/engine/input-market.ts` (`placeInputOrder`) writes a
`ScheduledItemState` with `kind: 'input_delivery'`, `id`, `productId`,
`quantity`, `dueDay`, `dueYearIndex`, `inventoryLotId`, supplier and seed-lot
fields → `src/farmbench/engine/observe-views.ts` `pendingInputs` filters
`kind === 'input_delivery'` with a product and positive quantity and maps
**only** `productId`, `quantity`, `dueDay`, `dueYearIndex` → `Observation.pendingInputs`
→ `get_observation`/`cachedObservation`.

### What works

- The slice is live and correctly filtered; it appears as soon as an order is
  placed and is sorted by due year/day/product.
- The delivery itself settles in `src/farmbench/engine/input-market.ts`
  (`advanceInputDeliveries` path), so the row disappears when stock arrives.

### OBS-03 (High) — no id, no enabling tool

`Observation.pendingInputs` has no `id`. The only tool that acts on a pending
input order is `src/farmbench/tools/registry/inputs.ts#cancel_input_order`,
which requires `orderId` and calls
`src/farmbench/engine/input-market.ts#cancelInputOrder` (returns
`UNKNOWN_ORDER` without a matching `input_delivery`).

No live read path publishes those ids:

- `src/farmbench/engine/input-market.ts#inputMarketObservation` publishes only
  `inputOrdersInTransitCents`, `scheduledInputOrders` (a count) and seed
  shortage alerts.
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
  skips `input_delivery`: `PAYABLE_SCHEDULED_KINDS` is
  `contractor_booking`, `lease_payment`, `coop_capital_call`, crop share.
- Order ids are ``PO-${postings.length + 1}`` — an internal counter, not a
  stable public address.

**Agent impact:** the agent can see that seed is coming but cannot cancel,
expedite or query the order; it must wait or guess an id.

**Fix:** add `id`, `status`, `inventoryLotId` and
`enablingTool: 'cancel_input_order'` to the row (or add a paged
`get_pending_inputs` read and name it). If cancellation is intentionally not
agent-facing, state that in the slice instead of implying control.

## Cash flow

### Live chain

`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems(state, 14)`
→ `src/farmbench/engine/observe-views.ts` computes cumulative payables and
the first day cash is exceeded → `cashFlow = { horizonDays: 14, payableCents,
overdueCents, runwayDays, critical }` plus a `cash_flow:payable_wall` alert
when `critical` → `Observation.cashFlow` and `Observation.alerts` →
`get_observation`/`cachedObservation`.

### What works

- The totals come from the same item list as `get_upcoming_obligations`, so
  the number reconciles with the tool.
- `critical = totalCents > cashCents` and the alert fires exactly then,
  naming `project_cash_flow`.
- `runwayDays` is clamped at 0 when cash is already negative.

### OBS-04 (Medium) — no enabling tool, no item identity

The slice itself carries no `enablingTool` and no item rows. The remedy hint
exists only on the critical alert, so below the threshold the agent has a
number it cannot attribute (lease? premium? payroll? loan?) and no named next
tool. The tool that would answer it (`get_upcoming_obligations`) is never
named in the slice.

### OBS-18 (Low) — `runwayDays: null` is overloaded

The loop leaves `runwayDays` null when cash covers every item in the horizon;
it also leaves it null if there are no items. An agent cannot tell "covered for
14 days" from "nothing computed".

**Fix (OBS-04 + OBS-18):** publish
`enablingTool: 'get_upcoming_obligations'` and a bounded `topItems` list
(id, kind, due day, amount, overdue), and add
`runwayStatus: 'covered' | 'shortfall' | 'unknown'`.

## Seeded-run note

At the opening `state.scheduled` is empty (`src/farmbench/engine/scenario.ts`),
so `pendingInputs` is `[]` on day 1; it fills after `order_input`. `cashFlow` is
always present, with zero payables at the opening. No probe was run; the
reachability argument is the tool → scheduled-item → observation chain above.
