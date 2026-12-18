# Stage 1 — Orientation

Question: does `buildObservation` surface forage lots, storage, RFV test results and the
sale tools before a sale is attempted?

## What works

- `buildObservation` imports the forage read model: `forageAlerts`, `forageBudgetClosure`,
  `forageCoverDays` and `forageFor` (`src/farmbench/engine/observe.ts:226-230`), spreads the
  budget closure and cover days into the observation (`:1083-1085`, `:4318`), publishes
  storage bands from `FORAGE_STORAGE` (`:573`) and appends forage alerts (`:5060`).
- The profit-opportunity catalogue carries a `sell_forage_byproduct` opportunity whose
  `tool` is `sell_forage` (`src/farmbench/engine/profit-opportunities.ts:366-369`), with
  producers at `:651` and `:930`, so an agent that reads opportunities is pointed at the
  sale tool.
- `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts:39-45`) exposes
  inventory, tests and cover days in its status action, and the baled-lot test action at
  `:228`.

## What is broken for an AI agent

- **The sales decision slice is pruned to nothing before it is shown.** The whole sales
  projection is capped at `SALES_SLICE_CHAR_BUDGET = 900` characters
  (`src/farmbench/engine/observe-views-slices.ts:48`) and `boundSalesSlices` deletes whole
  slices in `SALES_SLICE_PRUNE_ORDER` until the JSON fits (`:51-69`, `:85-92`).
  `saleableLots` is seventh in that order, and a single saleable-lot row carries product,
  unit, quantity, grade, quote, standing and enabling tool. On any real opening state the
  budget is exhausted long before the forage lot row survives, so the agent sees
  `sales: undefined` and never learns which hay lot is saleable or at what quote.
- RFV test *results* are not in the observation at all; they are only visible through
  `manage_forage` status, which is a separate tool call.

## Fix

- Either raise `SALES_SLICE_CHAR_BUDGET` or split the sales projection into per-domain
  bounded slices so `saleableLots` keeps a guaranteed minimum (e.g. reserve 300 chars for
  one lot row in prune order).
- Add the latest resolved RFV per hay lot to the storage/forage observation so the test
  outcome is visible where the lot is.

Evidence: source-verified (`observe.ts`, `observe-views-slices.ts`, `profit-opportunities.ts`,
`registry-work-order-forage.ts`).
