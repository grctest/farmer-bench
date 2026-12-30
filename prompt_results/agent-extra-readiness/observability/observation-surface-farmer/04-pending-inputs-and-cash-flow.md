# 04 — Pending inputs and cash flow

## Contract

`lat.md/tools.md#Observations` promises `pendingInputs` lists
paid-but-undelivered input orders with their due day so agents do not plant
before seed arrives, and a 14-day payable/cash-runway view. `lat.md/finance.md`
notes `Observation.cashFlow` is visible without an explicit tool call and is
computed from the same `upcomingObligationItems` as `get_upcoming_obligations`.

## What works

- `order_input` on seed 1 returns a real scheduled delivery and the next
  observation publishes it:
  `probes/probe-02-inputs-readiness-cash.seed1.out` shows
  `pendingInputs: [{ productId: 'layer-ration', quantity: 9, dueDay: 2,
  dueYearIndex: 0 }]` after a partial fill (requested 10, fulfilled 9), matching
  `state.scheduled` (`kind: 'input_delivery'`, `amountCents: 342`).
- The delivery clears at the morning tick of the due day:
  `probes/probe-05-phase-loop.seed1.out` shows `pendingInputs: 1` through day 1
  morning/afternoon/evening, then `0` at day 2 morning (tick 4), cash decreases
  and the ledger posts.
- The cash-flow slice exists and matches the obligations model:
  `{ horizonDays: 14, payableCents: 54000, overdueCents: 0,
  lineHeadroomCents: 5000000, runwayDays: null, critical: false }`
  (`probes/probe-01-start-surface.seed1.out`, `probe-02`).
  The `cash_flow:payable_wall` alert is emitted only when `critical` is true
  and names `project_cash_flow` (`src/farmbench/engine/observe-views.ts:7904`).

## What is broken or missing for an AI agent

### F-03 (High) — `v6.logistics.pendingInputs` is always 0 for input orders

`src/farmbench/engine/observe.ts:460-470` builds:

```ts
const logistics = {
  ...
  pendingInputs: state.scheduled.filter(
    (item) => item.kind === 'input_order' || item.kind === 'fuel_delivery',
  ).length,
  enablingTool: 'schedule_delivery',
};
```

The engine never writes `kind: 'input_order'` — `placeInputOrder`
(`src/farmbench/engine/input-market.ts:910`) writes `kind: 'input_delivery'`.
Probe 02 confirms the contradiction: top-level `pendingInputs` has one row and
`state.scheduled` has one `input_delivery`, while
`v6.logistics.pendingInputs === 0`.

The same object's `enablingTool: 'schedule_delivery'` is the elevator grain
haulage booking tool (`src/farmbench/tools/registry/logistics.ts:1371`), not an
input-order tool. An agent following it for a pending input would call the
wrong tool.

### F-04 (Medium) — pending-input and cash-flow rows name no enabling tool

- `Observation.pendingInputs` (`src/farmbench/engine/observe.ts:4036`) has only
  `productId`, `quantity`, `dueDay`, `dueYearIndex`. There is no
  `enablingTool` or `action`; the appropriate reads/actions are
  `get_input_market` (status), `order_input`, `cancel_input_order`
  (`src/farmbench/tools/registry/inputs.ts`).
- `Observation.cashFlow` (`src/farmbench/engine/observe.ts:4026`) has no
  enabling tool; the agent must know `project_cash_flow` and
  `get_upcoming_obligations` from the docs. Only the critical alert names
  `project_cash_flow`.
- Probe 06's `sliceToolHint` reports `pendingInputs: false`, `cashFlow: false`.

## How to fix

- Fix the filter in `src/farmbench/engine/observe.ts#buildObservation` (the
  `logistics` block near line 460):
  ```ts
  pendingInputs: state.scheduled.filter(
    (item) => item.kind === 'input_delivery' || item.kind === 'fuel_delivery',
  ).length,
  enabledInputOrders: state.scheduled
    .filter((item) => item.kind === 'input_delivery')
    .map(...),
  enablingTool: 'get_input_market',
  ```
  and prefer `order_input`/`cancel_input_order` for input rows while keeping
  `schedule_delivery` only for grain haulage.
- Add `enablingTool: string` (and, where useful, `cancelTool`/`orderTool`) to
  each `pendingInputs` row (`Observation.pendingInputs`), populated with
  `'cancel_input_order'` or `'get_input_market'`.
- Add `enablingTool: 'project_cash_flow'` and
  `obligationsTool: 'get_upcoming_obligations'` to `Observation.cashFlow` in
  `src/farmbench/engine/observe-views.ts#buildObservationTail` (cashFlow
  literal at line 7895).
- Add a regression assertion in the existing observation tests that
  `v6.logistics.pendingInputs` equals `pendingInputs.length` for an
  `input_delivery`.

## Evidence

| Claim | Evidence |
|---|---|
| `order_input` creates a pending delivery visible to the agent | `probes/probe-02-inputs-readiness-cash.seed1.out` (`pendingInputs`, `stateScheduled`) |
| Delivery clears on the morning tick | `probes/probe-05-phase-loop.seed1.out` |
| `v6.logistics.pendingInputs` is 0 while top-level has 1 | `probes/probe-02-inputs-readiness-cash.seed1.out` |
| Phantom `input_order` kind | `src/farmbench/engine/observe.ts:467` vs `src/farmbench/engine/input-market.ts:910` |
| Cash-flow slice lacks enabling tool | `src/farmbench/engine/observe.ts:4026-4034`; `probes/probe-06-enabling-tool-resolve.seed1.out` |

Evidence classes: `source-verified` + `runtime-probed`.

