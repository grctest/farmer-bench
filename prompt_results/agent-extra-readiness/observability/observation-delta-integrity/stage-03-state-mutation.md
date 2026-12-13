# Stage 3 - State mutation

Perform one tool action that produces a notice, a work-order change and a cash
movement.

## Contract

A real mutation must change persisted state, not just return a notice; the
delta must then reflect it.

## What the source shows (verified)

Candidate single actions that touch all three surfaces:

- Work-order completion (`src/farmbench/engine/scheduler/index.ts` completion
  path) changes the order status, emits notices, and settles cash through the
  operation's cost posting.
- `sell_spot` / `sell_product` post a cash ledger entry
  (`src/farmbench/engine/markets.ts#sellSpotLot`) and add a day posting that
  appears in `activity.postings`.
- `plant_field` books a work order and consumes seed (`registry-work-order-planting.ts`).

The delta machinery observes the results: `workOrders` is the non-terminal
order list (`src/farmbench/engine/observe-views.ts:4183-4190`), `activity.postings`
and `notices` are part of the observation (`src/farmbench/engine/observe.ts:2868-2876`),
and finance is read straight from `state.finance` (`observe.ts:3692-3700`).

## Assessment

The wiring exists in source. No fixed-seed action was executed in this batch, so
the exact triad (notice + order change + cash) is *not re-probed*; the audit of
what the delta does with such changes continues in stages 5-7.

## Verdict

**Wired in source; not re-probed.**
