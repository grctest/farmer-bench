# Stage 4 — Pending inputs and cash flow

## Question

Are pending inputs and cash-flow facts surfaced where the agent can react to them, and do they name a tool that can act?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `pendingInputs` lists paid-but-undelivered input orders with their due day "so agents do not plant before seed arrives". `lat.md/finance.md#Obligations, tax, and bankruptcy` says `get_upcoming_obligations` aggregates the payable wall and "the same items feed `Observation.cashFlow` every round so the payable wall is visible without an explicit tool call"; a high-severity `finance` alert fires when payables exceed cash.

## What works

- `buildObservation` filters `state.scheduled` for `kind === 'input_delivery'` with positive quantity and projects `productId`, `quantity`, `dueDay`, `dueYearIndex`, sorted by due coordinates (`src/farmbench/engine/observe.ts#buildObservation:764-782`, returned at 1235). Probe2 called `order_input` with `product:'seed-corn', quantity:10`, got `code:OK` with `dueDay:2`, and the very next `get_observation` returned `pendingInputs:[{productId:"seed-corn",quantity:10,dueDay:2,dueYearIndex:0}]`. The suspected "state-only" seam is disproven.
- `cashFlow` is computed from `upcomingObligationItems(state,14)` — the same helper behind `get_upcoming_obligations` — with `horizonDays`, `payableCents`, `overdueCents`, `runwayDays` and `critical` (`src/farmbench/engine/observe.ts#buildObservation:1072-1097`). Probe1: `{horizonDays:14,payableCents:54000,overdueCents:0,runwayDays:null,critical:false}` for a seed-1 lease-rent item due day 1. Probe2 (state with `cashCents=-500000`): `critical:true`, `runwayDays:0` and a high alert `cash_flow:payable_wall` naming `project_cash_flow`.
- `Observation.cashFlow` was present in 1460/1460 seeded observations (probe4b).

## What is broken or missing for an AI agent

- **Neither slice names an acting tool.** `Observation.pendingInputs` and `Observation.cashFlow` have no `enablingTool` field (`src/farmbench/engine/observe.ts#Observation:479-493`); probe2 confirmed `pendingInputEnablingToolField:false` and no tool pointer on `cashFlow`.
- **The only tool pointer for cash stress is a read-only planner.** The `cash_flow:payable_wall` alert says "call `project_cash_flow` to plan cover" (`src/farmbench/engine/observe.ts#buildObservation:1098-1107`), but `project_cash_flow` (`src/farmbench/tools/registry/finance.ts:879`) only reports a projected balance/shortfall; it does not borrow, defer or pay anything. The actual acting tools (`borrow_operating_line`, `pay_estimated_tax`, `get_upcoming_obligations`) are not named by the slice.
- **`pendingInputs` cannot be acted on from the slice.** A registered `cancel_input_order` tool exists (`src/farmbench/tools/registry/inputs.ts:303`), but the slice never names it; the agent sees a due day and a product and must guess the recovery path if the order is wrong or late.
- `cashFlow.critical` is false whenever cash is non-negative even if the payable wall is large relative to cash; the 14-day `runwayDays` only becomes non-null past the first uncovered item, so a merely tight-but-positive cash position yields no alert.

## Fix

1. Add `enablingTool` to each `pendingInputs` row (e.g. `cancel_input_order`) and to `cashFlow` (e.g. `get_upcoming_obligations`, `borrow_operating_line`) in `src/farmbench/engine/observe.ts#Observation` and `#buildObservation`.
2. Change the `cash_flow:payable_wall` message to name at least one mutation tool (`borrow_operating_line` / `pay_estimated_tax`) in addition to `project_cash_flow`, using the same enabling-tool convention as `work_order` and `paused_operator` alerts.
3. Fire the high-severity alert when `runwayDays !== null` (a real projected shortfall), not only when `critical` is true, so a tight positive-cash position is still visible.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:764-782`, `#buildObservation:1072-1107`, `#Observation:479-493`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/tools/registry/inputs.ts#order_input:30`, `#cancel_input_order:303`; `src/farmbench/tools/registry/finance.ts#project_cash_flow:879`; seed-1 probe fields `obsPendingInputs`, `pendingInputEnablingToolField`, `obsCashFlow`, `cashStressedAlert`; `lat.md/finance.md#Obligations, tax, and bankruptcy:35`.
