# Stage 1 — Orientation

Can the agent see stock, quotes, supplier tiers, pending deliveries, ETAs, shocks
and seed shortages *before* planting?

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_input_market` registered in `src/farmbench/tools/registry/market-input-read.ts`; `get_observation` in `src/farmbench/tools/registry/observe.ts` |
| Reachable | Pass (source) | Read-only tools, no phase lock; `inputMarketObservation(state)` spread into the response at `market-input-read.ts:22` |
| Executed | Pass (source) | `inputMarketObservation` in `src/farmbench/engine/input-market.ts:1570` |
| Effective | Partial | Quotes/ETAs/notices are real state; supplier *tiers* are only visible indirectly through order results |
| Observable/recoverable | Pass (source) | `seedShortageAlerts` name `order_input` as the enabling tool (`input-market.ts:1606`) |
| Settled/durable | n/a | Read stage |
| Repeatable/economical | n/a | Read stage |

## Trace

- **Tool/schema.** `get_input_market` (`market-input-read.ts`) returns
  `{ inputOrdersInTransitCents, scheduledInputOrders, seedShortageAlerts }`
  (`src/farmbench/engine/input-market.ts:1560` `InputMarketObservation`).
- **Registration/availability.** Read tool, no phase predicate.
- **Handler.** `market-input-read.ts:22` spreads `inputMarketObservation(state)`.
- **Engine mutation.** None (pure read).
- **Scheduler/Night caller.** None required.
- **Persisted state/invariants.** Reads `state.scheduled` (input deliveries),
  `state.ledger` (prepaid exposure) and active plant work orders.
- **Observation/alert.** In-transit prepaid cents `inputOrdersInTransitCents`
  (`input-market.ts:1140`); one `SEED_INVENTORY_SHORTAGE` alert per active plant
  order short of real seed (`input-market.ts:1599`).
- **Ledger/NAV.** No settlement; prepaid exposure is the balance-sheet view of
  cash already parked in `prepaid_expenses`.
- **Source symbols.** `inputMarketObservation` (`input-market.ts:1570`),
  `inputOrdersInTransitCents` (`input-market.ts:1140`).
- **Evidence class.** source-verified.

## Notes

Supplier bulk-discount tiers and pending-delivery ETAs are not surfaced in this
read slice; the agent learns the ETA from the `order_input` result (`etaTick`,
`dueDay`). Shock awareness comes through notices (`SUPPLY_SHOCK_STARTED`,
`INPUT_ETA_REVISED`) rather than an explicit pre-buy shock warning. That is a
friction, not a blocker. Stage verdict: **source-supported, runtime not re-probed.**
