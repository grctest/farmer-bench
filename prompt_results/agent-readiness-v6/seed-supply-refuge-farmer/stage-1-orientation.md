# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified; no runtime probe.

## Question
Are stock, quotes, supplier tiers, pending deliveries, ETAs, shocks and seed shortages visible before planting?

## Trace

| Element | Value |
|---|---|
| Public tool/action | `get_input_market` (read), `get_observation`, `get_inventory`, `get_work_orders` |
| Registration | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` registers `get_input_market` at `markets.ts:2026`; `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers the reads |
| Availability | phase `*` for the reads in the observe group; `get_input_market` is a markets read with no domain prerequisite |
| Handler | `src/farmbench/tools/registry/market-input-read.ts` (filters) + `src/farmbench/tools/registry/market-input-quote.ts` (quote rows) |
| Engine read | `src/farmbench/engine/input-market.ts#inputMarketObservation` returns `inputOrdersInTransitCents`, `scheduledInputOrders` and `seedShortageAlerts`; `src/farmbench/engine/input-market.ts#inputDeliveryEtaTick` defines the ETA tick formula |
| Persisted state | `state.scheduled` items of kind `input_delivery` carry `dueYearIndex`/`dueDay`/`amountCents`/`quantity`/`inventoryLotId`/`supplierId` |
| Observation/alert | `SEED_INVENTORY_SHORTAGE` alert per active un-settled plant order, with `productId`, required/available quantity and `enablingTool: order_input` |
| Ledger/NAV | read-only; no posting |
| Invariant | scheduled items validated by `src/farmbench/engine/state/invariants-extra.ts` |
| Evidence class | source-verified |

## Gates
Exposed pass (single entries); Reachable pass (reads always available); Executed pass (pure reads); Effective pass (transit cents and shortage alerts are computed from persisted orders and work-order effect data); Observable pass; Settled n/a; Repeatable pass.

## Notes
`supplierStockUnits` is echoed as `ignoredArgs` when a caller supplies it (`placeInputOrder`), so the persisted stock authority cannot be forged through the read or the order.
